/**
 * Runnable self-check for timeline building and booking partition.
 * Run with:  npx tsx src/lib/timeline.selfcheck.ts
 */
import type { Booking, Room, Schedule } from '../types';
import { blockRows, buildTimeline, clampStartRow } from './timeline';
import { isPast } from './bookings-util';
import { toMinutes as toMin } from './time';

const room: Room = {
  id: 701,
  code: 'A-701',
  name: 'Room A-701',
  building: 'Building A',
  floor: 7,
  type: 'classroom',
  capacity: 40,
  facilities: [],
  openTime: '08:00',
  closeTime: '20:00',
};

// A Monday in the data's weekly cycle; use a fixed ISO string for structure only.
const monday = '2099-01-05'; // getDay() for this date is used by dayOfWeek
const dow = new Date(monday).getDay();

const schedules: Schedule[] = [
  { id: 's1', roomId: 701, dayOfWeek: dow, start: '08:00', end: '10:00', title: 'Web Programming' },
  { id: 's2', roomId: 701, dayOfWeek: dow, start: '15:00', end: '17:00', title: 'Database Systems' },
];

const bookings: Booking[] = [
  { id: 'b1', roomId: 701, date: monday, start: '13:00', end: '14:30', attendees: 6, purpose: 'Study', createdAt: 0 },
];

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean) {
  if (cond) passed++;
  else {
    failed++;
    console.error(`FAIL: ${name}`);
  }
}

const blocks = buildTimeline(room, schedules, bookings, monday);

// Expected ordered blocks:
// class 08-10, free 10-13, booking 13-14:30, free 14:30-15, class 15-17, free 17-20
// Expected ordered blocks with free time split into 30-min slots:
// class 08-10 (1), free 10:00-13:00 (6 slots), booking 13-14:30 (1),
// free 14:30-15:00 (1 slot), class 15-17 (1), free 17:00-20:00 (6 slots)
check('builds 16 blocks', blocks.length === 16);
check('first is class 08:00-10:00', blocks[0].kind === 'class' && blocks[0].start === '08:00' && blocks[0].end === '10:00');
check('free starts at 10:00 in 30-min slot', blocks[1].kind === 'free' && blocks[1].start === '10:00' && blocks[1].end === '10:30');
check('free before booking ends 12:30-13:00', blocks[6].kind === 'free' && blocks[6].start === '12:30' && blocks[6].end === '13:00');
check('booking 13:00-14:30', blocks[7].kind === 'booking' && blocks[7].start === '13:00' && blocks[7].end === '14:30');
check('free slot 14:30-15:00 between booking and class', blocks[8].kind === 'free' && blocks[8].start === '14:30' && blocks[8].end === '15:00');
check('class 15:00-17:00', blocks[9].kind === 'class' && blocks[9].start === '15:00');
check('free resumes at 17:00 in 30-min slot', blocks[10].kind === 'free' && blocks[10].start === '17:00' && blocks[10].end === '17:30');
check('last free slot closes at 20:00', blocks[15].kind === 'free' && blocks[15].start === '19:30' && blocks[15].end === '20:00');

// every free block is exactly one 30-min slot
check(
  'all free blocks are 30 min',
  blocks.filter((b) => b.kind === 'free').every((b) => toMin(b.end) - toMin(b.start) === 30),
);
// no blocks run past close
check('no block past close', blocks.every((b) => b.end <= '20:00'));

// isPast: a far-future booking is not past, a past-date booking is
check('future not past', isPast({ ...bookings[0] }) === false);
check(
  'old date is past',
  isPast({ id: 'x', roomId: 701, date: '2000-01-01', start: '10:00', end: '11:00', attendees: 1, purpose: 'x', createdAt: 0 }) === true,
);

// blockRows: grid placement for a room open 08:00-20:00 (24 rows)
const open = toMin('08:00');
check('08:00-10:00 -> row 1 span 4', JSON.stringify(blockRows('08:00', '10:00', open, 24)) === '{"row":1,"span":4}');
check('14:30-15:00 -> row 14 span 1', JSON.stringify(blockRows('14:30', '15:00', open, 24)) === '{"row":14,"span":1}');
check('19:30-20:00 -> last row', JSON.stringify(blockRows('19:30', '20:00', open, 24)) === '{"row":24,"span":1}');
check('block past close is clamped/null', blockRows('20:00', '21:00', open, 24) === null);

// clampStartRow: dragged booking (3 rows) in a 24-row grid, grabbed on its 2nd row
check('pointer row 10, grab 1 -> start 9', clampStartRow(10, 1, 3, 24) === 9);
check('near top is clamped to 0', clampStartRow(0, 2, 3, 24) === 0);
check('near bottom keeps booking inside grid', clampStartRow(23, 0, 3, 24) === 21);

console.log(`timeline self-check: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);

/**
 * Runnable self-check for booking validation. Not part of the app bundle.
 * Run with:  npx tsx src/lib/booking.selfcheck.ts
 */
import type { Booking, Room, Schedule } from '../types';
import { validateBooking, errorFor } from './booking';
import { addDays, todayISO } from './time';

const room: Room = {
  id: 701,
  code: 'A-701',
  name: 'Room A-701',
  building: 'Building A',
  floor: 7,
  type: 'classroom',
  capacity: 40,
  facilities: ['projector'],
  openTime: '08:00',
  closeTime: '20:00',
};

// Pick a future Monday so weekday-sensitive rules are stable.
function nextMonday(): string {
  let d = todayISO();
  for (let i = 0; i < 14; i++) {
    const day = new Date(d).getDay();
    if (day === 1 && d > todayISO()) return d;
    d = addDays(d, 1);
  }
  return addDays(todayISO(), 1);
}
const mon = nextMonday();

const schedules: Schedule[] = [
  { id: 's1', roomId: 701, dayOfWeek: 1, start: '08:00', end: '10:00', title: 'Web Programming' },
];

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${name}`);
  }
}

const base = { roomId: 701, date: mon, start: '10:00', end: '11:00', attendees: 6, purpose: 'Study group' };

// Valid booking
check('valid booking passes', validateBooking(base, { room, schedules, bookings: [] }).length === 0);

// Rule 1: Sunday closed
const sunday = (() => {
  let d = todayISO();
  for (let i = 0; i < 14; i++) {
    if (new Date(d).getDay() === 0 && d > todayISO()) return d;
    d = addDays(d, 1);
  }
  return d;
})();
check(
  'sunday is rejected',
  errorFor(validateBooking({ ...base, date: sunday }, { room, schedules, bookings: [] }), 'date') ===
    'This room is closed on Sundays.',
);

// Rule 2: max 3 hours
check(
  'over 3h rejected',
  errorFor(validateBooking({ ...base, start: '10:00', end: '14:00' }, { room, schedules, bookings: [] }), 'end') ===
    'Bookings can last at most 3 hours.',
);
// Rule 2: min 30 min — exactly 30 min is allowed
check('30 min allowed', validateBooking({ ...base, start: '10:00', end: '10:30' }, { room, schedules, bookings: [] }).length === 0);

// Rule 3: end before start
check(
  'end before start rejected',
  !!errorFor(validateBooking({ ...base, start: '11:00', end: '10:00' }, { room, schedules, bookings: [] }), 'end'),
);
// Rule 3: outside opening hours
check(
  'before open rejected',
  !!errorFor(validateBooking({ ...base, start: '07:00', end: '08:00' }, { room, schedules, bookings: [] }), 'start'),
);

// Rule 5: capacity
check(
  'over capacity rejected',
  errorFor(validateBooking({ ...base, attendees: 45 }, { room, schedules, bookings: [] }), 'attendees') ===
    'This room fits 40 people.',
);
check('zero attendees rejected', !!errorFor(validateBooking({ ...base, attendees: 0 }, { room, schedules, bookings: [] }), 'attendees'));

// Rule 6: class clash
check(
  'class overlap rejected',
  errorFor(validateBooking({ ...base, start: '09:00', end: '09:30' }, { room, schedules, bookings: [] }), 'start') ===
    'Overlaps Web Programming (08:00–10:00).',
);
// Rule 6: back-to-back allowed (class ends 10:00, booking starts 10:00)
check('back-to-back allowed', validateBooking({ ...base, start: '10:00', end: '11:00' }, { room, schedules, bookings: [] }).length === 0);

// Rule 6: own booking clash in same room
const own: Booking = { id: 'x', roomId: 701, date: mon, start: '13:00', end: '14:00', attendees: 2, purpose: 'Prev', createdAt: 0 };
check(
  'own-room overlap rejected',
  !!errorFor(validateBooking({ ...base, start: '13:30', end: '14:30' }, { room, schedules, bookings: [own] }), 'start'),
);

// Rule 7: double-booking across different rooms
const otherRoom: Booking = { id: 'y', roomId: 999, date: mon, start: '10:00', end: '11:00', attendees: 2, purpose: 'Elsewhere', createdAt: 0 };
check(
  'cross-room double booking rejected',
  !!errorFor(validateBooking({ ...base, start: '10:00', end: '11:00' }, { room, schedules, bookings: [otherRoom] }), 'start'),
);

// ignoreBookingId: moving own booking should not clash with itself
check(
  'ignore self when moving',
  validateBooking({ ...base, start: '13:00', end: '14:00' }, { room, schedules, bookings: [own], ignoreBookingId: 'x' }).length === 0,
);

// Rule 8: purpose length
check('short purpose rejected', !!errorFor(validateBooking({ ...base, purpose: 'ab' }, { room, schedules, bookings: [] }), 'purpose'));

console.log(`booking self-check: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);

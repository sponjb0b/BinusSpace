import type { Booking, Room, Schedule, TimelineBlock } from '../types';
import { SLOT_MINUTES, dayOfWeek, toHHMM, toMinutes } from './time';

/**
 * Grid placement of a block on a 30-minute row grid starting at `openMin`.
 * Returns the 1-based start row and row span, or null if outside the grid.
 */
export function blockRows(
  start: string,
  end: string,
  openMin: number,
  rowCount: number,
): { row: number; span: number } | null {
  const from = Math.max(0, Math.floor((toMinutes(start) - openMin) / SLOT_MINUTES));
  const to = Math.min(rowCount, Math.ceil((toMinutes(end) - openMin) / SLOT_MINUTES));
  return to > from ? { row: from + 1, span: to - from } : null;
}

/** Clamp a dragged booking's start row so the whole booking stays inside the grid. */
export function clampStartRow(pointerRow: number, grabRows: number, span: number, rowCount: number): number {
  return Math.min(Math.max(pointerRow - grabRows, 0), Math.max(rowCount - span, 0));
}

/** Split a free gap [start,end) into individual 30-minute slot blocks. */
function freeSlots(startMin: number, endMin: number): TimelineBlock[] {
  const slots: TimelineBlock[] = [];
  for (let t = startMin; t < endMin; t += SLOT_MINUTES) {
    slots.push({ kind: 'free', start: toHHMM(t), end: toHHMM(Math.min(t + SLOT_MINUTES, endMin)) });
  }
  return slots;
}

/**
 * Build the ordered timeline blocks for a room on a date: class schedules,
 * the user's bookings in this room, and the free gaps between them. Free time
 * is broken into 30-minute slots so every slot is individually bookable and a
 * drop target for drag-and-drop.
 */
export function buildTimeline(
  room: Room,
  schedules: Schedule[],
  bookings: Booking[],
  date: string,
): TimelineBlock[] {
  const open = toMinutes(room.openTime);
  const close = toMinutes(room.closeTime);
  const dow = dayOfWeek(date);

  const occupied: TimelineBlock[] = [];

  for (const s of schedules) {
    if (s.roomId === room.id && s.dayOfWeek === dow) {
      occupied.push({ kind: 'class', start: s.start, end: s.end, title: s.title });
    }
  }
  for (const b of bookings) {
    if (b.roomId === room.id && b.date === date) {
      occupied.push({ kind: 'booking', start: b.start, end: b.end, title: b.purpose, booking: b });
    }
  }

  occupied.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  const blocks: TimelineBlock[] = [];
  let cursor = open;
  for (const block of occupied) {
    const bStart = toMinutes(block.start);
    if (bStart > cursor) {
      blocks.push(...freeSlots(cursor, bStart));
    }
    blocks.push(block);
    cursor = Math.max(cursor, toMinutes(block.end));
  }
  if (cursor < close) {
    blocks.push(...freeSlots(cursor, close));
  }

  return blocks;
}

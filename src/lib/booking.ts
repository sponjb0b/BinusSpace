import type { Booking, Room, Schedule } from '../types';
import {
  MAX_DAYS_AHEAD,
  MAX_DURATION,
  MIN_DURATION,
  SLOT_MINUTES,
  addDays,
  dayOfWeek,
  isSunday,
  nowMinutes,
  rangesOverlap,
  todayISO,
  toMinutes,
} from './time';

export interface BookingDraft {
  roomId: number;
  date: string;
  start: string;
  end: string;
  attendees: number;
  purpose: string;
}

export type FieldKey = 'date' | 'start' | 'end' | 'attendees' | 'purpose';

export interface ValidationError {
  field: FieldKey;
  message: string;
}

export interface ValidationContext {
  room: Room;
  schedules: Schedule[]; // all schedules (will be filtered by room + day)
  bookings: Booking[]; // all user bookings
  /** When editing/moving, exclude this booking id from clash checks. */
  ignoreBookingId?: string;
}

/**
 * Validate a draft against all booking rules (1-8 in REQUIREMENTS.md).
 * Returns the list of broken rules; empty means valid.
 */
export function validateBooking(draft: BookingDraft, ctx: ValidationContext): ValidationError[] {
  const errors: ValidationError[] = [];
  const { room, schedules, bookings, ignoreBookingId } = ctx;

  const open = toMinutes(room.openTime);
  const close = toMinutes(room.closeTime);
  const start = toMinutes(draft.start);
  const end = toMinutes(draft.end);
  const duration = end - start;

  // Rule 1: closed on Sundays.
  if (isSunday(draft.date)) {
    errors.push({ field: 'date', message: 'This room is closed on Sundays.' });
  }

  // Rule 4: date window today .. +14 days; today's start must be in the future.
  const today = todayISO();
  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  if (draft.date < today) {
    errors.push({ field: 'date', message: 'You can only book from today onward.' });
  } else if (draft.date > maxDate) {
    errors.push({ field: 'date', message: `You can book up to ${MAX_DAYS_AHEAD} days ahead.` });
  } else if (draft.date === today && start <= nowMinutes()) {
    errors.push({ field: 'start', message: 'Start time must be later than now.' });
  }

  // Rule 2: 30-min increments, 30 min .. 3 h.
  if (start % SLOT_MINUTES !== 0 || end % SLOT_MINUTES !== 0) {
    errors.push({ field: 'start', message: 'Use 30-minute time slots.' });
  }
  if (duration > 0 && duration < MIN_DURATION) {
    errors.push({ field: 'end', message: 'Bookings must be at least 30 minutes.' });
  }
  if (duration > MAX_DURATION) {
    errors.push({ field: 'end', message: 'Bookings can last at most 3 hours.' });
  }

  // Rule 3: end after start, both inside opening hours.
  if (end <= start) {
    errors.push({ field: 'end', message: 'End time must be after start time.' });
  }
  if (start < open || end > close) {
    errors.push({
      field: 'start',
      message: `This room is open ${room.openTime}–${room.closeTime}.`,
    });
  }

  // Rule 5: attendees 1 .. capacity.
  if (!Number.isFinite(draft.attendees) || draft.attendees < 1) {
    errors.push({ field: 'attendees', message: 'At least 1 attendee is required.' });
  } else if (draft.attendees > room.capacity) {
    errors.push({ field: 'attendees', message: `This room fits ${room.capacity} people.` });
  }

  // Rule 6: no clash with class schedule (same room, same weekday) or own
  // bookings in the same room. Back-to-back is allowed (touching edges ok).
  if (end > start) {
    const dow = dayOfWeek(draft.date);
    const classClash = schedules.find(
      (s) =>
        s.roomId === room.id &&
        s.dayOfWeek === dow &&
        rangesOverlap(start, end, toMinutes(s.start), toMinutes(s.end)),
    );
    if (classClash) {
      errors.push({
        field: 'start',
        message: `Overlaps ${classClash.title} (${classClash.start}–${classClash.end}).`,
      });
    } else {
      const roomClash = bookings.find(
        (b) =>
          b.id !== ignoreBookingId &&
          b.roomId === room.id &&
          b.date === draft.date &&
          rangesOverlap(start, end, toMinutes(b.start), toMinutes(b.end)),
      );
      if (roomClash) {
        errors.push({
          field: 'start',
          message: `Overlaps your booking (${roomClash.start}–${roomClash.end}).`,
        });
      }
    }

    // Rule 7: user cannot hold two bookings at the same time, any room.
    const selfClash = bookings.find(
      (b) =>
        b.id !== ignoreBookingId &&
        b.roomId !== room.id &&
        b.date === draft.date &&
        rangesOverlap(start, end, toMinutes(b.start), toMinutes(b.end)),
    );
    if (selfClash) {
      errors.push({
        field: 'start',
        message: `You already have a booking at this time.`,
      });
    }
  }

  // Rule 8: purpose required, 3..100 chars.
  const purpose = draft.purpose.trim();
  if (purpose.length < 3 || purpose.length > 100) {
    errors.push({ field: 'purpose', message: 'Add a purpose (3–100 characters).' });
  }

  return errors;
}

/** First error message for a given field, or undefined. */
export function errorFor(errors: ValidationError[], field: FieldKey): string | undefined {
  return errors.find((e) => e.field === field)?.message;
}

import type { Booking } from '../types';
import { nowMinutes, todayISO, toMinutes } from './time';

/** A booking is "past" once its end time has passed (today, earlier time) or its date is before today. */
export function isPast(b: Booking): boolean {
  const today = todayISO();
  if (b.date < today) return true;
  if (b.date > today) return false;
  return toMinutes(b.end) <= nowMinutes();
}

export function upcomingBookings(bookings: Booking[]): Booking[] {
  return bookings
    .filter((b) => !isPast(b))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

export function pastBookings(bookings: Booking[]): Booking[] {
  return bookings
    .filter(isPast)
    .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
}

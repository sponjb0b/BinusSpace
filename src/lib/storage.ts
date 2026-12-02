import type { Booking } from '../types';

const KEY = 'binusspace.bookings.v1';

export function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    // Shallow shape guard; drop anything malformed rather than crash.
    return parsed.filter((b): b is Booking => {
      const o = b as Partial<Booking>;
      return (
        typeof o.id === 'string' &&
        typeof o.roomId === 'number' &&
        typeof o.date === 'string' &&
        typeof o.start === 'string' &&
        typeof o.end === 'string' &&
        typeof o.attendees === 'number' &&
        typeof o.purpose === 'string'
      );
    });
  } catch {
    return [];
  }
}

export function saveBookings(bookings: Booking[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(bookings));
  } catch {
    // Storage full or unavailable; nothing we can safely recover here.
  }
}

export function newBookingId(): string {
  return `b-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const SIDEBAR_KEY = 'binusspace.sidebar.minimized';

export function loadSidebarMinimized(): boolean {
  return localStorage.getItem(SIDEBAR_KEY) === '1';
}

export function saveSidebarMinimized(minimized: boolean): void {
  localStorage.setItem(SIDEBAR_KEY, minimized ? '1' : '0');
}

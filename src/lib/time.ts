/** Time and date helpers. All times are "HH:mm" 24h strings. */

export const SLOT_MINUTES = 30;
export const MIN_DURATION = 30;
export const MAX_DURATION = 180; // 3 hours
export const MAX_DAYS_AHEAD = 14;

const FACILITY_LABELS: Record<string, string> = {
  projector: 'Projector',
  whiteboard: 'Whiteboard',
  ac: 'AC',
  pcs: 'PCs',
  'sound-system': 'Sound system',
};

const TYPE_LABELS: Record<string, string> = {
  classroom: 'Classroom',
  lab: 'Lab',
  meeting: 'Meeting',
  auditorium: 'Auditorium',
};

export function facilityLabel(f: string): string {
  return FACILITY_LABELS[f] ?? f;
}

export function typeLabel(t: string): string {
  return TYPE_LABELS[t] ?? t;
}

/** "HH:mm" -> minutes since midnight. */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** minutes since midnight -> "HH:mm". */
export function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Generate 30-min time options from open to close (inclusive). */
export function timeOptions(open: string, close: string): string[] {
  const out: string[] = [];
  for (let t = toMinutes(open); t <= toMinutes(close); t += SLOT_MINUTES) {
    out.push(toHHMM(t));
  }
  return out;
}

/** Two [start,end) ranges overlap (touching edges do not count as overlap). */
export function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

// --- Date helpers (local time, "YYYY-MM-DD") ---

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Parse "YYYY-MM-DD" into a local Date at midnight. */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

/** 0 = Sun .. 6 = Sat, matching Date.getDay(). */
export function dayOfWeek(iso: string): number {
  return fromISODate(iso).getDay();
}

export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function isSunday(iso: string): boolean {
  return dayOfWeek(iso) === 0;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Mon, 16 Nov 2026" */
export function formatLongDate(iso: string): string {
  const d = fromISODate(iso);
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

/** "Mon 16 Nov" (toast style, no year) */
export function formatShortDate(iso: string): string {
  const d = fromISODate(iso);
  return `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

/** "Mon, 16 Nov" (My Bookings list style) */
export function formatListDate(iso: string): string {
  const d = fromISODate(iso);
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

/** Current time in minutes since midnight (for "today" rules). */
export function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

/** Round minutes up to the next 30-min slot. */
export function snapToSlot(minutes: number): number {
  return Math.round(minutes / SLOT_MINUTES) * SLOT_MINUTES;
}

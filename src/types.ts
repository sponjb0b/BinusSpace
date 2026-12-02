export type RoomType = 'classroom' | 'lab' | 'meeting' | 'auditorium';

export interface Room {
  id: number;
  code: string;
  name: string;
  building: string;
  floor: number;
  type: RoomType;
  capacity: number;
  facilities: string[];
  openTime: string; // "HH:mm"
  closeTime: string; // "HH:mm"
}

export interface Schedule {
  id: string;
  roomId: number;
  dayOfWeek: number; // 1 = Mon .. 6 = Sat (0 = Sun closed)
  start: string; // "HH:mm"
  end: string; // "HH:mm"
  title: string;
}

export interface Dataset {
  rooms: Room[];
  schedules: Schedule[];
}

/** A booking the user created, persisted in the browser. */
export interface Booking {
  id: string;
  roomId: number;
  date: string; // "YYYY-MM-DD"
  start: string; // "HH:mm"
  end: string; // "HH:mm"
  attendees: number;
  purpose: string;
  createdAt: number;
}

/** A block drawn on the room timeline. */
export type TimelineBlockKind = 'class' | 'booking' | 'free';

export interface TimelineBlock {
  kind: TimelineBlockKind;
  start: string; // "HH:mm"
  end: string; // "HH:mm"
  title?: string;
  booking?: Booking;
}

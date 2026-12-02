import { useMemo, useState } from 'react';
import type { Booking, Room, Schedule } from '../types';
import { Modal } from './Modal';
import { errorFor, validateBooking } from '../lib/booking';
import { timeOptions, toHHMM, toMinutes } from '../lib/time';

interface Props {
  room: Room;
  schedules: Schedule[];
  bookings: Booking[];
  booking: Booking;
  onClose: () => void;
  onSave: (start: string, end: string) => void;
}

/** Keyboard-friendly way to change a booking's time (no mouse / drag needed). */
export function EditTimeModal({ room, schedules, bookings, booking, onClose, onSave }: Props) {
  const duration = toMinutes(booking.end) - toMinutes(booking.start);
  const starts = useMemo(() => {
    const close = toMinutes(room.closeTime);
    return timeOptions(room.openTime, room.closeTime).filter((t) => toMinutes(t) + duration <= close);
  }, [room, duration]);

  const [start, setStart] = useState(booking.start);
  const end = toHHMM(toMinutes(start) + duration);

  const errors = validateBooking(
    { roomId: room.id, date: booking.date, start, end, attendees: booking.attendees, purpose: booking.purpose },
    { room, schedules, bookings, ignoreBookingId: booking.id },
  );
  const timeErr = errorFor(errors, 'start') ?? errorFor(errors, 'end');

  return (
    <Modal onClose={onClose} labelledBy="edit-title">
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          if (errors.length === 0) onSave(start, end);
        }}
      >
        <div className="modal__head">
          <h2 className="modal__title" id="edit-title">
            Edit time
          </h2>
          <span className="modal__esc">Esc to close</span>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="et-start">
            New start time ({duration} min booking)
          </label>
          <select
            id="et-start"
            className={`select${timeErr ? ' input--error' : ''}`}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          >
            {starts.map((t) => (
              <option key={t} value={t}>
                {t} – {toHHMM(toMinutes(t) + duration)}
              </option>
            ))}
          </select>
          {timeErr && <span className="field__error">{timeErr}</span>}
        </div>

        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={errors.length > 0}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}

import { useMemo, useState } from 'react';
import type { Booking, Room, Schedule } from '../types';
import { Modal } from './Modal';
import { errorFor, validateBooking } from '../lib/booking';
import type { FieldKey } from '../lib/booking';
import { formatLongDate, timeOptions, toHHMM, toMinutes } from '../lib/time';

interface Props {
  room: Room;
  schedules: Schedule[];
  bookings: Booking[];
  date: string; // selected timeline date
  /** Pre-filled start time from a clicked free slot, if any. */
  initialStart?: string;
  onClose: () => void;
  onConfirm: (draft: { date: string; start: string; end: string; attendees: number; purpose: string }) => void;
}

/** Default end = start + 1h, clamped to close time. */
function defaultEnd(room: Room, start: string): string {
  const end = Math.min(toMinutes(start) + 60, toMinutes(room.closeTime));
  return toHHMM(end);
}

export function BookingForm({ room, schedules, bookings, date, initialStart, onClose, onConfirm }: Props) {
  const starts = useMemo(() => timeOptions(room.openTime, room.closeTime).slice(0, -1), [room]);
  const ends = useMemo(() => timeOptions(room.openTime, room.closeTime).slice(1), [room]);

  const firstStart = initialStart ?? starts[0] ?? room.openTime;
  const [start, setStart] = useState(firstStart);
  const [end, setEnd] = useState(defaultEnd(room, firstStart));
  const [attendees, setAttendees] = useState('1');
  const [purpose, setPurpose] = useState('');
  const [touched, setTouched] = useState<Record<FieldKey, boolean>>({
    date: false,
    start: false,
    end: false,
    attendees: false,
    purpose: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const draft = {
    roomId: room.id,
    date,
    start,
    end,
    attendees: Number(attendees),
    purpose,
  };

  const errors = useMemo(
    () => validateBooking(draft, { room, schedules, bookings }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [room, schedules, bookings, date, start, end, attendees, purpose],
  );

  const show = (field: FieldKey) => (submitted || touched[field] ? errorFor(errors, field) : undefined);
  const blur = (field: FieldKey) => setTouched((t) => ({ ...t, [field]: true }));

  const submit = () => {
    setSubmitted(true);
    if (errors.length > 0) return;
    onConfirm({ date, start, end, attendees: Number(attendees), purpose: purpose.trim() });
  };

  const dateErr = show('date');
  const startErr = show('start');
  const endErr = show('end');
  const attErr = show('attendees');
  const purErr = show('purpose');

  return (
    <Modal onClose={onClose} labelledBy="booking-title">
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="modal__head">
          <h2 className="modal__title" id="booking-title">
            Book {room.code}
          </h2>
          <span className="modal__esc">Esc to close</span>
        </div>

        <div className="field">
          <span className="field__label">Date</span>
          <div className="input mono" aria-live="polite">
            {formatLongDate(date)}
          </div>
          {dateErr && <span className="field__error">{dateErr}</span>}
        </div>

        <div className="form-row-2">
          <div className="field">
            <label className="field__label" htmlFor="bf-start">
              Start time
            </label>
            <select
              id="bf-start"
              className={`select${startErr ? ' input--error' : ''}`}
              value={start}
              onChange={(e) => setStart(e.target.value)}
              onBlur={() => blur('start')}
            >
              {starts.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="bf-end">
              End time
            </label>
            <select
              id="bf-end"
              className={`select${endErr ? ' input--error' : ''}`}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              onBlur={() => blur('end')}
            >
              {ends.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        {(startErr || endErr) && <span className="field__error">{startErr ?? endErr}</span>}

        <div className="field">
          <label className="field__label" htmlFor="bf-att">
            Attendees
          </label>
          <input
            id="bf-att"
            type="number"
            min={1}
            max={room.capacity}
            className={`input${attErr ? ' input--error' : ''}`}
            value={attendees}
            onChange={(e) => setAttendees(e.target.value)}
            onBlur={() => blur('attendees')}
          />
          {attErr && <span className="field__error">{attErr}</span>}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="bf-purpose">
            Purpose
          </label>
          <input
            id="bf-purpose"
            type="text"
            maxLength={100}
            className={`input${purErr ? ' input--error' : ''}`}
            value={purpose}
            placeholder="Study group for final exam"
            onChange={(e) => setPurpose(e.target.value)}
            onBlur={() => blur('purpose')}
          />
          {purErr && <span className="field__error">{purErr}</span>}
        </div>

        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={errors.length > 0}>
            Confirm
          </button>
        </div>
      </form>
    </Modal>
  );
}

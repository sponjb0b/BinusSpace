import type { Booking, Room } from '../types';
import { Modal } from './Modal';
import { formatLongDate } from '../lib/time';

interface Props {
  booking: Booking;
  room: Room | undefined;
  onKeep: () => void;
  onCancel: () => void;
}

export function CancelModal({ booking, room, onKeep, onCancel }: Props) {
  return (
    <Modal onClose={onKeep} labelledBy="cancel-title">
      <div className="modal__head">
        <h2 className="modal__title" id="cancel-title">
          Cancel this booking?
        </h2>
      </div>

      <div className="summary-card">
        <div className="summary-card__title">
          {room?.code ?? `Room ${booking.roomId}`} · {formatLongDate(booking.date)} · {booking.start}–{booking.end}
        </div>
        <div className="summary-card__sub">
          {booking.purpose} · {booking.attendees} people
        </div>
      </div>
      <p className="muted">This can't be undone.</p>

      <div className="modal__actions">
        <button type="button" className="btn" onClick={onKeep}>
          Keep booking
        </button>
        <button type="button" className="btn btn--danger" onClick={onCancel}>
          Cancel booking
        </button>
      </div>
    </Modal>
  );
}

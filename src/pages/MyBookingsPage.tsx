import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import type { Booking } from '../types';
import { pastBookings, upcomingBookings } from '../lib/bookings-util';
import { formatListDate } from '../lib/time';
import { CancelModal } from '../components/CancelModal';

type Tab = 'upcoming' | 'past';

export function MyBookingsPage() {
  const { dataset, bookings, cancelBooking, pushToast } = useApp();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const upcoming = upcomingBookings(bookings);
  const past = pastBookings(bookings);
  const rows = tab === 'upcoming' ? upcoming : past;

  const roomOf = (b: Booking) => dataset?.rooms.find((r) => r.id === b.roomId);

  const doCancel = () => {
    if (!toCancel) return;
    const room = roomOf(toCancel);
    cancelBooking(toCancel.id);
    pushToast('success', `Booking cancelled${room ? ` · ${room.code}` : ''}`);
    setToCancel(null);
  };

  return (
    <>
      <header className="page-head">
        <h1 className="headline">My Bookings</h1>
      </header>

      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'upcoming'}
          className={`tab${tab === 'upcoming' ? ' tab--active' : ''}`}
          onClick={() => setTab('upcoming')}
        >
          Upcoming <span className="tab__count">({upcoming.length})</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === 'past'}
          className={`tab${tab === 'past' ? ' tab--active' : ''}`}
          onClick={() => setTab('past')}
        >
          Past <span className="tab__count">({past.length})</span>
        </button>
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <p>{tab === 'upcoming' ? 'No upcoming bookings.' : 'No past bookings.'}</p>
          <Link to="/rooms" className="btn">
            Browse rooms
          </Link>
        </div>
      ) : (
        <div>
          {rows.map((b) => {
            const room = roomOf(b);
            return (
              <div key={b.id} className="booking-row">
                <span className="booking-row__date">{formatListDate(b.date)}</span>
                <span className="booking-row__time">
                  {b.start}–{b.end}
                </span>
                <span>
                  {room?.code ?? `Room ${b.roomId}`} · {b.purpose}
                </span>
                <span className="booking-row__people">{b.attendees} people</span>
                {tab === 'upcoming' ? (
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => setToCancel(b)}>
                    Cancel
                  </button>
                ) : (
                  <span />
                )}
              </div>
            );
          })}
        </div>
      )}

      {toCancel && (
        <CancelModal
          booking={toCancel}
          room={roomOf(toCancel)}
          onKeep={() => setToCancel(null)}
          onCancel={doCancel}
        />
      )}
    </>
  );
}

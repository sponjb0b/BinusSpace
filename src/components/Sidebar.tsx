import { NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { upcomingBookings } from '../lib/bookings-util';

interface Props {
  minimized: boolean;
  onToggle: () => void;
}

function RoomsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="2.5" y="2.5" width="15" height="15" />
      <line x1="2.5" y1="7.5" x2="17.5" y2="7.5" />
    </svg>
  );
}

function BookingsIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
      <rect x="3" y="4" width="14" height="13" />
      <line x1="3" y1="8" x2="17" y2="8" />
      <line x1="7" y1="2.5" x2="7" y2="5.5" />
      <line x1="13" y1="2.5" x2="13" y2="5.5" />
    </svg>
  );
}

export function Sidebar({ minimized, onToggle }: Props) {
  const { bookings } = useApp();
  const upcomingCount = upcomingBookings(bookings).length;
  const location = useLocation();

  // Room detail (/rooms/:id) counts as the Rooms menu.
  const roomsActive = location.pathname === '/' || location.pathname.startsWith('/rooms');

  return (
    <aside className="sidebar">
      <div className="sidebar__head">
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden>
            BS
          </span>
          <span>BinusSpace</span>
        </div>
        <button
          type="button"
          className="sidebar__toggle"
          onClick={onToggle}
          aria-label={minimized ? 'Expand sidebar' : 'Minimize sidebar'}
          title={minimized ? 'Expand' : 'Minimize'}
        >
          {minimized ? '»' : '«'}
        </button>
      </div>

      <nav className="sidebar__nav">
        <NavLink
          to="/rooms"
          className={() => `navitem${roomsActive ? ' navitem--active' : ''}`}
        >
          <span className="navitem__icon">
            <RoomsIcon />
          </span>
          <span className="navitem__label">Rooms</span>
          <span className="navitem__tip">Rooms</span>
        </NavLink>

        <NavLink
          to="/my-bookings"
          className={({ isActive }) => `navitem${isActive ? ' navitem--active' : ''}`}
        >
          <span className="navitem__icon">
            <BookingsIcon />
          </span>
          <span className="navitem__label">My Bookings</span>
          {upcomingCount > 0 && <span className="navitem__badge mono">{upcomingCount}</span>}
          <span className="navitem__tip">My Bookings</span>
        </NavLink>
      </nav>
    </aside>
  );
}

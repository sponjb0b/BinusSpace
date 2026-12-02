import { useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import type { Booking, Room, TimelineBlock } from '../types';
import { blockRows, buildTimeline, clampStartRow } from '../lib/timeline';
import { validateBooking } from '../lib/booking';
import { isPast } from '../lib/bookings-util';
import { BookingForm } from '../components/BookingForm';
import { EditTimeModal } from '../components/EditTimeModal';
import {
  MAX_DAYS_AHEAD,
  SLOT_MINUTES,
  addDays,
  facilityLabel,
  formatLongDate,
  formatShortDate,
  isSunday,
  nowMinutes,
  toHHMM,
  toMinutes,
  todayISO,
  typeLabel,
} from '../lib/time';

export function RoomDetailPage() {
  const { id } = useParams();
  const { dataset, loading, error, bookings, addBooking, updateBooking, pushToast } = useApp();

  const [date, setDate] = useState(todayISO());
  const [formStart, setFormStart] = useState<string | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Booking | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropRow, setDropRow] = useState<number | null>(null); // 0-based start row of the drop preview
  const gridRef = useRef<HTMLDivElement>(null);
  const grabRows = useRef(0); // which row of the booking the pointer grabbed (0 = top)

  // Current time (minutes since midnight), refreshed every 30s for the "now" line.
  const [now, setNow] = useState(() => nowMinutes());
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowMinutes()), 30_000);
    return () => clearInterval(id);
  }, []);
  const room: Room | undefined = dataset?.rooms.find((r) => String(r.id) === id);
  const schedules = dataset?.schedules ?? [];

  const blocks = useMemo(() => {
    if (!room) return [];
    return buildTimeline(room, schedules, bookings, date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, schedules, bookings, date]);

  if (loading) return <div className="loader">Loading room…</div>;
  if (error)
    return (
      <div className="status">
        <div className="status__title">Couldn't load data</div>
        <p>{error}</p>
      </div>
    );

  if (!room) {
    return (
      <div className="status">
        <div className="status__big">?</div>
        <div className="status__title">Room not found</div>
        <p>There is no room with ID {id}.</p>
        <Link to="/rooms" className="btn">
          Back to rooms
        </Link>
      </div>
    );
  }

  const today = todayISO();
  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  const canPrev = date > today;
  const canNext = date < maxDate;

  // Timeline grid: one fixed-height row per 30-minute slot.
  const openMin = toMinutes(room.openTime);
  const closeMin = toMinutes(room.closeTime);
  const rowCount = Math.max(0, Math.ceil((closeMin - openMin) / SLOT_MINUTES));
  const isToday = date === today;
  const showNow = isToday && now >= openMin && now <= closeMin;

  const openForm = (start?: string) => {
    setFormStart(start);
    setFormOpen(true);
  };

  const confirmBooking = (draft: { date: string; start: string; end: string; attendees: number; purpose: string }) => {
    addBooking({ roomId: room.id, ...draft });
    setFormOpen(false);
    pushToast('success', `${room.code} booked for ${formatShortDate(draft.date)}, ${draft.start}–${draft.end}`);
  };

  const saveEdit = (start: string, end: string) => {
    if (!editing) return;
    updateBooking(editing.id, { start, end });
    setEditing(null);
    pushToast('success', `Booking moved to ${formatShortDate(editing.date)}, ${start}–${end}`);
  };

  // --- Drag and drop ---
  // The whole timeline grid is the drop target, so a booking can land anywhere,
  // including on top of its own old position (validation ignores the booking itself).
  const dragged = dragId ? bookings.find((x) => x.id === dragId) : undefined;
  const spanOf = (b: Booking) => Math.ceil((toMinutes(b.end) - toMinutes(b.start)) / SLOT_MINUTES);
  const dragSpan = dragged ? spanOf(dragged) : 0;

  /** Rendered height of one 30-minute row in px. */
  const slotPx = () => (gridRef.current && rowCount ? gridRef.current.clientHeight / rowCount : 0);

  /** 0-based start row for the dragged booking at pointer height `clientY`. */
  const startRowAt = (clientY: number): number | null => {
    const grid = gridRef.current;
    const px = slotPx();
    if (!grid || !px) return null;
    const pointerRow = Math.floor((clientY - grid.getBoundingClientRect().top) / px);
    return clampStartRow(pointerRow, grabRows.current, dragSpan, rowCount);
  };

  const startDrag = (b: Booking, e: DragEvent<HTMLDivElement>) => {
    const px = slotPx() || 1;
    const within = Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top) / px);
    grabRows.current = Math.min(Math.max(within, 0), spanOf(b) - 1);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', b.id); // Firefox needs data set for a drag to start
    setDragId(b.id);
  };

  const endDrag = () => {
    setDragId(null);
    setDropRow(null);
  };

  const onGridDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!dragged) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDropRow(startRowAt(e.clientY));
  };

  const onGridDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const b = dragged;
    const row = b ? startRowAt(e.clientY) : null;
    endDrag();
    if (!b || row === null) return;

    const duration = toMinutes(b.end) - toMinutes(b.start);
    const newStart = openMin + row * SLOT_MINUTES;
    if (newStart === toMinutes(b.start)) return; // dropped exactly where it already is
    const newEnd = newStart + duration;

    const draft = {
      roomId: room.id,
      date: b.date,
      start: toHHMM(newStart),
      end: toHHMM(newEnd),
      attendees: b.attendees,
      purpose: b.purpose,
    };
    const errs = validateBooking(draft, { room, schedules, bookings, ignoreBookingId: b.id });
    if (errs.length > 0) {
      pushToast('error', `Can't move here: ${errs[0].message}`);
      return;
    }
    updateBooking(b.id, { start: draft.start, end: draft.end });
    pushToast('success', `Booking moved to ${formatShortDate(b.date)}, ${draft.start}–${draft.end}`);
  };

  return (
    <>
      <header className="page-head">
        <nav className="breadcrumb">
          <Link to="/rooms">Rooms</Link> / {room.code}
        </nav>
        <h1 className="headline">{room.name}</h1>
      </header>

      <div className="detail-grid">
        <aside className="panel">
          <span className="label">Room info</span>
          <dl className="info-rows">
            <div className="info-row">
              <dt>Building</dt>
              <dd>
                {room.building}, Floor {room.floor}
              </dd>
            </div>
            <div className="info-row">
              <dt>Type</dt>
              <dd>{typeLabel(room.type)}</dd>
            </div>
            <div className="info-row">
              <dt>Capacity</dt>
              <dd className="mono">{room.capacity} people</dd>
            </div>
            <div className="info-row">
              <dt>Hours</dt>
              <dd className="mono">
                {room.openTime}–{room.closeTime}, Mon–Sat
              </dd>
            </div>
            <div className="info-row">
              <dt>Facilities</dt>
              <dd>{room.facilities.map(facilityLabel).join(', ')}</dd>
            </div>
          </dl>
          <button className="btn btn--primary" style={{ width: '100%' }} onClick={() => openForm(undefined)}>
            Book this room
          </button>
        </aside>

        <section className="panel">
          <div className="timeline-head">
            <div className="date-nav">
              <button
                type="button"
                className="date-nav__btn"
                disabled={!canPrev}
                onClick={() => setDate((d) => addDays(d, -1))}
                aria-label="Previous day"
              >
                ‹
              </button>
              <span className="date-nav__label">{formatLongDate(date)}</span>
              <button
                type="button"
                className="date-nav__btn"
                disabled={!canNext}
                onClick={() => setDate((d) => addDays(d, 1))}
                aria-label="Next day"
              >
                ›
              </button>
            </div>
            <input
              className="input mono"
              style={{ width: 170 }}
              type="date"
              value={date}
              min={today}
              max={maxDate}
              onChange={(e) => {
                if (e.target.value) setDate(e.target.value);
              }}
              aria-label="Pick date"
            />
          </div>

          {isSunday(date) ? (
            <div className="timeline">
              <div className="tl-closed">Closed</div>
            </div>
          ) : (
            <div
              ref={gridRef}
              className="timeline tl-grid"
              style={{ gridTemplateRows: `repeat(${rowCount}, var(--slot-h))` }}
              onDragOver={onGridDragOver}
              onDrop={onGridDrop}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropRow(null);
              }}
            >
              {Array.from({ length: rowCount }, (_, i) => {
                const t = openMin + i * SLOT_MINUTES;
                const onHour = t % 60 === 0;
                return (
                  <div
                    key={`line-${t}`}
                    className={`tl-line${onHour ? ' tl-line--hour' : ''}`}
                    style={{ gridRow: i + 1 }}
                  >
                    {onHour && <span className="tl-time">{toHHMM(t)}</span>}
                  </div>
                );
              })}

              {blocks.map((block, i) => {
                const pos = blockRows(block.start, block.end, openMin, rowCount);
                if (!pos) return null;
                // Past slots (today only) can't be booked: start must be after now.
                const bookable = !(isToday && toMinutes(block.start) <= now);
                return (
                  <TimelineBlockView
                    key={`${block.kind}-${block.start}-${i}`}
                    block={block}
                    row={pos.row}
                    span={pos.span}
                    bookable={bookable}
                    dragId={dragId}
                    onBook={() => openForm(block.start)}
                    onDragStart={startDrag}
                    onDragEnd={endDrag}
                    onEdit={(b) => setEditing(b)}
                  />
                );
              })}

              {dragged && dropRow !== null && (
                <div className="tl-drop" style={{ gridRow: `${dropRow + 1} / span ${dragSpan}` }}>
                  Drop: {toHHMM(openMin + dropRow * SLOT_MINUTES)}–
                  {toHHMM(openMin + dropRow * SLOT_MINUTES + toMinutes(dragged.end) - toMinutes(dragged.start))}
                </div>
              )}

              {showNow && (
                <div
                  className="tl-now"
                  aria-label={`Current time ${toHHMM(now)}`}
                  style={{ top: `calc(var(--slot-h) * ${(now - openMin) / SLOT_MINUTES})` }}
                />
              )}
            </div>
          )}

          <div className="legend">
            <span>
              <i className="cls" /> Class (from data)
            </span>
            <span>
              <i className="bk" /> Your booking
            </span>
            <span>
              <i className="fr" /> Free: click to book
            </span>
          </div>
        </section>
      </div>

      {formOpen && (
        <BookingForm
          room={room}
          schedules={schedules}
          bookings={bookings}
          date={date}
          initialStart={formStart}
          onClose={() => setFormOpen(false)}
          onConfirm={confirmBooking}
        />
      )}

      {editing && (
        <EditTimeModal
          room={room}
          schedules={schedules}
          bookings={bookings}
          booking={editing}
          onClose={() => setEditing(null)}
          onSave={saveEdit}
        />
      )}
    </>
  );
}

interface BlockProps {
  block: TimelineBlock;
  row: number;
  span: number;
  bookable: boolean;
  dragId: string | null;
  onBook: () => void;
  onDragStart: (b: Booking, e: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onEdit: (b: Booking) => void;
}

function TimelineBlockView({ block, row, span, bookable, dragId, onBook, onDragStart, onDragEnd, onEdit }: BlockProps) {
  const place = { gridRow: `${row} / span ${span}` };

  if (block.kind === 'class') {
    return (
      <div className="tl-block tl-block--class" style={place}>
        <span className="tl-block__title">{block.title}</span>
        <span className="mono">
          {block.start}–{block.end}
        </span>
      </div>
    );
  }

  if (block.kind === 'booking' && block.booking) {
    const b = block.booking;
    const movable = !isPast(b);
    return (
      <div
        className={`tl-block tl-block--booking${dragId === b.id ? ' dragging' : ''}`}
        style={place}
        draggable={movable}
        onDragStart={(e) => movable && onDragStart(b, e)}
        onDragEnd={onDragEnd}
      >
        <span className="tl-block__title">
          Your booking · {b.purpose} · {b.start}–{b.end}
        </span>
        {movable && (
          <button type="button" className="btn btn--sm" onClick={() => onEdit(b)}>
            Edit time
          </button>
        )}
      </div>
    );
  }

  // Free slot in the past (today only): rendered empty, no "+ Book".
  if (!bookable) return <div className="tl-block tl-block--past" style={place} />;

  return (
    <div
      className="tl-block tl-block--free"
      style={place}
      role="button"
      tabIndex={0}
      onClick={onBook}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onBook();
        }
      }}
    >
      <span className="tl-free__label">+ Book {block.start}</span>
    </div>
  );
}
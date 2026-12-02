import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import type { Room } from '../types';
import { facilityLabel, typeLabel } from '../lib/time';
import { useDebounced } from '../lib/useDebounced';

type SortKey = 'name' | 'capacity';

const FACILITY_ORDER = ['projector', 'whiteboard', 'ac', 'pcs', 'sound-system'];

export function RoomsPage() {
  const { dataset, loading, error, reload } = useApp();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  // Local search input state, debounced before it hits the URL.
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebounced(searchInput, 300);

  const building = params.get('building') ?? '';
  const minCapacity = params.get('minCapacity') ?? '';
  const facilityFilter = (params.get('facilities') ?? '').split(',').filter(Boolean);
  const sort = (params.get('sort') as SortKey) || 'name';

  // Push debounced search into URL without stacking history entries.
  useEffect(() => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (debouncedSearch) next.set('q', debouncedSearch);
        else next.delete('q');
        return next;
      },
      { replace: true },
    );
  }, [debouncedSearch, setParams]);

  const setParam = (key: string, value: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  const toggleFacility = (f: string) => {
    const set = new Set(facilityFilter);
    if (set.has(f)) set.delete(f);
    else set.add(f);
    setParam('facilities', [...set].join(','));
  };

  const clearFilters = () => {
    setSearchInput('');
    setParams({}, { replace: true });
  };

  const rooms = dataset?.rooms ?? [];
  const buildings = useMemo(() => [...new Set(rooms.map((r) => r.building))].sort(), [rooms]);

  const filtered = useMemo(() => {
    const q = (params.get('q') ?? '').trim().toLowerCase();
    const minCap = Number(minCapacity) || 0;

    const result = rooms.filter((r) => {
      if (q && !r.name.toLowerCase().includes(q) && !r.building.toLowerCase().includes(q)) return false;
      if (building && r.building !== building) return false;
      if (minCap && r.capacity < minCap) return false;
      if (facilityFilter.length && !facilityFilter.every((f) => r.facilities.includes(f))) return false;
      return true;
    });

    result.sort((a: Room, b: Room) =>
      sort === 'capacity' ? b.capacity - a.capacity : a.name.localeCompare(b.name),
    );
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, params, building, minCapacity, facilityFilter.join(','), sort]);

  if (loading) return <div className="loader">Loading rooms…</div>;
  if (error)
    return (
      <div className="status">
        <div className="status__title">Couldn't load data</div>
        <p>{error}</p>
        <button className="btn" onClick={reload}>
          Retry
        </button>
      </div>
    );

  return (
    <>
      <header className="page-head">
        <h1 className="headline">Rooms</h1>
      </header>

      <div className="toolbar">
        <input
          className="input"
          type="search"
          placeholder="Search room or building…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Search rooms"
        />
        <select
          className="select"
          value={building}
          onChange={(e) => setParam('building', e.target.value)}
          aria-label="Filter by building"
        >
          <option value="">All buildings</option>
          {buildings.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <input
          className="input"
          type="number"
          min={0}
          placeholder="Min. capacity"
          value={minCapacity}
          onChange={(e) => setParam('minCapacity', e.target.value)}
          aria-label="Minimum capacity"
        />
        <select
          className="select"
          value={sort}
          onChange={(e) => setParam('sort', e.target.value)}
          aria-label="Sort rooms"
        >
          <option value="name">Sort: Name (A–Z)</option>
          <option value="capacity">Sort: Capacity (high–low)</option>
        </select>
      </div>

      <div className="facilities">
        <span className="label">Facilities</span>
        {FACILITY_ORDER.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip${facilityFilter.includes(f) ? ' chip--on' : ''}`}
            aria-pressed={facilityFilter.includes(f)}
            onClick={() => toggleFacility(f)}
          >
            {facilityLabel(f)}
          </button>
        ))}
        <span className="toolbar__count" style={{ marginLeft: 'auto' }}>
          {filtered.length} {filtered.length === 1 ? 'room found' : 'rooms'}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <p>No rooms match your search.</p>
          <button className="inline-link" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div className="rooms-grid">
          {filtered.map((r) => (
            <button key={r.id} className="room-card" onClick={() => navigate(`/rooms/${r.id}`)}>
              <div className="room-card__thumb">
                <span className="room-card__code">{r.code}</span>
              </div>
              <div className="room-card__body">
                <div className="room-card__name">{r.name}</div>
                <div className="room-card__meta">
                  {r.building} · Floor {r.floor} · {typeLabel(r.type)}
                </div>
                <div className="room-card__cap">{r.capacity} seats</div>
                <div className="room-card__facilities">
                  {r.facilities.map((f) => (
                    <span key={f} className="tag">
                      {facilityLabel(f)}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

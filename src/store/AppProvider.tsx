import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Booking, Dataset } from '../types';
import { fetchDataset } from '../lib/api';
import { loadBookings, newBookingId, saveBookings } from '../lib/storage';
import { AppContext } from './AppContext';
import type { Toast, ToastKind } from './AppContext';

const TOAST_MS = 4000;

export function AppProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [bookings, setBookings] = useState<Booking[]>(() => loadBookings());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, number>>(new Map());

  // Load dataset (API simulation).
  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);
    fetchDataset(ctrl.signal)
      .then((data) => setDataset(data))
      .catch((e: unknown) => {
        if (ctrl.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'Failed to load data');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [reloadKey]);

  // Persist bookings on every change.
  useEffect(() => {
    saveBookings(bookings);
  }, [bookings]);

  // Clear toast timers on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => clearTimeout(t));
      map.clear();
    };
  }, []);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, message: string) => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, kind, message }]);
      const handle = window.setTimeout(() => dismissToast(id), TOAST_MS);
      timers.current.set(id, handle);
    },
    [dismissToast],
  );

  const addBooking = useCallback((b: Omit<Booking, 'id' | 'createdAt'>): Booking => {
    const full: Booking = { ...b, id: newBookingId(), createdAt: Date.now() };
    setBookings((prev) => [...prev, full]);
    return full;
  }, []);

  const updateBooking = useCallback(
    (id: string, patch: Partial<Pick<Booking, 'start' | 'end' | 'date'>>) => {
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    },
    [],
  );

  const cancelBooking = useCallback((id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
  }, []);

  return (
    <AppContext.Provider
      value={{
        dataset,
        loading,
        error,
        reload,
        bookings,
        addBooking,
        updateBooking,
        cancelBooking,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

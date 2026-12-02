import { createContext, useContext } from 'react';
import type { Booking, Dataset } from '../types';

export type ToastKind = 'success' | 'error';

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}

export interface AppState {
  dataset: Dataset | null;
  loading: boolean;
  error: string | null;
  reload: () => void;

  bookings: Booking[];
  addBooking: (b: Omit<Booking, 'id' | 'createdAt'>) => Booking;
  updateBooking: (id: string, patch: Partial<Pick<Booking, 'start' | 'end' | 'date'>>) => void;
  cancelBooking: (id: string) => void;

  toasts: Toast[];
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: string) => void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

import { useApp } from '../store/AppContext';

export function Toasts() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="toasts" role="region" aria-label="Notifications">
      {toasts.map((t) => (
        <div key={t.id} className={`toast${t.kind === 'error' ? ' toast--error' : ''}`} role="status">
          <span className="toast__icon" aria-hidden>
            {t.kind === 'error' ? '!' : '✓'}
          </span>
          <span className="toast__msg">{t.message}</span>
          <button type="button" className="toast__close" onClick={() => dismissToast(t.id)} aria-label="Dismiss">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

import type { Dataset } from '../types';

/**
 * Treat /data/db.json as an API: fetch over HTTP rather than importing the
 * JSON directly (per requirements, the file must not be imported in code).
 */
export async function fetchDataset(signal?: AbortSignal): Promise<Dataset> {
  const res = await fetch('/data/db.json', { signal });
  if (!res.ok) {
    throw new Error(`Failed to load data (${res.status})`);
  }
  const data = (await res.json()) as Dataset;
  if (!Array.isArray(data.rooms) || !Array.isArray(data.schedules)) {
    throw new Error('Data is malformed');
  }
  return data;
}

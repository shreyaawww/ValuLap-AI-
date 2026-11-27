import { SavedPrediction } from '../../shared/types';

const STORAGE_KEY = 'revalue_ai_prediction_history_v1';

export function getSavedPredictions(): SavedPrediction[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePredictionRecord(
  record: Omit<SavedPrediction, 'id' | 'createdAt'>
): SavedPrediction[] {
  const existing = getSavedPredictions();
  const next: SavedPrediction = {
    ...record,
    id:
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...existing].slice(0, 100);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function deletePredictionRecord(id: string): SavedPrediction[] {
  const updated = getSavedPredictions().filter((item) => item.id !== id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearAllPredictions(): SavedPrediction[] {
  window.localStorage.removeItem(STORAGE_KEY);
  return [];
}

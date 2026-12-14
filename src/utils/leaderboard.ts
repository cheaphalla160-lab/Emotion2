import type { SpeedMode } from '../data/emotions';

export interface LeaderboardEntry {
  id: string;
  studentName: string;
  score: number;
  accuracy: number;
  elapsedSeconds: number;
  speedMode: SpeedMode;
  playedAt: string;
}

const STORAGE_KEY = 'emotion_sky_catch_leaderboard_v1';

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LeaderboardEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as LeaderboardEntry).id === 'string' &&
          typeof (item as LeaderboardEntry).studentName === 'string' &&
          typeof (item as LeaderboardEntry).score === 'number'
      )
      .sort((a, b) => b.score - a.score || a.elapsedSeconds - b.elapsedSeconds);
  } catch {
    return [];
  }
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'playedAt'>
): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playedAt: new Date().toISOString(),
  };
  const updated = [...existing, newEntry]
    .sort((a, b) => b.score - a.score || a.elapsedSeconds - b.elapsedSeconds)
    .slice(0, 30);

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function clearLeaderboard(): LeaderboardEntry[] {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return [];
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

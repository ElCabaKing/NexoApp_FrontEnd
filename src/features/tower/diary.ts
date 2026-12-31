const KEY = 'nexo-tower';

/**
 * The decisions of the run in progress, kept in this device so that closing the
 * app loses nothing. Without storage the run simply starts again from below.
 */
export function readDiary(id: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as {
      id: string;
      decisions: string[];
    } | null;
    return saved?.id === id && Array.isArray(saved.decisions) ? saved.decisions : [];
  } catch {
    return [];
  }
}

export function writeDiary(id: string, decisions: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ id, decisions }));
  } catch {
    // Full or forbidden: the run goes on in memory.
  }
}

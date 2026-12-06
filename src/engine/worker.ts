import { generateDailyPuzzle, generatePuzzle } from './generator.ts';
import type { Difficulty, GeneratedPuzzle } from './types.ts';

export type EngineWorkerRequest =
  | { requestId: string; type: 'generate'; difficulty: Difficulty }
  | { requestId: string; type: 'daily'; dateKey: string };

export type EngineWorkerResponse =
  | { requestId: string; ok: true; puzzle: GeneratedPuzzle }
  | { requestId: string; ok: false; error: string };

interface WorkerScopeLike {
  onmessage: ((event: MessageEvent<EngineWorkerRequest>) => void) | null;
  postMessage: (message: EngineWorkerResponse) => void;
}

const workerScope = globalThis as unknown as WorkerScopeLike;

workerScope.onmessage = (event: MessageEvent<EngineWorkerRequest>): void => {
  const req = event.data;
  try {
    const puzzle =
      req.type === 'daily'
        ? generateDailyPuzzle(req.dateKey)
        : generatePuzzle(req.difficulty);
    workerScope.postMessage({ requestId: req.requestId, ok: true, puzzle });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown worker error';
    workerScope.postMessage({ requestId: req.requestId, ok: false, error: message });
  }
};

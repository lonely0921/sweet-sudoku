import { generateDailyPuzzle, generatePuzzle } from './generator.ts';
import { DIFFICULTIES, type Difficulty, type GeneratedPuzzle } from './types.ts';
import type { EngineWorkerRequest, EngineWorkerResponse } from './worker.ts';

const POOL_STORAGE_KEY = 'sweet-sudoku:v1:pool';
const TARGET_POOL_SIZE = 2;

type PoolMap = Record<Difficulty, GeneratedPuzzle[]>;

interface PendingRequest {
  resolve: (puzzle: GeneratedPuzzle) => void;
  reject: (reason: Error) => void;
}

function createEmptyPool(): PoolMap {
  return {
    easy: [],
    medium: [],
    hard: [],
    expert: [],
  };
}

function isValidStoredPuzzle(item: unknown): item is GeneratedPuzzle {
  if (typeof item !== 'object' || item === null) return false;
  const candidate = item as Partial<GeneratedPuzzle>;
  return (
    typeof candidate.id === 'string' &&
    Array.isArray(candidate.puzzle) &&
    candidate.puzzle.length === 81 &&
    Array.isArray(candidate.solution) &&
    candidate.solution.length === 81 &&
    typeof candidate.difficulty === 'string' &&
    typeof candidate.givens === 'number'
  );
}

export interface PuzzlePoolOptions {
  enableStorage?: boolean;
  enableWorker?: boolean;
  targetSize?: number;
}

export class PuzzlePool {
  private queues: PoolMap = createEmptyPool();
  private inFlightCounts: Record<Difficulty, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
    expert: 0,
  };
  private dailyCache = new Map<string, GeneratedPuzzle>();
  private worker: Worker | null = null;
  private workerFailed = false;
  private pending = new Map<string, PendingRequest>();
  private nextRequestSeq = 0;
  private readonly enableStorage: boolean;
  private readonly enableWorker: boolean;
  private readonly targetSize: number;

  constructor(options: PuzzlePoolOptions = {}) {
    this.enableStorage = options.enableStorage ?? typeof localStorage !== 'undefined';
    this.enableWorker = options.enableWorker ?? typeof Worker !== 'undefined';
    this.targetSize = options.targetSize ?? TARGET_POOL_SIZE;
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    if (!this.enableStorage || typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(POOL_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) return;
      const record = parsed as Partial<Record<Difficulty, unknown>>;
      for (const diff of DIFFICULTIES) {
        const list = record[diff];
        if (Array.isArray(list)) {
          this.queues[diff] = list
            .filter(isValidStoredPuzzle)
            .slice(0, this.targetSize);
        }
      }
    } catch {
      // Ignore corrupt pool cache safely
    }
  }

  private saveToStorage(): void {
    if (!this.enableStorage || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(POOL_STORAGE_KEY, JSON.stringify(this.queues));
    } catch {
      // Ignore quota errors on pool cache
    }
  }

  private getOrCreateWorker(): Worker | null {
    if (!this.enableWorker || this.workerFailed || typeof Worker === 'undefined') {
      return null;
    }
    if (this.worker) return this.worker;

    try {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<EngineWorkerResponse>) => {
        const res = event.data;
        const entry = this.pending.get(res.requestId);
        if (!entry) return;
        this.pending.delete(res.requestId);
        if (res.ok) {
          entry.resolve(res.puzzle);
        } else {
          entry.reject(new Error(res.error));
        }
      };
      worker.onerror = () => {
        this.workerFailed = true;
        this.worker?.terminate();
        this.worker = null;
        for (const [id, entry] of this.pending) {
          this.pending.delete(id);
          entry.reject(new Error('Worker failed'));
        }
      };
      this.worker = worker;
      return worker;
    } catch {
      this.workerFailed = true;
      return null;
    }
  }

  private runInWorker(
    payload:
      | { type: 'generate'; difficulty: Difficulty }
      | { type: 'daily'; dateKey: string },
  ): Promise<GeneratedPuzzle> {
    const worker = this.getOrCreateWorker();
    if (!worker) {
      return Promise.resolve(
        payload.type === 'daily'
          ? generateDailyPuzzle(payload.dateKey)
          : generatePuzzle(payload.difficulty),
      );
    }

    const requestId = `req-${++this.nextRequestSeq}`;
    const message: EngineWorkerRequest =
      payload.type === 'daily'
        ? { requestId, type: 'daily', dateKey: payload.dateKey }
        : { requestId, type: 'generate', difficulty: payload.difficulty };

    return new Promise<GeneratedPuzzle>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      worker.postMessage(message);
    }).catch(() =>
      payload.type === 'daily'
        ? generateDailyPuzzle(payload.dateKey)
        : generatePuzzle(payload.difficulty),
    );
  }

  private refill(difficulty: Difficulty): void {
    const currentTotal = this.queues[difficulty].length + this.inFlightCounts[difficulty];
    const needed = this.targetSize - currentTotal;
    if (needed <= 0) return;

    for (let i = 0; i < needed; i++) {
      this.inFlightCounts[difficulty]++;
      void this.runInWorker({ type: 'generate', difficulty })
        .then((puzzle) => {
          if (this.queues[difficulty].length < this.targetSize) {
            this.queues[difficulty].push(puzzle);
            this.saveToStorage();
          }
        })
        .catch(() => {
          // Silently ignore background pre-warm failures
        })
        .finally(() => {
          this.inFlightCounts[difficulty] = Math.max(0, this.inFlightCounts[difficulty] - 1);
        });
    }
  }

  warmUp(): void {
    for (const diff of DIFFICULTIES) {
      this.refill(diff);
    }
  }

  getPoolSize(difficulty: Difficulty): number {
    return this.queues[difficulty].length;
  }

  async takePuzzle(difficulty: Difficulty): Promise<GeneratedPuzzle> {
    const cached = this.queues[difficulty].shift();
    if (cached) {
      this.saveToStorage();
      this.refill(difficulty);
      return cached;
    }

    const puzzle = await this.runInWorker({ type: 'generate', difficulty });
    this.refill(difficulty);
    return puzzle;
  }

  async getDailyPuzzle(dateKey: string): Promise<GeneratedPuzzle> {
    const existing = this.dailyCache.get(dateKey);
    if (existing) return existing;

    const puzzle = await this.runInWorker({ type: 'daily', dateKey });
    this.dailyCache.set(dateKey, puzzle);
    return puzzle;
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [id, entry] of this.pending) {
      this.pending.delete(id);
      entry.reject(new Error('PuzzlePool disposed'));
    }
  }
}

export const puzzlePool = new PuzzlePool();

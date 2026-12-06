export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export const DIFFICULTIES: readonly Difficulty[] = [
  'easy',
  'medium',
  'hard',
  'expert',
] as const;

export type Grid = number[];

export type TechniqueName =
  | 'nakedSingle'
  | 'hiddenSingleBox'
  | 'hiddenSingleLine'
  | 'pointing'
  | 'boxLine'
  | 'nakedPair'
  | 'hiddenPair'
  | 'nakedTriple'
  | 'hiddenTriple'
  | 'xWing'
  | 'xyWing'
  | 'simpleColoring';

export type TechniqueCounts = Record<TechniqueName, number>;

export interface GradeResult {
  solvable: boolean;
  difficulty: Difficulty | null;
  maxTechnique: TechniqueName | null;
  maxTier: 0 | 1 | 2 | 3 | 4;
  score: number;
  techniqueCounts: TechniqueCounts;
  givens: number;
}

export interface GeneratedPuzzle {
  id: string;
  puzzle: Grid;
  solution: Grid;
  difficulty: Difficulty;
  givens: number;
  grade: GradeResult;
  dateKey?: string;
}

export interface ConflictReport {
  conflictCells: Set<number>;
  digitCounts: number[];
  conflictingDigits: Set<number>;
}

export interface CompletedUnits {
  rows: number[];
  cols: number[];
  boxes: number[];
}

import { marshRouteOptions, REGIONS, type Encounter } from './adventureQuestions';

export const MAPS = [
  [
    '###..E##',
    '#*..#..#',
    '#..#...#',
    '#..G.#*#',
    '#.#....#',
    '#S..#..#',
    '##..####',
  ],
  [
    '##~E..*#',
    '#..=...#',
    '#~~A~~B#',
    '#*.=G..#',
    '#.~~~~=#',
    '#S.....#',
    '##.##~~#',
  ],
  [
    '##..E###',
    '#*#...*#',
    '#..#G#.#',
    '#..#...#',
    '#.##.#.#',
    '#S...#.#',
    '###.*..#',
  ],
] as const;

export type Direction = 'up' | 'down' | 'left' | 'right';
type Position = { x: number; y: number };
type Phase = 'intro' | 'explore' | 'question' | 'won' | 'lost';

export interface AdventureState {
  position: Position;
  region: number;
  phase: Phase;
  completed: number;
  lives: number;
  score: number;
  collected: string[];
  wrong: boolean;
  encounters: Encounter[];
  notesRead: number;
}

export type AdventureAction =
  | { type: 'start'; encounters: Encounter[] }
  | { type: 'move'; direction: Direction }
  | { type: 'followClue' }
  | { type: 'answer'; correct: boolean };

const startPosition = { x: 1, y: 5 };

export const initialAdventure = (): AdventureState => ({
  position: startPosition,
  region: 0,
  phase: 'intro',
  completed: 0,
  lives: 3,
  score: 0,
  collected: [],
  wrong: false,
  encounters: [],
  notesRead: 0,
});

const offsets: Record<Direction, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const tileKey = (x: number, y: number) => `${x},${y}`;

const completeTask = (state: AdventureState): AdventureState => ({
  ...state, phase: 'explore', completed: state.completed + 1, score: state.score + 100, wrong: false,
});

export function adventureReducer(state: AdventureState, action: AdventureAction): AdventureState {
  if (action.type === 'start') return { ...initialAdventure(), phase: 'explore', encounters: action.encounters };
  const marsh = REGIONS[state.region] === 'marsh';
  if (action.type === 'followClue') {
    return marsh && state.phase === 'question' ? { ...state, phase: 'explore' } : state;
  }
  if (action.type === 'answer') {
    if (state.phase !== 'question' || marsh) return state;
    if (action.correct) return completeTask(state);
    const lives = state.lives - 1;
    return { ...state, lives, phase: lives === 0 ? 'lost' : 'question', wrong: true };
  }
  if (state.phase !== 'explore') return state;
  const offset = offsets[action.direction];
  const position = { x: state.position.x + offset.x, y: state.position.y + offset.y };
  const tile = MAPS[state.region][position.y]?.[position.x];
  if (!tile || tile === '#' || tile === '~') return state;
  if (tile === 'G' && state.completed === state.region && (!marsh || state.notesRead <= state.region)) {
    return { ...state, phase: 'question', wrong: false, notesRead: state.region + 1 };
  }
  if ((tile === 'A' || tile === 'B') && state.completed === state.region) {
    if (state.notesRead <= state.region) return state;
    return marshRouteOptions(state.encounters[state.region])[tile] === 0
      ? completeTask({ ...state, position })
      : { ...state, wrong: true };
  }
  if (tile === 'E') {
    if (state.completed === state.region) return state;
    return state.completed === REGIONS.length ? { ...state, position, phase: 'won' }
      : { ...state, region: state.region + 1, position: startPosition, collected: [] };
  }
  const key = tileKey(position.x, position.y);
  if (tile === '*' && !state.collected.includes(key)) {
    return { ...state, position, score: state.score + 10, collected: [...state.collected, key] };
  }

  return { ...state, position };
}

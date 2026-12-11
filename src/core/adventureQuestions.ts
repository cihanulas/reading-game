import { shuffle } from './shuffle';

export const REGIONS = ['forest', 'marsh', 'ruins'] as const;
export type Region = (typeof REGIONS)[number];
export const PASSAGES = ['0', '1', '2', '3'] as const;
const OPTIONS = [0, 1, 2] as const;

export interface Encounter {
  passage: (typeof PASSAGES)[number];
  question: 0 | 1;
  options: (typeof OPTIONS)[number][];
}

export const MARSH_ROUTES = ['A', 'B'] as const;
export type MarshRoute = (typeof MARSH_ROUTES)[number];

export function marshRouteOptions(card: Encounter): Record<MarshRoute, 0 | 1> {
  // The lantern maker's two signs must match the lantern colors named in the story.
  const amberFirst = card.passage === '0' ? card.question === 0 : card.options.indexOf(0) < card.options.indexOf(1);
  return amberFirst ? { A: 0, B: 1 } : { A: 1, B: 0 };
}

type Deck = { remaining: Encounter[]; previous?: Encounter['passage'] };
type Decks = Partial<Record<Region, Deck>>;

function refill(previous: Deck['previous'], random: () => number): Encounter[] {
  const first = shuffle(PASSAGES, random).map((passage): Encounter => ({
    passage, question: random() < 0.5 ? 0 : 1, options: shuffle(OPTIONS, random),
  }));
  keepFirstDifferent(first, previous);
  const second = shuffle(first, random).map((card): Encounter => ({
    passage: card.passage, question: card.question === 0 ? 1 : 0, options: shuffle(OPTIONS, random),
  }));
  keepFirstDifferent(second, first.at(-1)?.passage);
  return first.concat(second);
}

function keepFirstDifferent(cards: Encounter[], previous: Deck['previous']) {
  if (cards[0].passage === previous) [cards[0], cards[1]] = [cards[1], cards[0]];
}

export function drawAdventureRound(decks: Decks, random: () => number = Math.random) {
  const nextDecks: Decks = {};
  const encounters = REGIONS.map((region) => {
    const deck = decks[region];
    const [card, ...remaining] = deck?.remaining.length ? deck.remaining : refill(deck?.previous, random);
    nextDecks[region] = { remaining, previous: card.passage };
    return card;
  });
  return { encounters, nextDecks };
}

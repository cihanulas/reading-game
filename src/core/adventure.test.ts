import { describe, expect, it } from 'vitest';
import { adventureReducer, initialAdventure, type AdventureState, type Direction } from './adventure';
import { drawAdventureRound, REGIONS, PASSAGES } from './adventureQuestions';
import de from '../locales/de/adventureStories.json';
import tr from '../locales/tr/adventureStories.json';

function move(state: AdventureState, directions: Direction[]): AdventureState {
  return directions.reduce((current, direction) => adventureReducer(current, { type: 'move', direction }), state);
}

describe('Kristal Vadisi adventure', () => {
  const start = (question: 0 | 1 = 0) => {
    const encounters = drawAdventureRound({}).encounters;
    encounters[1] = { passage: '0', question, options: [2, 1, 0] };
    return adventureReducer(initialAdventure(), { type: 'start', encounters });
  };

  it('locks region exits until the reading task is solved and keeps score across maps', () => {
    let game = move(start(), ['up', 'up', 'up', 'up', 'right', 'right', 'up', 'right', 'right']);
    expect(game).toMatchObject({ region: 0, position: { x: 4, y: 0 }, score: 10 });
    game = move(game, ['left', 'down', 'left', 'left', 'down', 'down', 'right', 'right']);
    expect(game).toMatchObject({ phase: 'question', completed: 0, score: 10 });
    expect(move(game, ['down'])).toEqual(game);
    game = adventureReducer(game, { type: 'answer', correct: true });
    game = move(game, ['right', 'right', 'up', 'right', 'up', 'up']);
    expect(game).toMatchObject({ region: 1, phase: 'explore', completed: 1, score: 110 });
    // The marsh blocks a direct crossing; the wooden walkways connect the dry paths.
    game = move(game, ['up', 'up', 'right', 'right', 'right']);
    expect(game).toMatchObject({ region: 1, phase: 'question', score: 120, notesRead: 2 });
    game = adventureReducer(game, { type: 'followClue' });
    game = move(game, ['up', 'up', 'up']);
    expect(game).toMatchObject({ region: 2, phase: 'explore', completed: 2, score: 220 });
    game = move(game, ['right', 'right', 'right', 'down', 'left', 'right', 'up', 'up', 'up', 'up']);
    expect(game).toMatchObject({ region: 2, phase: 'question', score: 230 });
    game = adventureReducer(game, { type: 'answer', correct: true });
    game = move(game, ['up', 'up', 'up']);
    expect(game).toMatchObject({ phase: 'won', completed: 3, score: 330 });
    expect(move(game, ['left'])).toEqual(game);
  });

  it('requires reading the note before crossing and permits a free retry at the wrong lantern', () => {
    let game = move(start(1), ['right', 'right', 'up', 'up']);
    game = adventureReducer(game, { type: 'answer', correct: true });
    game = move(game, ['up', 'right', 'up', 'right', 'up', 'up']);
    game = move(game, ['up', 'up', 'right', 'right', 'up']);
    expect(game).toMatchObject({ region: 1, position: { x: 3, y: 3 }, notesRead: 1, completed: 1 });
    game = move(game, ['right']);
    expect(adventureReducer(game, { type: 'answer', correct: true })).toEqual(game);
    game = adventureReducer(game, { type: 'followClue' });
    game = move(game, ['up']);
    expect(game).toMatchObject({ position: { x: 3, y: 3 }, wrong: true, completed: 1, lives: 3, score: 110 });
    game = move(game, ['right', 'right', 'right', 'up']);
    expect(game).toMatchObject({ position: { x: 6, y: 2 }, wrong: false, completed: 2, lives: 3, score: 210, notesRead: 2 });
    game = move(game, ['down', 'up', 'up', 'left', 'left', 'left', 'up']);
    expect(game).toMatchObject({ region: 2, completed: 2, score: 210, notesRead: 2 });
  });

  it('shows a hint after mistakes, ends at zero lives and resets the whole round', () => {
    let game = move(start(), ['right', 'right', 'up', 'up']);
    game = adventureReducer(game, { type: 'answer', correct: false });
    expect(game).toMatchObject({ phase: 'question', lives: 2, wrong: true, completed: 0, score: 0 });
    game = adventureReducer(game, { type: 'answer', correct: false });
    game = adventureReducer(game, { type: 'answer', correct: false });
    expect(game).toMatchObject({ phase: 'lost', lives: 0 });
    expect(adventureReducer(game, { type: 'answer', correct: true })).toEqual(game);
    const encounters = drawAdventureRound({}).encounters;
    expect(adventureReducer(game, { type: 'start', encounters })).toEqual({ ...initialAdventure(), phase: 'explore', encounters });
  });
});

describe('adventure question rotation', () => {
  it('deals every question once per cycle without consecutive repeats of the same passage', () => {
    let decks = {};
    const rounds = Array.from({ length: 16 }, () => {
      const { encounters, nextDecks } = drawAdventureRound(decks);
      decks = nextDecks;
      return encounters;
    });
    for (const index of REGIONS.keys()) {
      const cards = rounds.map((round) => round[index]);
      for (const cycle of [cards.slice(0, 8), cards.slice(8)]) {
        expect(new Set(cycle.map(({ passage, question }) => `${passage}/${question}`)).size).toBe(8);
        expect(new Set(cycle.slice(0, 4).map(({ passage }) => passage)).size).toBe(4);
      }
      cards.forEach((card, i) => {
        expect(card.passage).not.toBe(cards[i - 1]?.passage);
        expect([...card.options].sort()).toEqual([0, 1, 2]);
      });
    }
  });

  it.each([tr, de])('has playable localized passages, hints and distinct options for every card', (bank) => {
    const prompts = new Set<string>();
    for (const region of REGIONS) {
      for (const id of PASSAGES) {
        const passage = bank[region][id];
        expect(passage.title.trim()).not.toBe('');
        expect(passage.text.trim()).not.toBe('');
        expect(passage.questions).toHaveLength(2);
        for (const question of passage.questions) {
          expect(question.prompt.trim()).not.toBe('');
          expect(question.hint.trim()).not.toBe('');
          expect(new Set(question.options).size).toBe(3);
          expect(question.options.every((option) => option.trim())).toBe(true);
          prompts.add(question.prompt);
        }
      }
    }
    expect(prompts.size).toBe(24);
  });
});

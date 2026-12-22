import { beforeEach, describe, expect, it } from 'vitest';
import QuizService from '@/quizService';
import { QUIZ } from '@/assets/quizcards';
import type { QuizCard } from '@/models';

describe('QuizService.drawRandomQuizCard', () => {
  beforeEach(() => {
    QuizService.lastQuizCard = -1;
  });

  it('gibt eine Karte aus dem QUIZ-Katalog zurück', () => {
    expect(QUIZ).toContain(QuizService.drawRandomQuizCard());
  });

  it('merkt sich die zuletzt gezogene Karte', () => {
    const card = QuizService.drawRandomQuizCard();
    expect(QuizService.lastQuizCard).toBe(QUIZ.indexOf(card));
  });

  it('zieht nie zweimal hintereinander dieselbe Karte', () => {
    expect(QUIZ.length).toBeGreaterThan(1); // test only makes sense when there is more than 1 card
    let previous = QuizService.drawRandomQuizCard();
    for (let i = 0; i < 200; i++) {
      const card = QuizService.drawRandomQuizCard();
      expect(card.id, `Durchlauf ${i}`).not.toBe(previous.id);
      previous = card;
    }
  });
});

describe('Quiz-Daten (QUIZ)', () => {
  it('enthält mindestens eine Karte', () => {
    expect(QUIZ.length).toBeGreaterThan(0);
  });

  it('verwendet eindeutige IDs', () => {
    const ids = QUIZ.map((card) => card.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(QUIZ.map((card) => [card.id, card] as const))(
    'Karte #%s enthält valide zweisprachige Fragen und Prompts',
    (_id, card: QuizCard) => {
      expect(card.id.trim()).toBeTruthy();
      expect(card.question.de.trim()).toBeTruthy();
      expect(card.question.fr.trim()).toBeTruthy();
      expect(card.prompts.length).toBeGreaterThan(0);

      for (const prompt of card.prompts) {
        expect(prompt.de.trim()).toBeTruthy();
        expect(prompt.fr.trim()).toBeTruthy();
        expect(prompt.estimateFactor).toBeGreaterThan(0);
      }
    }
  );
});
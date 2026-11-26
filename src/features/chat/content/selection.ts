import type { AgeTierId } from './ageTiers';
import { PRESET_ANSWERS } from './presetAnswers';
import { getQuestionsByAgeTier } from './theologyQuestions';

export function findPreset(question: string, age: AgeTierId) {
  const key = question.trim();
  return age === 'general' && Object.hasOwn(PRESET_ANSWERS, key)
    ? PRESET_ANSWERS[key]
    : undefined;
}

export interface QuestionSelection {
  questions: string[];
  deck: string[];
  slot: number;
}

function shuffledQuestions(age: AgeTierId, random: () => number) {
  const questions = getQuestionsByAgeTier(age).map(({ question }) => question);
  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }
  return questions;
}

export function createQuestionSelection(
  age: AgeTierId,
  random = Math.random,
): QuestionSelection {
  const deck = shuffledQuestions(age, random);
  const visibleCount = 5;
  return {
    questions: deck.slice(0, visibleCount),
    deck: deck.slice(visibleCount),
    slot: 0,
  };
}

export function rotateQuestion(
  current: QuestionSelection,
  age: AgeTierId,
  random = Math.random,
): QuestionSelection {
  const [next, ...deck] = (
    current.deck.length ? current.deck : shuffledQuestions(age, random)
  ).filter((question) => !current.questions.includes(question));
  if (!next) return current;
  return {
    questions: current.questions.map((question, index) =>
      index === current.slot ? next : question,
    ),
    deck,
    slot: (current.slot + 1) % current.questions.length,
  };
}

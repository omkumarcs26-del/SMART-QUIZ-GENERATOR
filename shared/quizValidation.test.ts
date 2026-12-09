import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scoreQuizAttempt,
  validateGeneratedQuestions,
  validateQuizGenerationInput,
} from './quizValidation';
import {
  calculateFlashcardMastery,
  calculateSpeedQuestionPoints,
  createInitialSurvivalState,
  getTodayDateKey,
  stepSurvivalState,
} from './gameRules';
import type { QuizQuestion } from './types';

test('TEST 1: Rejects empty and whitespace-only notes and missing topic', () => {
  const emptyNotes = validateQuizGenerationInput({
    topic: 'Java Arrays',
    sourceText: '',
    questionCount: 5,
    difficulty: 'Easy',
  });
  assert.equal(emptyNotes.valid, false);
  assert.match(emptyNotes.error ?? '', /empty/i);

  const whitespaceNotes = validateQuizGenerationInput({
    topic: 'Java Arrays',
    sourceText: '   \n\t   ',
    questionCount: 5,
    difficulty: 'Easy',
  });
  assert.equal(whitespaceNotes.valid, false);

  const missingTopic = validateQuizGenerationInput({
    topic: '   ',
    sourceText: 'An array in Java stores multiple values of the same data type in contiguous memory locations.',
    questionCount: 5,
    difficulty: 'Medium',
  });
  assert.equal(missingTopic.valid, false);

  const invalidCount = validateQuizGenerationInput({
    topic: 'Java Arrays',
    sourceText: 'An array in Java stores multiple values of the same data type in contiguous memory locations.',
    questionCount: 7,
    difficulty: 'Medium',
  });
  assert.equal(invalidCount.valid, false);
});

test('Accepts valid course notes, topic, count, and difficulty', () => {
  const valid = validateQuizGenerationInput({
    topic: '  Java Arrays  ',
    sourceText:
      'In Java, an array is a fixed-size data structure that stores elements of the same declared type using zero-based indexing.',
    questionCount: 5,
    difficulty: 'Medium',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitizedTopic, 'Java Arrays');
});

test('TEST 3: Validates generated questions structure, uniqueness, grounding, and rejects invalid drafts', () => {
  const notes =
    'Photosynthesis occurs in chloroplasts where chlorophyll absorbs sunlight to convert carbon dioxide and water into glucose and oxygen.';

  const result = validateGeneratedQuestions(
    [
      {
        stem: 'Where does photosynthesis occur in plant cells?',
        options: ['Chloroplasts', 'Mitochondria', 'Ribosomes', 'Lysosomes'],
        correct_index: 0,
        explanation: 'Chloroplasts contain chlorophyll and carry out photosynthesis.',
      },
      // Duplicate stem should be rejected
      {
        stem: 'Where does photosynthesis occur in plant cells?',
        options: ['Chloroplasts', 'Nucleus', 'Golgi', 'Vacuole'],
        correct_index: 0,
        explanation: 'Duplicate stem test.',
      },
      // Duplicate options should be rejected
      {
        stem: 'What pigment absorbs sunlight during photosynthesis?',
        options: ['Chlorophyll', 'Chlorophyll', 'Keratin', 'Hemoglobin'],
        correct_index: 0,
        explanation: 'Chlorophyll absorbs sunlight energy.',
      },
      // Ungrounded hallucinated fact should be rejected
      {
        stem: 'Who invented the steam locomotive in 1804?',
        options: ['Richard Trevithick', 'James Watt', 'George Stephenson', 'Nikola Tesla'],
        correct_index: 0,
        explanation: 'Richard Trevithick built the first working railway steam locomotive.',
      },
    ],
    notes
  );

  assert.equal(result.validQuestions.length, 1);
  assert.equal(result.rejectedReasons.length, 3);
  assert.equal(result.validQuestions[0].options.length, 4);
  assert.ok(result.validQuestions[0].source_excerpt.length > 10);
});

test('TEST 4 & 5: Server-side scoring and review generation calculates exact score and explanations', () => {
  const source =
    'A stack follows LIFO ordering. Push inserts at the top and pop removes from the top.';
  const questions: QuizQuestion[] = [
    {
      id: 'q1',
      quiz_id: 'quiz1',
      order: 1,
      stem: 'Which ordering principle does a stack follow?',
      options: ['LIFO', 'FIFO', 'Random', 'Priority'],
      correct_index: 0,
      explanation: 'Stack stands for Last In, First Out (LIFO).',
      source_excerpt: 'A stack follows LIFO ordering.',
    },
    {
      id: 'q2',
      quiz_id: 'quiz1',
      order: 2,
      stem: 'Which operation removes the top element of a stack?',
      options: ['Enqueue', 'Pop', 'Peek', 'Append'],
      correct_index: 1,
      explanation: 'Pop removes and returns the top item.',
      source_excerpt: 'pop removes from the top.',
    },
    {
      id: 'q3',
      quiz_id: 'quiz1',
      order: 3,
      stem: 'Where does Push insert an element?',
      options: ['Bottom', 'Middle', 'Top', 'Random index'],
      correct_index: 2,
      explanation: 'Push always inserts onto the top of the stack.',
    },
  ];

  const scored = scoreQuizAttempt(
    questions,
    [
      { question_id: 'q1', selected_index: 0 }, // correct
      { question_id: 'q2', selected_index: 0 }, // incorrect
      { question_id: 'q3', selected_index: null }, // unanswered
    ],
    source
  );

  assert.equal(scored.totalQuestions, 3);
  assert.equal(scored.correctCount, 1);
  assert.equal(scored.incorrectCount, 1);
  assert.equal(scored.unansweredCount, 1);
  assert.equal(scored.percentage, 33);
  assert.equal(scored.reviewItems[0].status, 'correct');
  assert.equal(scored.reviewItems[1].status, 'incorrect');
  assert.equal(scored.reviewItems[2].status, 'unanswered');
  assert.ok(scored.reviewItems[1].explanation.includes('Pop'));
});

test('Quiz Arena game rules: Speed Challenge, Survival Quiz, Daily Key, and Flashcards', () => {
  const p1 = calculateSpeedQuestionPoints(true, 0);
  assert.equal(p1.pointsEarned, 100);
  const p2 = calculateSpeedQuestionPoints(true, p1.nextStreak);
  assert.equal(p2.pointsEarned, 120);
  const pMiss = calculateSpeedQuestionPoints(false, p2.nextStreak);
  assert.equal(pMiss.pointsEarned, 0);
  assert.equal(pMiss.nextStreak, 0);

  let survival = createInitialSurvivalState(3);
  survival = stepSurvivalState(survival, true, 5);
  assert.equal(survival.livesRemaining, 3);
  survival = stepSurvivalState(survival, false, 5);
  survival = stepSurvivalState(survival, false, 5);
  survival = stepSurvivalState(survival, false, 5);
  assert.equal(survival.status, 'lost');
  assert.equal(survival.livesRemaining, 0);

  assert.equal(getTodayDateKey(new Date('2026-12-08T10:00:00Z')), '2026-12-08');
  assert.equal(calculateFlashcardMastery(4, 5), 80);
});

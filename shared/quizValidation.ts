import type {
  AttemptAnswerInput,
  Difficulty,
  GeneratedQuestionDraft,
  QuestionCount,
  QuestionReviewItem,
  QuizQuestion,
} from './types';

export const ALLOWED_DIFFICULTIES: readonly Difficulty[] = ['Easy', 'Medium', 'Hard'];
export const ALLOWED_QUESTION_COUNTS: readonly QuestionCount[] = [5, 10, 15];
export const MIN_NOTES_LENGTH = 40;
export const MIN_NOTES_WORDS = 8;
export const MAX_NOTES_LENGTH = 25000;
export const MAX_TOPIC_LENGTH = 120;

export interface InputValidationResult {
  valid: boolean;
  error?: string;
  sanitizedTopic?: string;
  sanitizedNotes?: string;
}

export function validateQuizGenerationInput(input: {
  topic?: unknown;
  sourceText?: unknown;
  questionCount?: unknown;
  difficulty?: unknown;
}): InputValidationResult {
  if (typeof input.topic !== 'string' || input.topic.trim().length === 0) {
    return {
      valid: false,
      error: 'Please enter a study topic before generating a quiz.',
    };
  }

  const sanitizedTopic = input.topic.trim().replace(/\s+/g, ' ');
  if (sanitizedTopic.length < 2) {
    return {
      valid: false,
      error: 'Topic must be at least 2 characters long.',
    };
  }
  if (sanitizedTopic.length > MAX_TOPIC_LENGTH) {
    return {
      valid: false,
      error: `Topic must be ${MAX_TOPIC_LENGTH} characters or fewer.`,
    };
  }

  if (typeof input.sourceText !== 'string' || input.sourceText.trim().length === 0) {
    return {
      valid: false,
      error: 'Study notes cannot be empty or whitespace only. Paste your notes to generate questions.',
    };
  }

  const sanitizedNotes = input.sourceText.trim();
  if (sanitizedNotes.length > MAX_NOTES_LENGTH) {
    return {
      valid: false,
      error: `Study notes are too large (${sanitizedNotes.length.toLocaleString()} characters). Maximum supported length is ${MAX_NOTES_LENGTH.toLocaleString()} characters.`,
    };
  }

  const words = sanitizedNotes.split(/\s+/).filter((w) => /[a-zA-Z0-9]/.test(w));
  if (sanitizedNotes.length < MIN_NOTES_LENGTH || words.length < MIN_NOTES_WORDS) {
    return {
      valid: false,
      error: `Study notes are too brief to build accurate questions. Please provide at least ${MIN_NOTES_WORDS} words (${MIN_NOTES_LENGTH}+ characters) of study material.`,
    };
  }

  const countNum = Number(input.questionCount);
  if (!ALLOWED_QUESTION_COUNTS.includes(countNum as QuestionCount)) {
    return {
      valid: false,
      error: 'Invalid question count. Choose 5, 10, or 15 questions.',
    };
  }

  if (
    typeof input.difficulty !== 'string' ||
    !ALLOWED_DIFFICULTIES.includes(input.difficulty as Difficulty)
  ) {
    return {
      valid: false,
      error: 'Invalid difficulty level. Choose Easy, Medium, or Hard.',
    };
  }

  return {
    valid: true,
    sanitizedTopic,
    sanitizedNotes,
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'they', 'them', 'have',
  'were', 'been', 'will', 'would', 'could', 'should', 'what', 'when', 'where',
  'which', 'while', 'about', 'into', 'over', 'after', 'before', 'between',
  'through', 'during', 'above', 'below', 'under', 'each', 'more', 'most',
  'other', 'some', 'such', 'only', 'same', 'than', 'then', 'there', 'these',
  'those', 'very', 'just', 'also', 'used', 'using', 'make', 'made', 'does',
  'true', 'false', 'following', 'correct', 'statement', 'best', 'describes',
]);

export function tokenizeMeaningfulWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
}

export function normalizeStemKey(stem: string): string {
  return stem
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractRelevantExcerpt(
  sourceText: string,
  stem: string,
  explanation: string,
  providedExcerpt?: string
): string {
  const cleanProvided = typeof providedExcerpt === 'string' ? providedExcerpt.trim() : '';
  if (cleanProvided.length >= 15 && sourceText.toLowerCase().includes(cleanProvided.toLowerCase().slice(0, 20))) {
    return cleanProvided;
  }

  const sentences = sourceText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 15);

  if (sentences.length === 0) {
    return sourceText.slice(0, 180).trim();
  }

  const queryTokens = new Set([
    ...tokenizeMeaningfulWords(stem),
    ...tokenizeMeaningfulWords(explanation),
  ]);

  let bestSentence = sentences[0];
  let bestScore = -1;

  for (const sentence of sentences) {
    const tokens = tokenizeMeaningfulWords(sentence);
    let score = 0;
    for (const token of tokens) {
      if (queryTokens.has(token)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestSentence = sentence;
    }
  }

  return bestSentence.length > 240 ? `${bestSentence.slice(0, 237)}...` : bestSentence;
}

export interface QuestionValidationResult {
  validQuestions: Array<{
    stem: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
    source_excerpt: string;
  }>;
  rejectedReasons: string[];
}

export function validateGeneratedQuestions(
  drafts: unknown,
  sourceText: string
): QuestionValidationResult {
  if (!Array.isArray(drafts)) {
    return {
      validQuestions: [],
      rejectedReasons: ['Response questions field is not an array.'],
    };
  }

  const sourceTokens = new Set(tokenizeMeaningfulWords(sourceText));
  const seenStems = new Set<string>();
  const validQuestions: QuestionValidationResult['validQuestions'] = [];
  const rejectedReasons: string[] = [];

  for (let i = 0; i < drafts.length; i++) {
    const item = drafts[i] as Partial<GeneratedQuestionDraft> | null | undefined;
    if (!item || typeof item !== 'object') {
      rejectedReasons.push(`Question ${i + 1}: invalid object structure.`);
      continue;
    }

    const stem = typeof item.stem === 'string' ? item.stem.trim().replace(/\s+/g, ' ') : '';
    if (stem.length < 8) {
      rejectedReasons.push(`Question ${i + 1}: question stem is missing or too short.`);
      continue;
    }

    const stemKey = normalizeStemKey(stem);
    if (seenStems.has(stemKey)) {
      rejectedReasons.push(`Question ${i + 1}: duplicate question detected.`);
      continue;
    }

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      rejectedReasons.push(`Question ${i + 1}: must have exactly 4 answer options.`);
      continue;
    }

    const cleanOptions = item.options.map((opt) =>
      typeof opt === 'string' ? opt.trim().replace(/\s+/g, ' ') : ''
    );
    if (cleanOptions.some((opt) => opt.length === 0)) {
      rejectedReasons.push(`Question ${i + 1}: contains an empty option.`);
      continue;
    }

    const uniqueOptions = new Set(cleanOptions.map((o) => o.toLowerCase()));
    if (uniqueOptions.size !== 4) {
      rejectedReasons.push(`Question ${i + 1}: options must all be distinct.`);
      continue;
    }

    if (
      typeof item.correct_index !== 'number' ||
      !Number.isInteger(item.correct_index) ||
      item.correct_index < 0 ||
      item.correct_index > 3
    ) {
      rejectedReasons.push(`Question ${i + 1}: correct_index must be an integer between 0 and 3.`);
      continue;
    }

    const explanation =
      typeof item.explanation === 'string'
        ? item.explanation.trim().replace(/\s+/g, ' ')
        : '';
    if (explanation.length < 10) {
      rejectedReasons.push(`Question ${i + 1}: missing meaningful explanation.`);
      continue;
    }

    // Check basic grounding overlap with sourceText
    if (sourceTokens.size >= 3) {
      const combinedTokens = tokenizeMeaningfulWords(
        `${stem} ${cleanOptions[item.correct_index]} ${explanation}`
      );
      const hasOverlap = combinedTokens.some((tok) => sourceTokens.has(tok));
      if (!hasOverlap) {
        rejectedReasons.push(
          `Question ${i + 1}: lacks clear grounding in the supplied study notes.`
        );
        continue;
      }
    }

    seenStems.add(stemKey);
    const source_excerpt = extractRelevantExcerpt(
      sourceText,
      stem,
      explanation,
      item.source_excerpt
    );

    validQuestions.push({
      stem,
      options: cleanOptions as [string, string, string, string],
      correct_index: item.correct_index,
      explanation,
      source_excerpt,
    });
  }

  return { validQuestions, rejectedReasons };
}

export function buildPerformanceSummary(percentage: number, unansweredCount: number): string {
  if (percentage >= 90) {
    return 'Excellent command of the material. Your recall and conceptual accuracy are exam-ready.';
  }
  if (percentage >= 75) {
    return 'Strong grasp of core ideas. Review the few missed explanations to reach mastery.';
  }
  if (percentage >= 50) {
    return unansweredCount > 0
      ? 'Solid foundation, though unanswered items lowered your score. Review the explanations and retry.'
      : 'Moderate understanding. Revisit the highlighted note excerpts for missed concepts.';
  }
  return 'Early stage familiarity. Walk through the step-by-step explanations and try Flashcard Challenge next.';
}

export interface ScoredAttemptResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  score: number;
  percentage: number;
  performanceSummary: string;
  reviewItems: QuestionReviewItem[];
  normalizedAnswers: Array<{
    question_id: string;
    selected_index: number | null;
    is_correct: boolean;
  }>;
}

export function scoreQuizAttempt(
  questions: QuizQuestion[],
  submittedAnswers: AttemptAnswerInput[],
  sourceText: string
): ScoredAttemptResult {
  const answerMap = new Map<string, number | null>();
  for (const ans of submittedAnswers) {
    if (ans && typeof ans.question_id === 'string') {
      const sel =
        typeof ans.selected_index === 'number' &&
        Number.isInteger(ans.selected_index) &&
        ans.selected_index >= 0 &&
        ans.selected_index <= 3
          ? ans.selected_index
          : null;
      answerMap.set(ans.question_id, sel);
    }
  }

  const orderedQuestions = [...questions].sort((a, b) => a.order - b.order);
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const reviewItems: QuestionReviewItem[] = [];
  const normalizedAnswers: ScoredAttemptResult['normalizedAnswers'] = [];

  for (const q of orderedQuestions) {
    const selectedIndex = answerMap.has(q.id) ? answerMap.get(q.id)! : null;
    let status: 'correct' | 'incorrect' | 'unanswered';
    let isCorrect = false;

    if (selectedIndex === null) {
      status = 'unanswered';
      unansweredCount += 1;
    } else if (selectedIndex === q.correct_index) {
      status = 'correct';
      isCorrect = true;
      correctCount += 1;
    } else {
      status = 'incorrect';
      incorrectCount += 1;
    }

    normalizedAnswers.push({
      question_id: q.id,
      selected_index: selectedIndex,
      is_correct: isCorrect,
    });

    reviewItems.push({
      question_id: q.id,
      order: q.order,
      stem: q.stem,
      options: q.options,
      selected_index: selectedIndex,
      correct_index: q.correct_index,
      is_correct: isCorrect,
      status,
      explanation: q.explanation,
      source_excerpt:
        q.source_excerpt || extractRelevantExcerpt(sourceText, q.stem, q.explanation),
    });
  }

  const totalQuestions = orderedQuestions.length;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    score: correctCount,
    percentage,
    performanceSummary: buildPerformanceSummary(percentage, unansweredCount),
    reviewItems,
    normalizedAnswers,
  };
}

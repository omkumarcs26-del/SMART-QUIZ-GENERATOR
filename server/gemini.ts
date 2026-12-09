import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Difficulty, GeneratedQuestionDraft, QuestionCount } from '../shared/types';
import { validateGeneratedQuestions } from '../shared/quizValidation';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function formatGeminiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('high demand') || raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return 'The Gemini AI service is temporarily experiencing high demand. Please retry in a few seconds.';
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return 'Gemini API key is invalid or unauthorized. Please check your GEMINI_API_KEY configuration.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'Gemini API rate limit reached. Please wait a moment and try again.';
  }
  return 'Gemini AI could not process the request right now. Please try again.';
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithFallback(
  ai: GoogleGenAI,
  buildParams: (model: string, thinkingLevel: ThinkingLevel) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const attempts: Array<{ model: string; level: ThinkingLevel; delayMs: number }> = [
    { model: PRIMARY_MODEL, level: ThinkingLevel.LOW, delayMs: 0 },
    { model: PRIMARY_MODEL, level: ThinkingLevel.LOW, delayMs: 900 },
    { model: FALLBACK_MODEL, level: ThinkingLevel.MINIMAL, delayMs: 600 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) await sleep(attempt.delayMs);
    try {
      const response = await Promise.race([
        ai.models.generateContent(buildParams(attempt.model, attempt.level)),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new AiServiceError('Gemini API request timed out.', 504, 'AI_TIMEOUT')), 18000)
        ),
      ]);
      return response;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('high demand') ||
        msg.includes('timed out') ||
        msg.includes('504');
      if (!isTransient) {
        throw err;
      }
    }
  }
  throw lastErr;
}

export class AiServiceError extends Error {
  statusCode: number;
  code: string;
  constructor(message: string, statusCode = 503, code = 'AI_UNAVAILABLE') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AiServiceError(
      'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Secrets.',
      503,
      'AI_KEY_MISSING'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface RawGeminiQuizPayload {
  insufficient_content?: boolean;
  insufficient_reason?: string;
  topic?: string;
  questions?: GeneratedQuestionDraft[];
}

interface RawGeminiAuditPayload {
  approved_indices?: number[];
  rejected_reasons?: string[];
}

async function generateDraftBatch(
  ai: GoogleGenAI,
  params: {
    topic: string;
    sourceText: string;
    questionCount: number;
    difficulty: Difficulty;
    existingStems?: string[];
  }
): Promise<RawGeminiQuizPayload> {
  const avoidList =
    params.existingStems && params.existingStems.length > 0
      ? `\nDo NOT repeat or paraphrase any of these already-generated questions:\n- ${params.existingStems.join('\n- ')}`
      : '';

  const difficultyGuidance =
    params.difficulty === 'Easy'
      ? 'Direct recall and clear conceptual definitions directly stated in the notes.'
      : params.difficulty === 'Medium'
        ? 'Conceptual understanding, relationships, and applied comprehension grounded in the notes.'
        : 'Deep analytical comparisons, multi-step implications, and edge-case distinctions strictly supported by the notes.';

  const prompt = `Topic: ${params.topic}
Target Difficulty: ${params.difficulty} (${difficultyGuidance})
Requested Question Count: ${params.questionCount}${avoidList}

Student Study Notes:
"""
${params.sourceText}
"""

Instructions:
1. Generate multiple-choice questions based STRICTLY on the facts in the Student Study Notes above.
2. Do NOT invent facts, external definitions, or unsupported claims.
3. If the notes do NOT contain enough distinct facts to generate at least ${Math.min(params.questionCount, 3)} accurate, non-repetitive questions, set "insufficient_content": true and explain why in "insufficient_reason".
4. Do NOT pad with irrelevant or trivial questions just to hit the requested count.
5. Each question MUST have:
   - "stem": clear, unambiguous question text
   - "options": array of EXACTLY 4 distinct, plausible answer strings
   - "correct_index": integer 0, 1, 2, or 3 indicating the single unambiguously correct option
   - "explanation": simple, student-friendly explanation of why the correct answer is right and why common mistakes are wrong
   - "source_excerpt": exact short sentence or phrase copied from the notes that supports the answer.`;

  const response = await generateWithFallback(ai, (model, thinkingLevel) => ({
    model,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel },
      systemInstruction:
        'You are an accurate academic quiz architect. You never hallucinate facts outside the supplied study notes and always return strict structured JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          insufficient_content: { type: Type.BOOLEAN },
          insufficient_reason: { type: Type.STRING },
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stem: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correct_index: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                source_excerpt: { type: Type.STRING },
              },
              required: ['stem', 'options', 'correct_index', 'explanation', 'source_excerpt'],
            },
          },
        },
        required: ['insufficient_content', 'topic', 'questions'],
      },
    },
  }));

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new AiServiceError('Gemini returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
  }

  try {
    return JSON.parse(text) as RawGeminiQuizPayload;
  } catch {
    throw new AiServiceError(
      'Gemini returned malformed JSON. Please try generating again.',
      502,
      'AI_MALFORMED_JSON'
    );
  }
}

async function auditQuestionsWithGemini(
  ai: GoogleGenAI,
  sourceText: string,
  questions: Array<{
    stem: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
  }>
): Promise<number[]> {
  if (questions.length === 0) return [];

  const numbered = questions.map((q, idx) => ({
    index: idx,
    stem: q.stem,
    options: q.options,
    correct_option: q.options[q.correct_index],
    explanation: q.explanation,
  }));

  try {
    const response = await generateWithFallback(ai, (model, thinkingLevel) => ({
      model,
      contents: `Verify each candidate question against the Study Notes below. Approve ONLY questions that are:
1. Directly supported by facts in the Study Notes (no outside invented facts).
2. Unambiguous (exactly one clearly correct option among the four).
3. Not repetitive with another candidate question.

Study Notes:
"""
${sourceText}
"""

Candidate Questions:
${JSON.stringify(numbered, null, 2)}`,
      config: {
        thinkingConfig: { thinkingLevel },
        systemInstruction:
          'You are a strict fact-checking validator. Return only the indices of well-grounded, unambiguous questions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            approved_indices: {
              type: Type.ARRAY,
              items: { type: Type.INTEGER },
            },
            rejected_reasons: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['approved_indices'],
        },
      },
    }));

    const parsed = JSON.parse((response.text ?? '{}').trim()) as RawGeminiAuditPayload;
    if (Array.isArray(parsed.approved_indices)) {
      return parsed.approved_indices.filter(
        (idx) => Number.isInteger(idx) && idx >= 0 && idx < questions.length
      );
    }
  } catch {
    // If secondary audit fails transiently, fall back to programmatic validation result
  }

  return questions.map((_, idx) => idx);
}

export async function generateValidatedQuizFromNotes(params: {
  topic: string;
  sourceText: string;
  questionCount: QuestionCount;
  difficulty: Difficulty;
}): Promise<{
  topic: string;
  questions: Array<{
    stem: string;
    options: [string, string, string, string];
    correct_index: number;
    explanation: string;
    source_excerpt: string;
  }>;
  noteNotice?: string;
}> {
  const ai = getGeminiClient();

  let draft: RawGeminiQuizPayload;
  try {
    draft = await generateDraftBatch(ai, params);
  } catch (err) {
    if (err instanceof AiServiceError) throw err;
    throw new AiServiceError(formatGeminiErrorMessage(err), 503, 'AI_REQUEST_FAILED');
  }

  if (draft.insufficient_content) {
    throw new AiServiceError(
      draft.insufficient_reason?.trim() ||
        'Your study notes do not contain enough distinct facts to generate accurate questions without inventing information. Please paste more detailed notes.',
      422,
      'INSUFFICIENT_NOTES'
    );
  }

  // Step 1: Programmatic validation
  const firstPass = validateGeneratedQuestions(draft.questions, params.sourceText);

  // Step 2: AI grounding & ambiguity verification
  const approvedIndices = await auditQuestionsWithGemini(
    ai,
    params.sourceText,
    firstPass.validQuestions
  );
  let verifiedQuestions = approvedIndices.map((idx) => firstPass.validQuestions[idx]);

  // Step 3: If fewer valid questions than requested, try 1 targeted regeneration
  if (verifiedQuestions.length < params.questionCount) {
    const missing = params.questionCount - verifiedQuestions.length;
    try {
      const retryDraft = await generateDraftBatch(ai, {
        topic: params.topic,
        sourceText: params.sourceText,
        questionCount: missing,
        difficulty: params.difficulty,
        existingStems: verifiedQuestions.map((q) => q.stem),
      });
      if (!retryDraft.insufficient_content && Array.isArray(retryDraft.questions)) {
        const retryCombined = validateGeneratedQuestions(
          [...verifiedQuestions, ...retryDraft.questions],
          params.sourceText
        );
        verifiedQuestions = retryCombined.validQuestions.slice(0, params.questionCount);
      }
    } catch {
      // Proceed with already-verified questions if regeneration fails
    }
  } else {
    verifiedQuestions = verifiedQuestions.slice(0, params.questionCount);
  }

  if (verifiedQuestions.length === 0) {
    throw new AiServiceError(
      'No valid, note-grounded questions could be produced from the supplied notes. Try adding clearer factual statements or definitions.',
      422,
      'INSUFFICIENT_NOTES'
    );
  }

  const noteNotice =
    verifiedQuestions.length < params.questionCount
      ? `Generated ${verifiedQuestions.length} verified questions strictly grounded in your notes (avoiding unsupported padding for the remaining ${params.questionCount - verifiedQuestions.length}).`
      : undefined;

  return {
    topic: params.topic,
    questions: verifiedQuestions,
    noteNotice,
  };
}

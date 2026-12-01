import { HangmanQuestion, QuestionCategory } from '../data/questions';

interface TriviaApiV2Item {
  id?: string;
  category?: string;
  question?: { text?: string };
  correctAnswer?: string;
  difficulty?: string;
}

interface OpenTdbResponse {
  response_code: number;
  results?: Array<{
    category?: string;
    question?: string;
    correct_answer?: string;
    difficulty?: string;
  }>;
}

let cachedOpenTdbToken: string | null = null;

function mapExternalCategory(rawCategory: string): QuestionCategory {
  const lower = rawCategory.toLowerCase();
  if (
    lower.includes('computer') ||
    lower.includes('programming') ||
    lower.includes('technology')
  ) {
    return 'Computer Science';
  }
  if (
    lower.includes('science') ||
    lower.includes('nature') ||
    lower.includes('space') ||
    lower.includes('physics') ||
    lower.includes('chemistry') ||
    lower.includes('biology') ||
    lower.includes('math')
  ) {
    return 'Science & Space';
  }
  return 'World & Trivia';
}

function formatReadableCategory(rawCategory: string): string {
  return rawCategory
    .replace(/_/g, ' ')
    .replace(/^Entertainment:\s*/i, '')
    .replace(/^Science:\s*/i, '')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

function sanitizeSingleWordAnswer(raw: string): string | null {
  const trimmed = raw.trim();
  // Require a clean single alphabetic word between 3 and 14 letters
  if (!/^[A-Za-z]{3,14}$/.test(trimmed)) {
    return null;
  }
  return trimmed.toUpperCase();
}

function isValidHangmanQuestion(prompt: string, answer: string): boolean {
  const cleanedPrompt = prompt.trim();
  if (cleanedPrompt.length < 12 || cleanedPrompt.length > 220) {
    return false;
  }
  // Reject if the exact answer already appears inside the question text
  const answerRegex = new RegExp(`\\b${answer}\\b`, 'i');
  if (answerRegex.test(cleanedPrompt)) {
    return false;
  }
  return true;
}

function buildOnlineHint(rawCategory: string, answer: string): string {
  const topicLabel = formatReadableCategory(rawCategory) || 'General Trivia';
  return `${topicLabel} · Starts with "${answer[0]}" and ends with "${answer[answer.length - 1]}" (${answer.length} letters).`;
}

function safeDecodeUrlComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function getOpenTdbToken(signal?: AbortSignal): Promise<string | null> {
  if (cachedOpenTdbToken) return cachedOpenTdbToken;
  try {
    const res = await fetch('https://opentdb.com/api_token.php?command=request', {
      signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { response_code?: number; token?: string };
    if (data.response_code === 0 && typeof data.token === 'string') {
      cachedOpenTdbToken = data.token;
      return cachedOpenTdbToken;
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchFromTheTriviaApi(
  topic: 'All' | QuestionCategory,
  signal?: AbortSignal
): Promise<HangmanQuestion[]> {
  const params = new URLSearchParams({ limit: '50' });
  if (topic === 'Science & Space') {
    params.set('categories', 'science');
  } else if (topic === 'World & Trivia') {
    params.set('categories', 'geography,history,general_knowledge,arts_and_literature');
  }

  const response = await fetch(
    `https://the-trivia-api.com/v2/questions?${params.toString()}`,
    { signal }
  );
  if (!response.ok) {
    throw new Error(`The Trivia API returned ${response.status}`);
  }

  const items = (await response.json()) as TriviaApiV2Item[];
  if (!Array.isArray(items)) return [];

  const parsed: HangmanQuestion[] = [];
  for (const item of items) {
    const prompt = item.question?.text?.trim() ?? '';
    const answer = item.correctAnswer
      ? sanitizeSingleWordAnswer(item.correctAnswer)
      : null;
    if (!answer || !isValidHangmanQuestion(prompt, answer)) continue;

    const rawCat = item.category ?? 'General Knowledge';
    parsed.push({
      id: `online-tta-${item.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`,
      category:
        topic === 'Science & Space' || topic === 'World & Trivia'
          ? topic
          : mapExternalCategory(rawCat),
      question: prompt,
      answer,
      hint: buildOnlineHint(rawCat, answer),
      source: 'online',
    });
  }
  return parsed;
}

async function fetchFromOpenTdb(
  topic: 'All' | QuestionCategory,
  signal?: AbortSignal
): Promise<HangmanQuestion[]> {
  const token = await getOpenTdbToken(signal);
  const params = new URLSearchParams({
    amount: '50',
    type: 'multiple',
    encode: 'url3986',
  });

  if (topic === 'Computer Science' || topic === 'C & C++ Basics') {
    params.set('category', '18'); // Science: Computers
  } else if (topic === 'Science & Space') {
    params.set('category', '17'); // Science & Nature
  }

  if (token) {
    params.set('token', token);
  }

  const response = await fetch(`https://opentdb.com/api.php?${params.toString()}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`OpenTDB returned ${response.status}`);
  }

  const data = (await response.json()) as OpenTdbResponse;
  // Token exhausted (code 4): clear cached token so next fetch gets a fresh one
  if (data.response_code === 4) {
    cachedOpenTdbToken = null;
    return [];
  }
  if (data.response_code !== 0 || !Array.isArray(data.results)) {
    return [];
  }

  const parsed: HangmanQuestion[] = [];
  for (const item of data.results) {
    const prompt = item.question ? safeDecodeUrlComponent(item.question).trim() : '';
    const rawAnswer = item.correct_answer
      ? safeDecodeUrlComponent(item.correct_answer)
      : '';
    const rawCat = item.category
      ? safeDecodeUrlComponent(item.category)
      : 'General Knowledge';

    const answer = sanitizeSingleWordAnswer(rawAnswer);
    if (!answer || !isValidHangmanQuestion(prompt, answer)) continue;

    parsed.push({
      id: `online-otdb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      category:
        topic === 'Computer Science' ? 'Computer Science' : mapExternalCategory(rawCat),
      question: prompt,
      answer,
      hint: buildOnlineHint(rawCat, answer),
      source: 'online',
    });
  }

  return parsed;
}

export interface FetchOnlineResult {
  questions: HangmanQuestion[];
  error: string | null;
}

export async function fetchOnlineQuestions(
  topic: 'All' | QuestionCategory,
  existingQuestions: HangmanQuestion[],
  signal?: AbortSignal
): Promise<FetchOnlineResult> {
  const existingKeys = new Set(
    existingQuestions.map(
      (q) => `${q.answer.toUpperCase()}::${q.question.trim().toLowerCase()}`
    )
  );

  // Query both public trivia APIs in parallel for broad, unlimited coverage
  const tasks: Array<Promise<HangmanQuestion[]>> = [
    fetchFromOpenTdb(topic, signal),
  ];

  // The Trivia API covers general, science, history, geography, and arts
  if (topic !== 'Computer Science' && topic !== 'C & C++ Basics') {
    tasks.push(fetchFromTheTriviaApi(topic, signal));
  } else {
    // Also fetch general science/tech backup if Computer Science pool is narrow
    tasks.push(fetchFromTheTriviaApi('All', signal));
  }

  const settled = await Promise.allSettled(tasks);
  const combined: HangmanQuestion[] = [];
  let succeededCount = 0;

  for (const result of settled) {
    if (result.status === 'fulfilled') {
      succeededCount++;
      for (const item of result.value) {
        const key = `${item.answer.toUpperCase()}::${item.question.trim().toLowerCase()}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          combined.push(item);
        }
      }
    }
  }

  if (succeededCount === 0) {
    return {
      questions: [],
      error: 'Unable to reach online trivia servers. Playing with local questions.',
    };
  }

  // Shuffle newly fetched questions for variety
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return {
    questions: combined,
    error: null,
  };
}

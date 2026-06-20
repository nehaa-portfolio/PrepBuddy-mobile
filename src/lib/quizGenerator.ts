// Mock quiz generator. Builds plausible MCQs from extracted text.
// Architecture note: swap `generateQuiz` for a real AI call (e.g., POST to an
// edge function returning the same Question[] shape) without touching the UI.
import type { Difficulty, Question, QuizConfig } from "./types";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function cleanSentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && s.length <= 240 && /[a-zA-Z]/.test(s));
}

function keywords(text: string): string[] {
  const stop = new Set([
    "the","and","for","with","that","this","from","have","has","are","was","were","but","not","you","your",
    "their","they","them","its","into","than","then","when","what","which","while","also","such","some",
    "any","all","one","two","three","four","five","more","most","many","much","other","over","under",
    "about","because","been","being","each","every","other","these","those","there","here","will","would",
    "could","should","may","can","upon","onto","very","just","like","only","into","off","out","up","down",
  ]);
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []) {
    if (stop.has(raw)) continue;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
}

function capitalizedTerms(text: string): string[] {
  const found = text.match(/\b[A-Z][a-zA-Z'-]{2,}(?:\s+[A-Z][a-zA-Z'-]{2,}){0,2}\b/g) ?? [];
  const filtered = found.filter((t) => !["The", "This", "These", "That", "And", "But", "When", "While", "However", "Therefore"].includes(t.split(" ")[0]));
  return [...new Set(filtered)];
}

function pick<T>(arr: T[], n: number, exclude: Set<T> = new Set()): T[] {
  const pool = arr.filter((x) => !exclude.has(x));
  const out: T[] = [];
  while (out.length < n && pool.length) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeFillInBlank(sentence: string, answer: string, distractors: string[], difficulty: Difficulty): Question | null {
  const regex = new RegExp(`\\b${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  if (!regex.test(sentence)) return null;
  const blanked = sentence.replace(regex, "______");
  const opts = shuffle([answer, ...distractors.slice(0, 3)]);
  const prefix = difficulty === "hard" ? "Choose the precise term:" : difficulty === "medium" ? "Fill in the blank:" : "Complete the sentence:";
  return {
    id: uid(),
    prompt: `${prefix} "${blanked}"`,
    options: opts,
    correctIndex: opts.indexOf(answer),
    explanation: `The original passage states: "${sentence}" — the missing word is "${answer}".`,
  };
}

function makeTrueFalseStyle(sentence: string, terms: string[]): Question | null {
  if (terms.length < 4) return null;
  const correct = terms[0];
  const distractors = pick(terms.slice(1), 3);
  const opts = shuffle([correct, ...distractors]);
  return {
    id: uid(),
    prompt: `Which key term best matches this idea from the text? "${sentence}"`,
    options: opts,
    correctIndex: opts.indexOf(correct),
    explanation: `"${correct}" appears most prominently in this part of the material.`,
  };
}

function makeMainIdea(text: string, kws: string[]): Question | null {
  if (kws.length < 4) return null;
  const correct = kws[0];
  const distractors = pick(kws.slice(3, 30), 3);
  if (distractors.length < 3) return null;
  const opts = shuffle([correct, ...distractors]);
  return {
    id: uid(),
    prompt: "Which topic is most central to the uploaded document?",
    options: opts,
    correctIndex: opts.indexOf(correct),
    explanation: `"${correct}" appears most frequently in the document, suggesting it is a central topic.`,
  };
}

export async function generateQuiz(text: string, config: QuizConfig): Promise<Question[]> {
  // Simulate async AI work
  await new Promise((r) => setTimeout(r, 600));

  const sentences = cleanSentences(text);
  const kws = keywords(text);
  const terms = capitalizedTerms(text);
  const pool = [...new Set([...terms, ...kws.slice(0, 60)])];

  const questions: Question[] = [];
  const usedSentences = new Set<string>();

  // 1) Main idea (always include if possible)
  const main = makeMainIdea(text, kws);
  if (main) questions.push(main);

  // 2) Fill-in-the-blank questions from sentences containing top keywords
  for (const sentence of shuffle(sentences)) {
    if (questions.length >= config.count) break;
    if (usedSentences.has(sentence)) continue;
    const words = sentence.match(/\b[a-zA-Z][a-zA-Z'-]{3,}\b/g) ?? [];
    const lower = words.map((w) => w.toLowerCase());
    const target = kws.find((k) => lower.includes(k)) ?? terms.find((t) => sentence.includes(t));
    if (!target) continue;
    const distractors = pick(pool.filter((p) => p.toLowerCase() !== target.toLowerCase()), 3);
    if (distractors.length < 3) continue;
    const q = makeFillInBlank(sentence, target, distractors, config.difficulty);
    if (q) {
      questions.push(q);
      usedSentences.add(sentence);
    }
  }

  // 3) Top-up with "best matching term" style questions
  for (const sentence of shuffle(sentences)) {
    if (questions.length >= config.count) break;
    if (usedSentences.has(sentence)) continue;
    const relevant = terms.filter((t) => sentence.includes(t));
    const rest = pick(pool.filter((p) => !relevant.includes(p)), 4);
    const candidates = [...relevant, ...rest];
    const q = makeTrueFalseStyle(sentence, candidates);
    if (q) {
      questions.push(q);
      usedSentences.add(sentence);
    }
  }

  // 4) If still short (very little text), pad with generic comprehension questions
  let padIdx = 0;
  const fallbackTopics = pool.length ? pool : ["the topic", "the subject", "the idea", "the concept"];
  while (questions.length < config.count) {
    const correct = fallbackTopics[padIdx % fallbackTopics.length];
    const distractors = pick(fallbackTopics.filter((t) => t !== correct), 3, new Set());
    while (distractors.length < 3) distractors.push(`Option ${distractors.length + 1}`);
    const opts = shuffle([correct, ...distractors]);
    questions.push({
      id: uid(),
      prompt: `Based on the document, which of these is mentioned?`,
      options: opts,
      correctIndex: opts.indexOf(correct),
      explanation: `"${correct}" appears in the uploaded content.`,
    });
    padIdx++;
  }

  return questions.slice(0, config.count);
}

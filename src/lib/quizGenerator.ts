// AI-powered quiz generator. Calls the `generate-quiz` edge function which uses Lovable AI
// to produce questions strictly grounded in the uploaded document text.
import { supabase } from "@/integrations/supabase/client";
import type { Question, QuizConfig, QuestionKind } from "./types";

export async function generateQuiz(text: string, config: QuizConfig): Promise<Question[]> {
  const clean = (text ?? "").trim();
  if (clean.length < 40) {
    throw new Error(
      "We couldn't read enough text from your document. Please upload a clearer PDF or image.",
    );
  }

  const { data, error } = await supabase.functions.invoke("generate-quiz", {
    body: {
      text: clean,
      objectiveCount: config.objectiveCount,
      subjectiveCount: config.subjectiveCount,
      difficulty: config.difficulty,
      grade: config.grade,
    },
  });

  if (error) {
    throw new Error(error.message || "Could not reach the quiz generator.");
  }
  if (data?.error) {
    throw new Error(data.error);
  }
  const questions = (data?.questions ?? []) as Question[];
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("The AI didn't return any questions. Try a longer or clearer document.");
  }
  return questions;
}

export type { QuestionKind };

// ---------- (Legacy helpers retained for type compatibility) ----------
/* eslint-disable @typescript-eslint/no-unused-vars */
const _legacy = () => {
  const unused = [
    "primary",
    "middle",
    "secondary",
  ];
  return unused;
};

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

const STOPWORDS = new Set([
  "the","and","for","with","that","this","from","have","has","are","was","were","but","not","you","your",
  "their","they","them","its","into","than","then","when","what","which","while","also","such","some",
  "any","all","one","two","three","four","five","more","most","many","much","other","over","under",
  "about","because","been","being","each","every","these","those","there","here","will","would",
  "could","should","may","can","upon","onto","very","just","like","only","off","out","up","down",
]);

function keywords(text: string): string[] {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[a-z][a-z'-]{3,}/g) ?? []) {
    if (STOPWORDS.has(raw)) continue;
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
}

function capitalizedTerms(text: string): string[] {
  const found = text.match(/\b[A-Z][a-zA-Z'-]{2,}(?:\s+[A-Z][a-zA-Z'-]{2,}){0,2}\b/g) ?? [];
  const filtered = found.filter((t) => !["The","This","These","That","And","But","When","While","However","Therefore"].includes(t.split(" ")[0]));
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

// ---------- Grade-aware articulation helpers ----------

export interface GradeProfile {
  band: "primary" | "middle" | "secondary";
  minWords: number;
  targetWords: number;
  starters: string[];
  connectives: string[];
  closer: string;
  styleNote: string;
}

export function gradeProfile(grade: number): GradeProfile {
  if (grade <= 5) {
    return {
      band: "primary",
      minWords: 15,
      targetWords: 30,
      starters: ["This means that", "In simple words,", "We can say that"],
      connectives: ["Also,", "Because of this,", "For example,"],
      closer: "So, it is important for us to remember this idea.",
      styleNote: "Use short, simple sentences and easy words.",
    };
  }
  if (grade <= 8) {
    return {
      band: "middle",
      minWords: 35,
      targetWords: 60,
      starters: ["The given passage explains that", "From the text we understand that", "In essence,"],
      connectives: ["Furthermore,", "As a result,", "For instance,"],
      closer: "Hence, this idea forms an important part of the topic.",
      styleNote: "Write in clear paragraphs with examples and reasons.",
    };
  }
  return {
    band: "secondary",
    minWords: 60,
    targetWords: 100,
    starters: ["The text articulates that", "A careful reading reveals that", "It can be inferred that"],
    connectives: ["Moreover,", "Consequently,", "To illustrate,"],
    closer: "Therefore, this concept holds significant relevance within the broader subject.",
    styleNote: "Use formal language, link ideas with connectives, and support points with details.",
  };
}

function buildSampleAnswer(prompt: string, sentence: string, keyTerm: string, supporting: string[], grade: number): { sample: string; keyPoints: string[] } {
  const p = gradeProfile(grade);
  const points = [keyTerm, ...supporting].filter(Boolean).slice(0, 4);
  const [s1, s2, s3] = p.starters;
  const [c1, c2, c3] = p.connectives;

  let body = "";
  if (p.band === "primary") {
    body = `${s1} ${keyTerm} is an important idea in this passage. ${c1} the text says: "${sentence}". ${c3} we can see that ${points.slice(1).join(", ") || keyTerm} also help us understand it. ${p.closer}`;
  } else if (p.band === "middle") {
    body = `${s1} ${keyTerm} plays a central role here. ${c1} the passage states: "${sentence}". ${c2} ideas like ${points.slice(1).join(", ") || "related concepts"} support this point. ${c3} thinking about how these connect helps us answer the question fully. ${p.closer}`;
  } else {
    body = `${s1} ${keyTerm} is a key concept addressed in the passage. ${c1} the text observes: "${sentence}". ${c2} related notions such as ${points.slice(1).join(", ") || "the surrounding ideas"} reinforce the argument. ${c3} a well-structured response should define the term, cite the relevant evidence, and explain its significance. ${p.closer}`;
  }
  return { sample: body, keyPoints: points };
}

// ---------- Objective generators ----------

function makeFillInBlank(sentence: string, answer: string, distractors: string[], difficulty: Difficulty): Question | null {
  const regex = new RegExp(`\\b${answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  if (!regex.test(sentence)) return null;
  const blanked = sentence.replace(regex, "______");
  const opts = shuffle([answer, ...distractors.slice(0, 3)]);
  const prefix = difficulty === "hard" ? "Choose the precise term:" : difficulty === "medium" ? "Fill in the blank:" : "Complete the sentence:";
  return {
    id: uid(),
    kind: "objective",
    prompt: `${prefix} "${blanked}"`,
    options: opts,
    correctIndex: opts.indexOf(answer),
    explanation: `The original passage states: "${sentence}" — the missing word is "${answer}".`,
  };
}

function makeTermMatch(sentence: string, terms: string[]): Question | null {
  if (terms.length < 4) return null;
  const correct = terms[0];
  const distractors = pick(terms.slice(1), 3);
  const opts = shuffle([correct, ...distractors]);
  return {
    id: uid(),
    kind: "objective",
    prompt: `Which key term best matches this idea from the text? "${sentence}"`,
    options: opts,
    correctIndex: opts.indexOf(correct),
    explanation: `"${correct}" appears most prominently in this part of the material.`,
  };
}

function makeMainIdea(kws: string[]): Question | null {
  if (kws.length < 4) return null;
  const correct = kws[0];
  const distractors = pick(kws.slice(3, 30), 3);
  if (distractors.length < 3) return null;
  const opts = shuffle([correct, ...distractors]);
  return {
    id: uid(),
    kind: "objective",
    prompt: "Which topic is most central to the uploaded document?",
    options: opts,
    correctIndex: opts.indexOf(correct),
    explanation: `"${correct}" appears most frequently in the document, suggesting it is a central topic.`,
  };
}

// ---------- Subjective generators ----------

function makeSubjective(sentence: string, keyTerm: string, supporting: string[], grade: number, difficulty: Difficulty): Question {
  const p = gradeProfile(grade);
  const prompts =
    p.band === "primary"
      ? [
          `In your own words, what does the passage tell us about "${keyTerm}"?`,
          `Why do you think "${keyTerm}" is important in this passage?`,
          `Describe "${keyTerm}" using ideas from the text.`,
        ]
      : p.band === "middle"
      ? [
          `Explain the role of "${keyTerm}" as described in the passage. Use evidence from the text.`,
          `Discuss why "${keyTerm}" matters in this material and give one example.`,
          `Summarise what the passage says about "${keyTerm}" and explain your reasoning.`,
        ]
      : [
          `Critically analyse the significance of "${keyTerm}" in the given passage. Support your answer with textual evidence.`,
          `Evaluate the importance of "${keyTerm}" within the broader context of the material.`,
          `"${keyTerm}" plays a central role in the passage." — Discuss this statement with reasons.`,
        ];

  const prompt =
    difficulty === "hard"
      ? prompts[2]
      : difficulty === "medium"
      ? prompts[1]
      : prompts[0];

  const { sample, keyPoints } = buildSampleAnswer(prompt, sentence, keyTerm, supporting, grade);
  return {
    id: uid(),
    kind: "subjective",
    prompt,
    sampleAnswer: sample,
    keyPoints,
    minWords: p.minWords,
    explanation: `Suggested articulation for a Class ${grade} student. ${p.styleNote}`,
  };
}

// ---------- Main entry ----------

export async function generateQuiz(text: string, config: QuizConfig): Promise<Question[]> {
  await new Promise((r) => setTimeout(r, 600));

  const sentences = cleanSentences(text);
  const kws = keywords(text);
  const terms = capitalizedTerms(text);
  const pool = [...new Set([...terms, ...kws.slice(0, 60)])];

  // Decide split between objective and subjective
  const objCount: number = Math.max(0, config.objectiveCount);
  const subCount: number = Math.max(0, config.subjectiveCount);
  const total: number = objCount + subCount;
  const isMixed = objCount > 0 && subCount > 0;

  const questions: Question[] = [];
  const usedSentences = new Set<string>();

  // ----- Objective -----
  if (objCount > 0) {
    const main = makeMainIdea(kws);
    if (main) questions.push(main);

    for (const sentence of shuffle(sentences)) {
      if (questions.filter((q) => q.kind === "objective").length >= objCount) break;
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

    for (const sentence of shuffle(sentences)) {
      if (questions.filter((q) => q.kind === "objective").length >= objCount) break;
      if (usedSentences.has(sentence)) continue;
      const relevant = terms.filter((t) => sentence.includes(t));
      const rest = pick(pool.filter((p) => !relevant.includes(p)), 4);
      const candidates = [...relevant, ...rest];
      const q = makeTermMatch(sentence, candidates);
      if (q) {
        questions.push(q);
        usedSentences.add(sentence);
      }
    }

    // pad objective if still short
    let padIdx = 0;
    const fallback = pool.length ? pool : ["the topic", "the subject", "the idea", "the concept"];
    while (questions.filter((q) => q.kind === "objective").length < objCount) {
      const correct = fallback[padIdx % fallback.length];
      const distractors = pick(fallback.filter((t) => t !== correct), 3);
      while (distractors.length < 3) distractors.push(`Option ${distractors.length + 1}`);
      const opts = shuffle([correct, ...distractors]);
      questions.push({
        id: uid(),
        kind: "objective",
        prompt: `Based on the document, which of these is mentioned?`,
        options: opts,
        correctIndex: opts.indexOf(correct),
        explanation: `"${correct}" appears in the uploaded content.`,
      });
      padIdx++;
    }
  }

  // ----- Subjective -----
  if (subCount > 0) {
    const subSentences = shuffle(sentences);
    for (const sentence of subSentences) {
      if (questions.filter((q) => q.kind === "subjective").length >= subCount) break;
      if (usedSentences.has(sentence)) continue;
      const lower = sentence.toLowerCase();
      const keyTerm =
        terms.find((t) => sentence.includes(t)) ??
        kws.find((k) => lower.includes(k)) ??
        kws[0];
      if (!keyTerm) continue;
      const supporting = pick(pool.filter((p) => p.toLowerCase() !== keyTerm.toLowerCase()), 3);
      questions.push(makeSubjective(sentence, keyTerm, supporting, config.grade, config.difficulty));
      usedSentences.add(sentence);
    }

    // fallback subjective if no good sentences
    let i = 0;
    const fallbackTerms = pool.length ? pool : ["the main topic"];
    while (questions.filter((q) => q.kind === "subjective").length < subCount) {
      const keyTerm = fallbackTerms[i % fallbackTerms.length];
      const supporting = pick(fallbackTerms.filter((t) => t !== keyTerm), 3);
      const sentence = sentences[i % Math.max(1, sentences.length)] ?? `The document discusses ${keyTerm}.`;
      questions.push(makeSubjective(sentence, keyTerm, supporting, config.grade, config.difficulty));
      i++;
    }
  }

  // Interleave so mixed mode alternates kinds
  if (isMixed) {
    const obj = questions.filter((q) => q.kind === "objective");
    const sub = questions.filter((q) => q.kind === "subjective");
    const merged: Question[] = [];
    const max = Math.max(obj.length, sub.length);
    for (let i = 0; i < max; i++) {
      if (obj[i]) merged.push(obj[i]);
      if (sub[i]) merged.push(sub[i]);
    }
    return merged.slice(0, total);
  }

  return questions.slice(0, total);
}

export type { QuestionKind };

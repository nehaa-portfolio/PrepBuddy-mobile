export type Difficulty = "easy" | "medium" | "hard";
export type QuestionMode = "objective" | "subjective" | "mixed";
export type QuestionKind = "objective" | "subjective";

export interface Question {
  id: string;
  kind: QuestionKind;
  prompt: string;
  // Objective only
  options?: string[];
  correctIndex?: number;
  // Subjective only
  sampleAnswer?: string;
  keyPoints?: string[];
  minWords?: number;
  explanation: string;
}

export interface QuizConfig {
  objectiveCount: number; // number of MCQs
  subjectiveCount: number; // number of written-answer questions
  difficulty: Difficulty;
  grade: number; // 1 - 12
}

export interface AnswerRecord {
  questionId: string;
  selectedIndex: number | null;
  writtenAnswer?: string;
  isCorrect: boolean;
}

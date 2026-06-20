export type Difficulty = "easy" | "medium" | "hard";

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizConfig {
  count: 20 | 30 | 50;
  difficulty: Difficulty;
}

export interface AnswerRecord {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
}

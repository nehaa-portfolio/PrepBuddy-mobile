// AI-powered quiz generator. Calls the `generate-quiz` edge function which uses Lovable AI
// to produce questions strictly grounded in the uploaded document text.
import { supabase } from "@/integrations/supabase/client";
import type { Question, QuizConfig, QuestionKind } from "./types";

export async function generateQuiz(
  source: { text: string; images: string[] },
  config: QuizConfig,
  template?: { text: string; images: string[] },
): Promise<Question[]> {
  const clean = (source.text ?? "").trim();
  const images = source.images ?? [];
  if (clean.length < 40 && images.length === 0) {
    throw new Error(
      "We couldn't read your document. Please upload a clearer PDF or image.",
    );
  }

  const tmplText = (template?.text ?? "").trim();
  const tmplImages = template?.images ?? [];
  const hasTemplate = tmplText.length > 0 || tmplImages.length > 0;

  const { data, error } = await supabase.functions.invoke("generate-quiz", {
    body: {
      text: clean,
      images,
      objectiveCount: config.objectiveCount,
      subjectiveCount: config.subjectiveCount,
      difficulty: config.difficulty,
      grade: config.grade,
      ...(hasTemplate
        ? { templateText: tmplText, templateImages: tmplImages }
        : {}),
    },
  });

  if (error) throw new Error(error.message || "Could not reach the quiz generator.");
  if (data?.error) throw new Error(data.error);

  const questions = (data?.questions ?? []) as Question[];
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("The AI didn't return any questions. Try a longer or clearer document.");
  }
  return questions;
}

export type { QuestionKind };
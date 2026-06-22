import jsPDF from "jspdf";
import type { AnswerRecord, Question } from "./types";

export function downloadResultPdf(opts: {
  questions: Question[];
  answers: AnswerRecord[];
  score: number;
  total: number;
  fileName?: string;
}) {
  const { questions, answers, score, total } = opts;
  const pct = Math.round((score / total) * 100);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = margin;

  const addLine = (text: string, size = 11, bold = false, color: [number, number, number] = [30, 30, 50]) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, pageW - margin * 2);
    for (const line of lines) {
      if (y > 780) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += size + 4;
    }
  };

  addLine("QuizWiz — Quiz Results", 20, true, [88, 28, 200]);
  y += 6;
  addLine(`Score: ${score} / ${total}  (${pct}%)`, 14, true);
  addLine(`Correct: ${score}    Incorrect: ${total - score}`, 11, false, [80, 80, 100]);
  y += 10;

  questions.forEach((q, i) => {
    const ans = answers[i];
    addLine(`Q${i + 1}. [${q.kind === "objective" ? "Objective" : "Subjective"}] ${q.prompt}`, 12, true);

    if (q.kind === "objective") {
      const selectedText = ans?.selectedIndex != null ? q.options![ans.selectedIndex] : "No answer";
      const correctText = q.options![q.correctIndex!];
      addLine(`Your answer: ${selectedText}`, 11, false, ans?.isCorrect ? [20, 130, 70] : [180, 40, 40]);
      if (!ans?.isCorrect) addLine(`Correct answer: ${correctText}`, 11, false, [20, 130, 70]);
    } else {
      addLine(`Your answer: ${ans?.writtenAnswer?.trim() || "(not written)"}`, 11, false, [60, 60, 80]);
      if (q.sampleAnswer) addLine(`Suggested articulation: ${q.sampleAnswer}`, 10, false, [20, 80, 150]);
      if (q.keyPoints?.length) addLine(`Key points: ${q.keyPoints.join(", ")}`, 10, false, [80, 80, 100]);
    }
    addLine(`Explanation: ${q.explanation}`, 10, false, [80, 80, 100]);
    y += 8;
  });

  doc.save(opts.fileName ?? "quizwiz-results.pdf");
}

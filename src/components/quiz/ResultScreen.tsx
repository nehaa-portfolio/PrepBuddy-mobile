import { motion } from "framer-motion";
import { Download, RotateCcw, ScrollText, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AnswerRecord, Question } from "@/lib/types";
import { downloadResultPdf } from "@/lib/pdfExport";

interface ResultScreenProps {
  questions: Question[];
  answers: AnswerRecord[];
  onRestart: () => void;
  onReview: () => void;
}

function performanceMessage(pct: number) {
  if (pct >= 90) return { emoji: "🏆", text: "Outstanding! You're a true champion!" };
  if (pct >= 75) return { emoji: "🌟", text: "Great work! You really know this!" };
  if (pct >= 60) return { emoji: "👍", text: "Nice job! A little more practice and you'll ace it." };
  if (pct >= 40) return { emoji: "💪", text: "Keep going! Review the material and try again." };
  return { emoji: "📚", text: "Don't give up! Every expert started as a beginner." };
}

export function ResultScreen({ questions, answers, onRestart, onReview }: ResultScreenProps) {
  const total = questions.length;
  const correct = answers.filter((a) => a.isCorrect).length;
  const incorrect = total - correct;
  const pct = Math.round((correct / total) * 100);
  const msg = performanceMessage(pct);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-3xl bg-card shadow-card p-6 sm:p-10 text-center space-y-6"
    >
      <motion.div
        initial={{ rotate: -10, scale: 0.5 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 12 }}
        className="mx-auto size-24 rounded-full bg-gradient-hero flex items-center justify-center shadow-glow"
      >
        <Trophy className="size-12 text-primary-foreground" />
      </motion.div>

      <div>
        <h2 className="text-3xl sm:text-4xl font-bold mb-2">Quiz Complete!</h2>
        <p className="text-lg text-muted-foreground">
          <span className="mr-2 text-2xl">{msg.emoji}</span>
          {msg.text}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto">
        <Stat label="Score" value={`${correct}/${total}`} tone="hero" />
        <Stat label="Percentage" value={`${pct}%`} tone="sun" />
        <Stat label="Correct" value={String(correct)} tone="mint" />
        <Stat label="Incorrect" value={String(incorrect)} tone="rose" />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Button variant="hero" size="lg" onClick={onRestart}>
          <RotateCcw className="size-4" /> Restart Quiz
        </Button>
        <Button variant="secondary" size="lg" onClick={onReview}>
          <ScrollText className="size-4" /> Review Answers
        </Button>
        <Button
          variant="mint"
          size="lg"
          onClick={() => downloadResultPdf({ questions, answers, score: correct, total })}
        >
          <Download className="size-4" /> Download PDF
        </Button>
      </div>
    </motion.div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: "hero" | "sun" | "mint" | "rose" }) {
  const bg =
    tone === "hero" ? "bg-gradient-hero text-primary-foreground"
    : tone === "sun" ? "bg-gradient-sun text-secondary-foreground"
    : tone === "mint" ? "bg-gradient-mint text-accent-foreground"
    : "bg-destructive/10 text-destructive border border-destructive/30";
  return (
    <div className={`rounded-2xl p-4 shadow-card ${bg}`}>
      <div className="text-2xl sm:text-3xl font-bold">{value}</div>
      <div className="text-xs font-semibold opacity-90 uppercase tracking-wide">{label}</div>
    </div>
  );
}

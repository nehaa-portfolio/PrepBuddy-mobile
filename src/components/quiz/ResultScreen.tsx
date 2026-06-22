import { useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Copy, Download, RotateCcw, ScrollText, Sparkles, Star, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import type { AnswerRecord, Question } from "@/lib/types";
import { downloadResultPdf } from "@/lib/pdfExport";
import { supabase } from "@/integrations/supabase/client";

interface ResultScreenProps {
  questions: Question[];
  answers: AnswerRecord[];
  source?: "standard" | "custom";
  grade?: number;
  onRestart: () => void;
  onReview: () => void;
}

function performanceMessage(pct: number) {
  if (pct >= 90) return { emoji: "🏆", text: "Outstanding! You're a true champion!", grade: "A+", stars: 5 };
  if (pct >= 75) return { emoji: "🌟", text: "Great work! You really know this!", grade: "A", stars: 4 };
  if (pct >= 60) return { emoji: "👍", text: "Nice job! A little more practice and you'll ace it.", grade: "B", stars: 3 };
  if (pct >= 40) return { emoji: "💪", text: "Keep going! Review the material and try again.", grade: "C", stars: 2 };
  return { emoji: "📚", text: "Every expert started as a beginner. You've got this!", grade: "Keep Trying", stars: 1 };
}

export function ResultScreen({ questions, answers, source = "standard", grade, onRestart, onReview }: ResultScreenProps) {
  const { toast } = useToast();
  const total = questions.length;
  const correct = answers.filter((a) => a.isCorrect).length;
  const incorrect = total - correct;
  const pct = Math.round((correct / total) * 100);
  const msg = performanceMessage(pct);
  const saved = useRef(false);

  useEffect(() => {
    if (saved.current || total === 0) return;
    saved.current = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("quiz_attempts").insert({
        user_id: user.id,
        score: correct,
        total,
        percentage: pct,
        source,
        grade: grade ?? null,
      });
    })();
  }, [correct, total, pct, source, grade]);

  const objective = useMemo(
    () => questions.filter((q) => q.kind === "objective").length,
    [questions],
  );
  const subjective = total - objective;
  const today = new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

  const buildShareMessage = () => {
    const lines = [
      `🎓 PrepBuddy Report Card`,
      ``,
      `Date: ${today}`,
      `Score: ${correct}/${total} (${pct}%)`,
      `Grade: ${msg.grade}  ${"⭐".repeat(msg.stars)}`,
      `Objective: ${objective}  |  Subjective: ${subjective}`,
      ``,
      `${msg.emoji} ${msg.text}`,
      ``,
      `Practiced with PrepBuddy — your friendly exam prep companion.`,
    ];
    return lines.join("\n");
  };

  const handleCopy = async () => {
    const message = buildShareMessage();
    try {
      await navigator.clipboard.writeText(message);
      toast({ title: "Report copied!", description: "Paste it anywhere — WhatsApp, Messages, Email." });
    } catch {
      toast({ title: "Copy failed", description: "Please select and copy manually.", variant: "destructive" });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-6"
    >
      {/* Report Card */}
      <div className="rounded-3xl bg-card shadow-card p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-hero" />
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          <motion.div
            initial={{ rotate: -10, scale: 0.5 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 12 }}
            className="size-24 shrink-0 rounded-full bg-gradient-hero flex items-center justify-center shadow-glow"
          >
            <Trophy className="size-12 text-primary-foreground" />
          </motion.div>
          <div className="flex-1 space-y-1">
            <div className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-1 justify-center sm:justify-start">
              <Sparkles className="size-3.5" /> PrepBuddy Report Card
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold">Quiz Complete!</h2>
            <p className="text-lg text-muted-foreground">
              <span className="mr-2 text-2xl">{msg.emoji}</span>
              {msg.text}
            </p>
            <div className="flex items-center gap-1 justify-center sm:justify-start pt-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`size-5 ${i < msg.stars ? "fill-secondary text-secondary" : "text-muted-foreground/30"}`}
                />
              ))}
              <span className="ml-2 text-sm font-bold text-muted-foreground">Grade: {msg.grade}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6">
          <Stat label="Score" value={`${correct}/${total}`} tone="hero" />
          <Stat label="Percentage" value={`${pct}%`} tone="sun" />
          <Stat label="Correct" value={String(correct)} tone="mint" />
          <Stat label="Incorrect" value={String(incorrect)} tone="rose" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-6">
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
          <Button variant="secondary" size="lg" onClick={handleCopy}>
            <Copy className="size-4" /> Copy Report
          </Button>
        </div>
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

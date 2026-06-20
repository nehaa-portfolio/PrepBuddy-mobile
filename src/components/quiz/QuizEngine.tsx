import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Trophy, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { AnswerRecord, Question } from "@/lib/types";

interface QuizEngineProps {
  questions: Question[];
  onFinish: (answers: AnswerRecord[]) => void;
  onQuit: () => void;
}

export function QuizEngine({ questions, onFinish, onQuit }: QuizEngineProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerRecord[]>(
    questions.map((q) => ({ questionId: q.id, selectedIndex: null, isCorrect: false })),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const current = questions[index];
  const currentAnswer = answers[index];
  const score = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers]);

  // Sync local UI state when navigating
  const goTo = (next: number) => {
    const safe = Math.max(0, Math.min(questions.length - 1, next));
    setIndex(safe);
    const prior = answers[safe];
    setSelected(prior.selectedIndex);
    setSubmitted(prior.selectedIndex !== null);
  };

  const submit = () => {
    if (selected === null) return;
    const isCorrect = selected === current.correctIndex;
    setAnswers((prev) =>
      prev.map((a, i) => (i === index ? { ...a, selectedIndex: selected, isCorrect } : a)),
    );
    setSubmitted(true);
  };

  const next = () => {
    if (index === questions.length - 1) {
      onFinish(answers);
      return;
    }
    goTo(index + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header with score & progress */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-gradient-sun px-4 py-2 shadow-card flex items-center gap-2">
            <Trophy className="size-5 text-secondary-foreground" />
            <span className="font-bold text-secondary-foreground">
              Score: {score} / {questions.length}
            </span>
          </div>
          <div className="text-sm font-semibold text-muted-foreground">
            Question {index + 1} of {questions.length}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onQuit}>
          Quit
        </Button>
      </div>

      <Progress value={((index + 1) / questions.length) * 100} className="h-3" />

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
          className="rounded-3xl bg-card shadow-card p-6 sm:p-8"
        >
          <h2 className="text-xl sm:text-2xl font-bold leading-snug mb-6">{current.prompt}</h2>

          <div className="grid gap-3">
            {current.options.map((opt, i) => {
              const isSelected = selected === i;
              const isCorrect = i === current.correctIndex;
              let stateClass =
                "border-border bg-background hover:border-primary/60 hover:bg-muted";
              if (submitted) {
                if (isCorrect) {
                  stateClass = "border-[hsl(var(--success))] bg-[hsl(var(--success)/0.12)] text-foreground";
                } else if (isSelected) {
                  stateClass = "border-destructive bg-destructive/10 text-foreground";
                } else {
                  stateClass = "border-border bg-background opacity-70";
                }
              } else if (isSelected) {
                stateClass = "border-primary bg-primary/10";
              }
              return (
                <button
                  key={i}
                  onClick={() => !submitted && setSelected(i)}
                  disabled={submitted}
                  className={cn(
                    "text-left rounded-2xl border-2 p-4 transition-smooth font-semibold flex items-center gap-3",
                    stateClass,
                  )}
                >
                  <span
                    className={cn(
                      "size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                      submitted && isCorrect
                        ? "bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]"
                        : submitted && isSelected
                        ? "bg-destructive text-destructive-foreground"
                        : isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1">{opt}</span>
                  {submitted && isCorrect && (
                    <CheckCircle2 className="size-5 text-[hsl(var(--success))]" />
                  )}
                  {submitted && isSelected && !isCorrect && (
                    <XCircle className="size-5 text-destructive" />
                  )}
                </button>
              );
            })}
          </div>

          {submitted && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "mt-5 rounded-2xl p-4 border-2",
                currentAnswer.isCorrect
                  ? "bg-[hsl(var(--success)/0.1)] border-[hsl(var(--success)/0.4)]"
                  : "bg-destructive/10 border-destructive/40",
              )}
            >
              <div className="font-bold mb-1">
                {currentAnswer.isCorrect ? "🎉 Correct!" : "Not quite — keep going!"}
              </div>
              <div className="text-sm text-muted-foreground">{current.explanation}</div>
            </motion.div>
          )}

          <div className="flex items-center justify-between gap-3 mt-6">
            <Button variant="outline" onClick={() => goTo(index - 1)} disabled={index === 0}>
              <ArrowLeft className="size-4" /> Previous
            </Button>
            {!submitted ? (
              <Button variant="hero" onClick={submit} disabled={selected === null}>
                Submit Answer
              </Button>
            ) : (
              <Button variant="hero" onClick={next}>
                {index === questions.length - 1 ? "See Results" : "Next"}
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

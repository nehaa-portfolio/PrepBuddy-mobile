import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Lightbulb, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AnswerRecord, Question } from "@/lib/types";

interface ReviewScreenProps {
  questions: Question[];
  answers: AnswerRecord[];
  onBack: () => void;
}

export function ReviewScreen({ questions, answers, onBack }: ReviewScreenProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-2xl sm:text-3xl font-bold">Review your answers</h2>
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="size-4" /> Back to results
        </Button>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => {
          const a = answers[i];
          const selected = a?.selectedIndex;
          const isObjective = q.kind === "objective";
          return (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
              className="rounded-2xl bg-card shadow-card p-5 sm:p-6"
            >
              <div className="flex items-start gap-3 mb-4">
                <span className={cn(
                  "size-9 rounded-full flex items-center justify-center font-bold shrink-0",
                  a?.isCorrect
                    ? "bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]"
                    : "bg-destructive text-destructive-foreground",
                )}>
                  {a?.isCorrect ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
                </span>
                <div className="flex-1">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-2">
                    Question {i + 1}
                    <span className={cn(
                      "px-2 py-0.5 rounded-full",
                      isObjective ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground",
                    )}>
                      {isObjective ? "Objective" : "Subjective"}
                    </span>
                  </div>
                  <div className="font-bold text-base sm:text-lg leading-snug">{q.prompt}</div>
                </div>
              </div>

              {isObjective ? (
                <div className="grid gap-2">
                  {q.options!.map((opt, idx) => {
                    const isCorrect = idx === q.correctIndex;
                    const isSelected = selected === idx;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "rounded-xl border-2 p-3 text-sm font-semibold flex items-center gap-2",
                          isCorrect
                            ? "border-[hsl(var(--success))] bg-[hsl(var(--success)/0.1)]"
                            : isSelected
                            ? "border-destructive bg-destructive/10"
                            : "border-border bg-background opacity-70",
                        )}
                      >
                        <span className="font-bold text-muted-foreground">{String.fromCharCode(65 + idx)}.</span>
                        <span className="flex-1">{opt}</span>
                        {isCorrect && <span className="text-xs font-bold text-[hsl(var(--success))]">Correct</span>}
                        {isSelected && !isCorrect && <span className="text-xs font-bold text-destructive">Your pick</span>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl border-2 border-border bg-background p-3">
                    <div className="text-xs font-bold uppercase text-muted-foreground mb-1">Your answer</div>
                    <div className="text-sm whitespace-pre-line">
                      {a?.writtenAnswer?.trim() ? a.writtenAnswer : <em className="text-muted-foreground">No answer written</em>}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-3">
                    <div className="text-xs font-bold uppercase text-primary mb-1 flex items-center gap-1">
                      <Lightbulb className="size-3.5" /> Suggested articulation
                    </div>
                    <div className="text-sm whitespace-pre-line">{q.sampleAnswer}</div>
                    {q.keyPoints && q.keyPoints.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {q.keyPoints.map((k) => (
                          <span key={k} className="text-xs font-semibold bg-secondary/40 text-secondary-foreground px-2 py-0.5 rounded-full">
                            {k}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                <span className="font-bold text-foreground">Explanation: </span>
                {q.explanation}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

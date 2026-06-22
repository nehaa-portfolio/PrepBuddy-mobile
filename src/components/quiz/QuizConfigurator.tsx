import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Difficulty, QuizConfig } from "@/lib/types";

interface QuizConfiguratorProps {
  config: QuizConfig;
  onChange: (c: QuizConfig) => void;
  onGenerate: () => void;
  disabled: boolean;
  generating: boolean;
}

const DIFFICULTIES: { value: Difficulty; label: string; emoji: string }[] = [
  { value: "easy", label: "Easy", emoji: "🌱" },
  { value: "medium", label: "Medium", emoji: "⚡" },
  { value: "hard", label: "Hard", emoji: "🔥" },
];
const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

function clamp(n: number) {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function QuizConfigurator({ config, onChange, onGenerate, disabled, generating }: QuizConfiguratorProps) {
  const total = config.objectiveCount + config.subjectiveCount;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-3xl bg-card shadow-card p-6 sm:p-8 space-y-8"
    >
      <div>
        <h3 className="text-xl sm:text-2xl font-bold mb-1">How many questions?</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Enter how many of each type you'd like to attempt
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="rounded-2xl border-2 border-border bg-background p-5 shadow-card transition-bouncy hover:border-primary/60 hover:-translate-y-0.5 block">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✅</span>
              <span className="font-bold">Objective (MCQ)</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Multiple-choice questions with options</p>
            <input
              type="number"
              min={0}
              max={100}
              value={config.objectiveCount}
              onChange={(e) =>
                onChange({ ...config, objectiveCount: clamp(parseInt(e.target.value, 10)) })
              }
              className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-2xl font-bold focus:outline-none focus:border-primary transition-smooth"
            />
          </label>

          <label className="rounded-2xl border-2 border-border bg-background p-5 shadow-card transition-bouncy hover:border-primary/60 hover:-translate-y-0.5 block">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">✍️</span>
              <span className="font-bold">Subjective (Write)</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Open-ended written answers</p>
            <input
              type="number"
              min={0}
              max={100}
              value={config.subjectiveCount}
              onChange={(e) =>
                onChange({ ...config, subjectiveCount: clamp(parseInt(e.target.value, 10)) })
              }
              className="w-full rounded-xl border-2 border-border bg-card px-4 py-3 text-2xl font-bold focus:outline-none focus:border-primary transition-smooth"
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Total: <span className="font-bold text-foreground">{total}</span> question{total === 1 ? "" : "s"}
        </p>
      </div>

      <div>
        <h3 className="text-xl sm:text-2xl font-bold mb-1">Which class are you in?</h3>
        <p className="text-sm text-muted-foreground mb-4">
          We'll tailor question wording and the suggested answer style to your standard
        </p>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
          {GRADES.map((g) => {
            const active = config.grade === g;
            return (
              <button
                key={g}
                onClick={() => onChange({ ...config, grade: g })}
                className={cn(
                  "rounded-xl py-3 font-bold text-sm sm:text-base transition-bouncy border-2 shadow-card hover:-translate-y-0.5",
                  active
                    ? "bg-gradient-sun text-secondary-foreground border-transparent shadow-pop"
                    : "bg-background border-border hover:border-primary/60",
                )}
                aria-label={`Class ${g}`}
              >
                {g}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground mt-2">Selected: Class {config.grade}</p>
      </div>

      <div>
        <h3 className="text-xl sm:text-2xl font-bold mb-1">Choose difficulty</h3>
        <p className="text-sm text-muted-foreground mb-4">How challenging should it be?</p>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {DIFFICULTIES.map((d) => {
            const active = config.difficulty === d.value;
            return (
              <button
                key={d.value}
                onClick={() => onChange({ ...config, difficulty: d.value })}
                className={cn(
                  "rounded-2xl p-4 sm:p-6 text-center transition-bouncy border-2 shadow-card hover:-translate-y-0.5",
                  active
                    ? d.value === "easy"
                      ? "bg-gradient-mint text-accent-foreground border-transparent shadow-pop"
                      : d.value === "medium"
                      ? "bg-gradient-sun text-secondary-foreground border-transparent shadow-pop"
                      : "bg-gradient-hero text-primary-foreground border-transparent shadow-pop"
                    : "bg-background border-border hover:border-primary/60",
                )}
              >
                <div className="text-2xl sm:text-3xl mb-1">{d.emoji}</div>
                <div className="font-bold">{d.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        variant="hero"
        size="xl"
        className="w-full"
        onClick={onGenerate}
        disabled={disabled || generating || total < 1}
      >
        <Sparkles className="size-5" />
        {generating
          ? "Crafting your quiz..."
          : total < 1
          ? "Add at least 1 question"
          : disabled
          ? "Upload a file first"
          : "Generate Quiz"}
      </Button>
      {disabled && total >= 1 && !generating && (
        <p className="text-xs text-center text-muted-foreground -mt-4">
          Upload a PDF or image above so we can read it and build your quiz.
        </p>
      )}
      {disabled && total >= 1 && !generating && (
        <p className="text-xs text-center text-muted-foreground -mt-4">
          Upload a PDF or image above so we can read it and build your quiz.
        </p>
      )}
    </motion.section>
  );
}

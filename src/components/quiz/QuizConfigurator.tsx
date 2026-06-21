import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Difficulty, QuestionMode, QuizConfig } from "@/lib/types";

interface QuizConfiguratorProps {
  config: QuizConfig;
  onChange: (c: QuizConfig) => void;
  onGenerate: () => void;
  disabled: boolean;
  generating: boolean;
}

const COUNTS: number[] = [20, 30, 50];
const DIFFICULTIES: { value: Difficulty; label: string; emoji: string }[] = [
  { value: "easy", label: "Easy", emoji: "🌱" },
  { value: "medium", label: "Medium", emoji: "⚡" },
  { value: "hard", label: "Hard", emoji: "🔥" },
];
const MODES: { value: QuestionMode; label: string; emoji: string; desc: string }[] = [
  { value: "objective", label: "Objective", emoji: "✅", desc: "Multiple choice" },
  { value: "subjective", label: "Subjective", emoji: "✍️", desc: "Write your answer" },
  { value: "mixed", label: "Mixed", emoji: "🎯", desc: "Best of both" },
];
const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

export function QuizConfigurator({ config, onChange, onGenerate, disabled, generating }: QuizConfiguratorProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="rounded-3xl bg-card shadow-card p-6 sm:p-8 space-y-8"
    >
      <div>
        <h3 className="text-xl sm:text-2xl font-bold mb-1">How many questions?</h3>
        <p className="text-sm text-muted-foreground mb-4">Pick a preset or enter your own number</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {COUNTS.map((n) => {
            const active = config.count === n;
            return (
              <button
                key={n}
                onClick={() => onChange({ ...config, count: n })}
                className={cn(
                  "rounded-2xl p-6 text-left transition-bouncy border-2 shadow-card hover:-translate-y-0.5",
                  active
                    ? "bg-gradient-hero text-primary-foreground border-transparent shadow-pop"
                    : "bg-background border-border hover:border-primary/60",
                )}
              >
                <div className="text-3xl sm:text-4xl font-bold">{n}</div>
                <div className={cn("text-sm font-semibold", active ? "opacity-90" : "text-muted-foreground")}>
                  Questions
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center gap-3 flex-wrap">
          <label htmlFor="custom-count" className="text-sm font-semibold text-muted-foreground">
            Or enter a custom number:
          </label>
          <input
            id="custom-count"
            type="number"
            min={1}
            max={100}
            value={config.count}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              if (!Number.isNaN(v)) onChange({ ...config, count: Math.max(1, Math.min(100, v)) });
            }}
            className="w-28 rounded-xl border-2 border-border bg-background px-4 py-2 text-lg font-bold focus:outline-none focus:border-primary transition-smooth"
          />
          <span className="text-xs text-muted-foreground">(1–100)</span>
        </div>
      </div>

      <div>
        <h3 className="text-xl sm:text-2xl font-bold mb-1">Question type</h3>
        <p className="text-sm text-muted-foreground mb-4">Objective (MCQ), Subjective (write), or both</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          {MODES.map((m) => {
            const active = config.mode === m.value;
            return (
              <button
                key={m.value}
                onClick={() => onChange({ ...config, mode: m.value })}
                className={cn(
                  "rounded-2xl p-4 sm:p-5 text-center transition-bouncy border-2 shadow-card hover:-translate-y-0.5",
                  active
                    ? "bg-gradient-hero text-primary-foreground border-transparent shadow-pop"
                    : "bg-background border-border hover:border-primary/60",
                )}
              >
                <div className="text-2xl sm:text-3xl mb-1">{m.emoji}</div>
                <div className="font-bold">{m.label}</div>
                <div className={cn("text-xs mt-0.5", active ? "opacity-90" : "text-muted-foreground")}>{m.desc}</div>
              </button>
            );
          })}
        </div>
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
        disabled={disabled || generating}
      >
        <Sparkles className="size-5" />
        {generating ? "Crafting your quiz..." : "Generate Quiz"}
      </Button>
    </motion.section>
  );
}

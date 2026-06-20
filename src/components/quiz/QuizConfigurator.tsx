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

const COUNTS: QuizConfig["count"][] = [20, 30, 50];
const DIFFICULTIES: { value: Difficulty; label: string; emoji: string }[] = [
  { value: "easy", label: "Easy", emoji: "🌱" },
  { value: "medium", label: "Medium", emoji: "⚡" },
  { value: "hard", label: "Hard", emoji: "🔥" },
];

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
        <p className="text-sm text-muted-foreground mb-4">Pick the length of your quiz</p>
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

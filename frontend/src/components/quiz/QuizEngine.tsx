import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Lightbulb, Loader2, Mic, MicOff, Trophy, Volume2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { celebrate, encourage, narrateCorrection, readQuestionSlowly, stopSpeaking } from "@/lib/feedback";
import { hapticError, hapticSelection, hapticSuccess } from "@/lib/haptics";
import type { AnswerRecord, Question } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useDictation } from "@/hooks/useDictation";

interface QuizEngineProps {
  questions: Question[];
  grade: number;
  onFinish: (answers: AnswerRecord[]) => void;
  onQuit: () => void;
}

function wordCount(s: string) {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

export function QuizEngine({ questions, grade, onFinish, onQuit }: QuizEngineProps) {
  const [index, setIndex] = useState(0);
  const readAloud = grade <= 5;
  const { toast } = useToast();
  const [answers, setAnswers] = useState<AnswerRecord[]>(
    questions.map((q) => ({ questionId: q.id, selectedIndex: null, writtenAnswer: "", isCorrect: false })),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [written, setWritten] = useState<string>("");
  const [submitted, setSubmitted] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [subjectiveFeedback, setSubjectiveFeedback] = useState<string>("");

  const current = questions[index];
  const dictation = useDictation((text) => setWritten(text));

  // Stop dictation when leaving a question / when submitted.
  useEffect(() => {
    if (submitted && dictation.listening) dictation.stop();
  }, [submitted, dictation]);
  useEffect(() => {
    dictation.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const currentAnswer = answers[index];
  const score = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers]);

  const goTo = (next: number) => {
    const safe = Math.max(0, Math.min(questions.length - 1, next));
    setIndex(safe);
    const prior = answers[safe];
    setSelected(prior.selectedIndex);
    setWritten(prior.writtenAnswer ?? "");
    const wasSubmitted =
      questions[safe].kind === "objective"
        ? prior.selectedIndex !== null
        : (prior.writtenAnswer ?? "").trim().length > 0 && prior.isCorrect;
    setSubmitted(wasSubmitted);
    setNarrating(false);
    setEvaluating(false);
    setSubjectiveFeedback("");
  };

  const submit = async () => {
    stopSpeaking();
    let isCorrect = false;
    if (current.kind === "objective") {
      if (selected === null) return;
      isCorrect = selected === current.correctIndex;
      setAnswers((prev) =>
        prev.map((a, i) => (i === index ? { ...a, selectedIndex: selected, isCorrect } : a)),
      );
      setSubmitted(true);
      if (isCorrect) {
        hapticSuccess();
        celebrate();
      } else {
        hapticError();
        encourage();
        const correctText = current.options?.[current.correctIndex ?? 0] ?? "";
        setNarrating(true);
        // Small delay so the sad tone doesn't overlap voice.
        await new Promise((r) => setTimeout(r, 600));
        await narrateCorrection(correctText, current.explanation);
        setNarrating(false);
      }
    } else {
      // Subjective: evaluate by concept using AI.
      if (written.trim().length < 3) return;
      setEvaluating(true);
      let evalCorrect = false;
      let feedback = "";
      try {
        const { data, error } = await supabase.functions.invoke("evaluate-answer", {
          body: {
            question: current.prompt,
            studentAnswer: written,
            sampleAnswer: current.sampleAnswer,
            keyPoints: current.keyPoints,
            grade,
          },
        });
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        evalCorrect = Boolean(data?.isCorrect);
        feedback = String(data?.feedback ?? "");
      } catch (e) {
        // Fallback: minimum-word heuristic
        const wc = wordCount(written);
        evalCorrect = wc >= (current.minWords ?? 20);
        feedback = "We couldn't reach the AI evaluator, so we used a basic check. Try again in a moment for concept-based feedback.";
        toast({
          title: "Evaluation issue",
          description: e instanceof Error ? e.message : "Could not evaluate the answer.",
          variant: "destructive",
        });
      }
      isCorrect = evalCorrect;
      setSubjectiveFeedback(feedback);
      setAnswers((prev) =>
        prev.map((a, i) => (i === index ? { ...a, writtenAnswer: written, isCorrect } : a)),
      );
      setEvaluating(false);
      setSubmitted(true);
      if (isCorrect) {
        hapticSuccess();
        celebrate();
      } else {
        hapticError();
        encourage();
        const correctText = current.sampleAnswer ?? "";
        if (correctText) {
          setNarrating(true);
          await new Promise((r) => setTimeout(r, 600));
          await narrateCorrection(correctText, feedback || current.explanation);
          setNarrating(false);
        }
      }
    }
  };

  // Read questions aloud slowly for young learners (grade <= 5).
  useEffect(() => {
    if (!readAloud || submitted) return;
    const t = setTimeout(() => {
      readQuestionSlowly(current.prompt, current.kind === "objective" ? current.options : undefined);
    }, 350);
    return () => clearTimeout(t);
  }, [index, readAloud, submitted, current]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const replayQuestion = () => {
    readQuestionSlowly(current.prompt, current.kind === "objective" ? current.options : undefined);
  };

  const next = () => {
    stopSpeaking();
    setNarrating(false);
    if (index === questions.length - 1) {
      onFinish(answers);
      return;
    }
    goTo(index + 1);
  };

  const isObjective = current.kind === "objective";

  return (
    <div className="space-y-6">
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
          <span className={cn(
            "text-xs font-bold uppercase tracking-wider px-2 py-1 rounded-full",
            isObjective ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground",
          )}>
            {isObjective ? "Objective" : "Subjective"}
          </span>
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
          <div className="flex items-start justify-between gap-3 mb-6">
            <h2 className="text-xl sm:text-2xl font-bold leading-snug flex-1">{current.prompt}</h2>
            {readAloud && (
              <Button
                variant="outline"
                size="sm"
                onClick={replayQuestion}
                className="shrink-0 rounded-full"
                aria-label="Read question aloud"
              >
                <Volume2 className="size-4" />
                Read again
              </Button>
            )}
          </div>

          {isObjective ? (
            <div className="grid gap-3">
              {current.options!.map((opt, i) => {
                const isSelected = selected === i;
                const isCorrect = i === current.correctIndex;
                let stateClass = "border-border bg-background hover:border-primary/60 hover:bg-muted";
                if (submitted) {
                  if (isCorrect) stateClass = "border-[hsl(var(--success))] bg-[hsl(var(--success)/0.12)] text-foreground";
                  else if (isSelected) stateClass = "border-destructive bg-destructive/10 text-foreground";
                  else stateClass = "border-border bg-background opacity-70";
                } else if (isSelected) {
                  stateClass = "border-primary bg-primary/10";
                }
                return (
                  <button
                    key={i}
                    onClick={() => {
                      if (submitted) return;
                      hapticSelection();
                      setSelected(i);
                    }}
                    disabled={submitted}
                    className={cn(
                      "text-left rounded-2xl border-2 p-4 transition-smooth font-semibold flex items-center gap-3",
                      stateClass,
                    )}
                  >
                    <span className={cn(
                      "size-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0",
                      submitted && isCorrect
                        ? "bg-[hsl(var(--success))] text-[hsl(var(--success-foreground))]"
                        : submitted && isSelected
                        ? "bg-destructive text-destructive-foreground"
                        : isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {submitted && isCorrect && <CheckCircle2 className="size-5 text-[hsl(var(--success))]" />}
                    {submitted && isSelected && !isCorrect && <XCircle className="size-5 text-destructive" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Textarea
                  value={written}
                  onChange={(e) => setWritten(e.target.value)}
                  disabled={submitted}
                  placeholder="Write your answer here, or tap the mic to speak it..."
                  className="min-h-[180px] text-base rounded-2xl pr-14"
                />
                {!submitted && dictation.supported && (
                  <Button
                    type="button"
                    size="icon"
                    variant={dictation.listening ? "destructive" : "outline"}
                    onClick={() =>
                      dictation.listening ? dictation.stop() : dictation.start(written)
                    }
                    aria-label={dictation.listening ? "Stop dictation" : "Speak your answer"}
                    title={dictation.listening ? "Click to stop" : "Click here to speak"}
                    className="absolute bottom-3 right-3 rounded-full size-10"
                  >
                    {dictation.listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
                  </Button>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {wordCount(written)} words written
                  {dictation.listening && (
                    <span className="ml-2 inline-flex items-center gap-1 text-destructive font-semibold">
                      <span className="size-2 rounded-full bg-destructive animate-pulse" /> listening…
                    </span>
                  )}
                </span>
              </div>
              {!dictation.supported && !submitted && (
                <p className="text-xs text-muted-foreground">
                  Voice typing isn't supported in this browser. Try Chrome, Edge, or Safari.
                </p>
              )}

              {submitted && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 space-y-2"
                >
                  <div className="flex items-center gap-2 font-bold text-primary">
                    <Lightbulb className="size-5" />
                    Suggested articulation for your standard
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-line">{current.sampleAnswer}</p>
                  {current.keyPoints && current.keyPoints.length > 0 && (
                    <div className="pt-2">
                      <div className="text-xs font-bold uppercase text-muted-foreground mb-1">Key points to include</div>
                      <div className="flex flex-wrap gap-1.5">
                        {current.keyPoints.map((k) => (
                          <span key={k} className="text-xs font-semibold bg-secondary/40 text-secondary-foreground px-2 py-1 rounded-full">
                            {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {subjectiveFeedback && (
                    <div className="pt-3 border-t border-primary/20">
                      <div className="text-xs font-bold uppercase text-muted-foreground mb-1">Teacher's feedback</div>
                      <p className="text-sm leading-relaxed">{subjectiveFeedback}</p>
                    </div>
                  )}
                </motion.div>
              )}
            </div>
          )}

          {submitted && isObjective && (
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
              <Button
                variant="hero"
                onClick={submit}
                disabled={evaluating || (isObjective ? selected === null : written.trim().length === 0)}
              >
                {evaluating ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Evaluating…
                  </>
                ) : isObjective ? (
                  "Submit Answer"
                ) : (
                  "Submit & See Feedback"
                )}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {narrating && (
                  <Button variant="outline" onClick={next}>
                    Skip
                  </Button>
                )}
                <Button variant="hero" onClick={next} disabled={narrating}>
                  {narrating ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Listen to the explanation…
                    </>
                  ) : (
                    <>
                      {index === questions.length - 1 ? "See Results" : "Next"}
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

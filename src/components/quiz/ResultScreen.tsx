import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Copy, Download, Loader2, Mail, MessageCircle, RotateCcw, ScrollText, Share2, Sparkles, Star, Trophy } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { AnswerRecord, Question } from "@/lib/types";
import { downloadResultPdf } from "@/lib/pdfExport";

interface ResultScreenProps {
  questions: Question[];
  answers: AnswerRecord[];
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

const shareSchema = z.object({
  studentName: z.string().trim().min(1, "Please enter your name").max(60),
  whatsapp: z
    .string()
    .trim()
    .min(7, "Enter a valid number with country code")
    .max(20)
    .regex(/^\+?[0-9\s-]{7,20}$/, "Use digits only, e.g. +14155551234"),
  email: z.string().trim().email("Enter a valid email").max(120).optional().or(z.literal("")),
});

export function ResultScreen({ questions, answers, onRestart, onReview }: ResultScreenProps) {
  const { toast } = useToast();
  const total = questions.length;
  const correct = answers.filter((a) => a.isCorrect).length;
  const incorrect = total - correct;
  const pct = Math.round((correct / total) * 100);
  const msg = performanceMessage(pct);

  const [studentName, setStudentName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState<"whatsapp" | "email" | null>(null);

  const objective = useMemo(
    () => questions.filter((q) => q.kind === "objective").length,
    [questions],
  );
  const subjective = total - objective;
  const today = new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

  const buildShareMessage = (name: string) => {
    const who = name ? `${name}` : "Your child";
    const lines = [
      `🎓 PrepBuddy Report Card`,
      ``,
      `Student: ${who}`,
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

  const handleShare = async (channel: "whatsapp" | "email") => {
    const parsed = shareSchema.safeParse({ studentName, whatsapp, email });
    if (!parsed.success) {
      toast({
        title: "Please check your details",
        description: parsed.error.issues[0]?.message ?? "Invalid input",
        variant: "destructive",
      });
      return;
    }
    const message = buildShareMessage(parsed.data.studentName);
    if (channel === "whatsapp") {
      const number = parsed.data.whatsapp.replace(/[^0-9]/g, "");
      const waUrl = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
      // Try Web Share API first (works on most mobile devices, avoids popup blockers).
      const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
      try {
        if (nav.share) {
          await nav.share({ title: "PrepBuddy Report Card", text: message });
          return;
        }
      } catch {
        // user cancelled — fall through to link
      }
      // Open WhatsApp via a real anchor click — survives strict popup blockers.
      const a = document.createElement("a");
      a.href = waUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      // Also copy to clipboard as a safety net.
      try {
        await navigator.clipboard.writeText(`${message}\n\n${waUrl}`);
        toast({
          title: "Opening WhatsApp…",
          description: "If it didn't open, the report and link have been copied — paste it into WhatsApp.",
        });
      } catch {
        toast({ title: "Opening WhatsApp…", description: "If nothing happens, allow pop-ups for this site." });
      }
    } else {
      if (!parsed.data.email) {
        toast({ title: "Add an email", description: "Enter parent's email to send by mail.", variant: "destructive" });
        return;
      }
      setSending("email");
      try {
        const { data, error } = await supabase.functions.invoke("send-report-email", {
          body: {
            to: parsed.data.email,
            studentName: parsed.data.studentName,
            message,
            score: correct,
            total,
            percentage: pct,
            grade: msg.grade,
          },
        });
        if (error) throw new Error(error.message);
        if (data?.error) throw new Error(data.error);
        toast({
          title: "Email sent! 📧",
          description: `Report card delivered to ${parsed.data.email}.`,
        });
      } catch (e) {
        // Fallback: open the user's mail client.
        const subject = `${parsed.data.studentName}'s PrepBuddy Report Card`;
        const url = `mailto:${encodeURIComponent(parsed.data.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
        window.location.href = url;
        toast({
          title: "Opening your mail app",
          description: e instanceof Error ? e.message : "Direct send failed — using your default mail app instead.",
        });
      } finally {
        setSending(null);
      }
    }
  };

  const handleCopy = async () => {
    const message = buildShareMessage(studentName || "Your child");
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
        </div>
      </div>

      {/* Share with parents */}
      <div className="rounded-3xl bg-card shadow-card p-6 sm:p-8">
        <div className="text-center mb-5">
          <h3 className="text-xl sm:text-2xl font-bold">Share your achievement with your parents 🎉</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Enter your name and your parent's contact to send the report card.
          </p>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 max-w-3xl mx-auto">
          <div className="space-y-1.5">
            <Label htmlFor="student-name">Your name</Label>
            <Input
              id="student-name"
              placeholder="e.g. Aanya"
              value={studentName}
              maxLength={60}
              onChange={(e) => setStudentName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-number">Parent's WhatsApp</Label>
            <Input
              id="wa-number"
              placeholder="+14155551234"
              value={whatsapp}
              maxLength={20}
              onChange={(e) => setWhatsapp(e.target.value)}
              inputMode="tel"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="parent-email">Parent's email (optional)</Label>
            <Input
              id="parent-email"
              type="email"
              placeholder="parent@example.com"
              value={email}
              maxLength={120}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-5">
          <Button variant="hero" size="lg" onClick={() => handleShare("whatsapp")}>
            <MessageCircle className="size-4" /> Send on WhatsApp
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => handleShare("email")}
            disabled={sending === "email"}
          >
            {sending === "email" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Sending…
              </>
            ) : (
              <>
                <Mail className="size-4" /> Email Parents
              </>
            )}
          </Button>
          <Button variant="secondary" size="lg" onClick={handleCopy}>
            <Copy className="size-4" /> Copy Report
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground text-center mt-3">
          Include country code (e.g. +91, +1). If WhatsApp doesn't open, the report is copied — just paste it in chat.
        </p>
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

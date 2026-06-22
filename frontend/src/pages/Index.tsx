import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, History as HistoryIcon, LogOut, Medal, Trophy, Wand2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { FileUpload } from "@/components/quiz/FileUpload";
import { QuizConfigurator } from "@/components/quiz/QuizConfigurator";
import { QuizEngine } from "@/components/quiz/QuizEngine";
import { ResultScreen } from "@/components/quiz/ResultScreen";
import { ReviewScreen } from "@/components/quiz/ReviewScreen";
import { Mascot } from "@/components/quiz/Mascot";
import { CustomQuizPanel } from "@/components/quiz/CustomQuizPanel";
import { CompleteProfileDialog } from "@/components/quiz/CompleteProfileDialog";
import { ProfileAvatar } from "@/components/ProfileAvatar";
import { Button } from "@/components/ui/button";
import { prepareDocument } from "@/lib/extractText";
import { generateQuiz } from "@/lib/quizGenerator";
import type { AnswerRecord, Question, QuizConfig } from "@/lib/types";

type Stage = "setup" | "custom" | "quiz" | "result" | "review";

const Index = () => {
  const { toast } = useToast();
  const { signOut } = useAuth();
  const [stage, setStage] = useState<Stage>("setup");
  const [quizSource, setQuizSource] = useState<"standard" | "custom">("standard");

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string>("");
  const [docImages, setDocImages] = useState<string[]>([]);

  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [config, setConfig] = useState<QuizConfig>({ objectiveCount: 10, subjectiveCount: 5, difficulty: "medium", grade: 6 });
  const [generating, setGenerating] = useState(false);

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFile = async (f: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setExtractedText("");
    setDocImages([]);
    setPreviewUrl(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel("Preparing file");
    try {
      const { text, images } = await prepareDocument(f, (pct, label) => {
        setProgress(pct);
        if (label) setProgressLabel(label);
      });
      setExtractedText(text);
      setDocImages(images);
      setProgress(100);
      setProgressLabel("Ready");
    } catch (err) {
      toast({
        title: "Couldn't read the file",
        description: err instanceof Error ? err.message : "Please try a different file.",
        variant: "destructive",
      });
      setFile(null);
      setPreviewUrl(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setExtractedText("");
    setDocImages([]);
    setProgress(0);
  };

  const handleGenerate = async () => {
    if (!file) return;
    if ((!extractedText || extractedText.trim().length < 40) && docImages.length === 0) {
      toast({
        title: "Couldn't read your file",
        description: "Please try a clearer PDF or image.",
        variant: "destructive",
      });
      return;
    }
    setGenerating(true);
    try {
      const qs = await generateQuiz({ text: extractedText, images: docImages }, config);
      setQuestions(qs);
      setAnswers([]);
      setQuizSource("standard");
      setStage("quiz");
    } catch (err) {
      toast({
        title: "Couldn't build the quiz",
        description: err instanceof Error ? err.message : "Try again with a different document.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateCustom = async (
    chapter: { text: string; images: string[] },
    template: { text: string; images: string[] },
  ) => {
    setGenerating(true);
    try {
      const qs = await generateQuiz(chapter, config, template);
      setQuestions(qs);
      setAnswers([]);
      setQuizSource("custom");
      setStage("quiz");
    } catch (err) {
      toast({
        title: "Couldn't build your custom quiz",
        description: err instanceof Error ? err.message : "Try again with a clearer template or chapter.",
        variant: "destructive",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleFinish = (a: AnswerRecord[]) => {
    setAnswers(a);
    setStage("result");
  };

  const handleRestart = () => {
    setStage("setup");
    setQuestions([]);
    setAnswers([]);
  };

  return (
    <main className="min-h-screen px-4 sm:px-6 py-4 sm:py-10 safe-top">
      <CompleteProfileDialog />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6 sm:mb-12 gap-2"
        >
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="size-10 sm:size-12 rounded-2xl bg-gradient-hero flex items-center justify-center shadow-pop shrink-0">
                <GraduationCap className="size-5 sm:size-7 text-primary-foreground" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-bold text-gradient-hero leading-none truncate">PrepBuddy</h1>
                <p className="text-[11px] sm:text-sm text-muted-foreground truncate">Your friendly exam prep companion</p>
              </div>
            </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end shrink-0">
            {(stage === "setup" || stage === "custom") && (
              <Button
                variant={stage === "custom" ? "outline" : "hero"}
                size="sm"
                onClick={() => setStage(stage === "custom" ? "setup" : "custom")}
                className="rounded-full tap-target"
              >
                <Wand2 className="size-4" />
                <span className="hidden sm:inline">
                  {stage === "custom" ? "Back to standard" : "Create your own Quiz"}
                </span>
                <span className="sm:hidden">
                  {stage === "custom" ? "Back" : "Custom"}
                </span>
              </Button>
            )}
            {/* Desktop-only nav links — phones use the bottom tab bar */}
            <div className="hidden md:flex items-center gap-2">
              <Link to="/leaderboard"><Button variant="ghost" size="sm" className="rounded-full"><Medal className="size-4" /> Class</Button></Link>
              <Link to="/scoreboard"><Button variant="ghost" size="sm" className="rounded-full"><Trophy className="size-4" /> Scoreboard</Button></Link>
              <Link to="/history"><Button variant="ghost" size="sm" className="rounded-full"><HistoryIcon className="size-4" /> History</Button></Link>
              <Button variant="ghost" size="sm" className="rounded-full" onClick={signOut}><LogOut className="size-4" /></Button>
            </div>
            <ProfileAvatar />
          </div>
        </motion.header>

        {stage === "setup" && (
          <div className="space-y-6 sm:space-y-8">
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center max-w-2xl mx-auto"
            >
              <h2 className="text-2xl sm:text-5xl font-bold leading-tight mb-3">
                Upload your <span className="text-gradient-hero">study material</span> and quiz yourself in seconds
              </h2>
              <p className="text-muted-foreground text-sm sm:text-lg">
                Drop a PDF, photo of your notes, or scanned worksheet. We'll create a fun multiple-choice quiz instantly.
              </p>
            </motion.section>

            {config.grade < 7 && (
              <Mascot message={`Hi superstar! Pick how many questions you'd like and let's play! 🦉✨`} />
            )}

            <FileUpload
              file={file}
              previewUrl={previewUrl}
              progress={progress}
              progressLabel={progressLabel}
              isProcessing={isProcessing}
              onFile={handleFile}
              onClear={handleClear}
            />

            <QuizConfigurator
              config={config}
              onChange={setConfig}
              onGenerate={handleGenerate}
              disabled={!file || isProcessing}
              generating={generating}
            />
          </div>
        )}

        {stage === "custom" && (
          <CustomQuizPanel
            generating={generating}
            onGenerate={handleGenerateCustom}
            onClose={() => setStage("setup")}
          />
        )}

        {stage === "quiz" && questions.length > 0 && (
          <QuizEngine questions={questions} grade={config.grade} onFinish={handleFinish} onQuit={handleRestart} />
        )}

        {stage === "result" && (
          <ResultScreen
            questions={questions}
            answers={answers}
            source={quizSource}
            grade={config.grade}
            onRestart={handleRestart}
            onReview={() => setStage("review")}
          />
        )}

        {stage === "review" && (
          <ReviewScreen questions={questions} answers={answers} onBack={() => setStage("result")} />
        )}

        <footer className="text-center text-xs text-muted-foreground mt-12 pb-4">
          Made with care for curious learners ✨
        </footer>
      </div>
    </main>
  );
};

export default Index;

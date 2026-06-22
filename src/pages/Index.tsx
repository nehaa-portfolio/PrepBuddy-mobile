import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { GraduationCap, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FileUpload } from "@/components/quiz/FileUpload";
import { QuizConfigurator } from "@/components/quiz/QuizConfigurator";
import { QuizEngine } from "@/components/quiz/QuizEngine";
import { ResultScreen } from "@/components/quiz/ResultScreen";
import { ReviewScreen } from "@/components/quiz/ReviewScreen";
import { Mascot } from "@/components/quiz/Mascot";
import { extractText } from "@/lib/extractText";
import { generateQuiz } from "@/lib/quizGenerator";
import type { AnswerRecord, Question, QuizConfig } from "@/lib/types";

type Stage = "setup" | "quiz" | "result" | "review";

const Index = () => {
  const { toast } = useToast();
  const [stage, setStage] = useState<Stage>("setup");

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState<string>("");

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
    setPreviewUrl(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
    setIsProcessing(true);
    setProgress(0);
    setProgressLabel("Preparing file");
    try {
      const text = await extractText(f, (pct, label) => {
        setProgress(pct);
        if (label) setProgressLabel(label);
      });
      if (text.length < 80) {
        toast({
          title: "Not much text found",
          description: "We extracted very little text. The quiz may be limited — try a clearer file.",
        });
      }
      setExtractedText(text);
      setProgress(100);
      setProgressLabel("Done");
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
    setProgress(0);
  };

  const handleGenerate = async () => {
    if (!file) return;
    if (!extractedText || extractedText.trim().length < 40) {
      toast({
        title: "Not enough text to build a quiz",
        description: "We couldn't read enough text from your file. Please try a clearer PDF or image.",
        variant: "destructive",
      });
      return;
    }
    setGenerating(true);
    try {
      const qs = await generateQuiz(extractedText, config);
      setQuestions(qs);
      setAnswers([]);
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
    <main className="min-h-screen px-4 sm:px-6 py-6 sm:py-10">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-8 sm:mb-12"
        >
          <div className="flex items-center gap-3">
            <div className="size-11 sm:size-12 rounded-2xl bg-gradient-hero flex items-center justify-center shadow-pop">
              <GraduationCap className="size-6 sm:size-7 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gradient-hero leading-none">QuizWiz</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">Turn any document into a fun quiz</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-card">
            <Sparkles className="size-4 text-primary" />
            <span className="text-sm font-semibold">For students aged 5–16</span>
          </div>
        </motion.header>

        {stage === "setup" && (
          <div className="space-y-6 sm:space-y-8">
            <motion.section
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center max-w-2xl mx-auto"
            >
              <h2 className="text-3xl sm:text-5xl font-bold leading-tight mb-3">
                Upload your <span className="text-gradient-hero">study material</span> and quiz yourself in seconds
              </h2>
              <p className="text-muted-foreground text-base sm:text-lg">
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
              disabled={!file || isProcessing || !extractedText}
              generating={generating}
            />
          </div>
        )}

        {stage === "quiz" && questions.length > 0 && (
          <QuizEngine questions={questions} grade={config.grade} onFinish={handleFinish} onQuit={handleRestart} />
        )}

        {stage === "result" && (
          <ResultScreen
            questions={questions}
            answers={answers}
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

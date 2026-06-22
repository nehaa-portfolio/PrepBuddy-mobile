import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUpload } from "./FileUpload";
import { prepareDocument } from "@/lib/extractText";
import { useToast } from "@/hooks/use-toast";
import type { QuizConfig } from "@/lib/types";

interface PreparedFile {
  file: File | null;
  previewUrl: string | null;
  text: string;
  images: string[];
  progress: number;
  progressLabel: string;
  processing: boolean;
}

const empty: PreparedFile = {
  file: null,
  previewUrl: null,
  text: "",
  images: [],
  progress: 0,
  progressLabel: "",
  processing: false,
};

interface Props {
  generating: boolean;
  onGenerate: (chapter: { text: string; images: string[] }, template: { text: string; images: string[] }) => void;
  onClose: () => void;
}

export function CustomQuizPanel({ generating, onGenerate, onClose }: Props) {
  const { toast } = useToast();
  const [template, setTemplate] = useState<PreparedFile>(empty);
  const [chapter, setChapter] = useState<PreparedFile>(empty);

  useEffect(() => {
    return () => {
      if (template.previewUrl) URL.revokeObjectURL(template.previewUrl);
      if (chapter.previewUrl) URL.revokeObjectURL(chapter.previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const makeHandler =
    (setter: React.Dispatch<React.SetStateAction<PreparedFile>>, label: string) =>
    async (f: File) => {
      setter((s) => {
        if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
        return {
          ...empty,
          file: f,
          previewUrl: f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
          processing: true,
          progressLabel: `Preparing ${label}`,
        };
      });
      try {
        const { text, images } = await prepareDocument(f, (pct, lbl) =>
          setter((s) => ({ ...s, progress: pct, progressLabel: lbl ?? s.progressLabel })),
        );
        setter((s) => ({ ...s, text, images, progress: 100, progressLabel: "Ready", processing: false }));
      } catch (err) {
        toast({
          title: `Couldn't read the ${label}`,
          description: err instanceof Error ? err.message : "Try another file.",
          variant: "destructive",
        });
        setter((s) => {
          if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
          return empty;
        });
      }
    };

  const makeClear = (setter: React.Dispatch<React.SetStateAction<PreparedFile>>) => () => {
    setter((s) => {
      if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
      return empty;
    });
  };

  const templateReady = !!template.file && !template.processing && (template.text.trim().length > 20 || template.images.length > 0);
  const chapterReady = !!chapter.file && !chapter.processing && (chapter.text.trim().length > 40 || chapter.images.length > 0);

  const disabled = !templateReady || !chapterReady;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
            Build a quiz from your <span className="text-gradient-hero">own template</span>
          </h2>
          <p className="text-muted-foreground mt-1">
            Upload a sample test paper and the chapter material. We'll mirror the template's format using your chapter's content.
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close custom quiz">
          <X className="size-5" />
        </Button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold">
            <FileText className="size-4 text-primary" />
            1. Sample test paper / template
          </div>
          <FileUpload
            file={template.file}
            previewUrl={template.previewUrl}
            progress={template.progress}
            progressLabel={template.progressLabel}
            isProcessing={template.processing}
            onFile={makeHandler(setTemplate, "template")}
            onClear={makeClear(setTemplate)}
            dropLabel="Drop your sample test paper / template"
            dropSublabel="PDF, JPG, JPEG, or PNG — up to 25MB"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold">
            <FileText className="size-4 text-primary" />
            2. Chapter material (PDF / image)
          </div>
          <FileUpload
            file={chapter.file}
            previewUrl={chapter.previewUrl}
            progress={chapter.progress}
            progressLabel={chapter.progressLabel}
            isProcessing={chapter.processing}
            onFile={makeHandler(setChapter, "chapter")}
            onClear={makeClear(setChapter)}
            dropLabel="Drop your chapter material"
            dropSublabel="PDF, JPG, JPEG, or PNG — up to 25MB"
          />
        </div>
      </div>

      <Button
        variant="hero"
        size="xl"
        className="w-full"
        onClick={() =>
          onGenerate(
            { text: chapter.text, images: chapter.images },
            { text: template.text, images: template.images },
          )
        }
        disabled={disabled || generating}
      >
        <Sparkles className="size-5" />
        {generating ? "Crafting your quiz..." : "Generate Quiz"}
      </Button>

      {disabled && (
        <p className="text-xs text-center text-muted-foreground">
          Upload both the template and the chapter to enable Generate.
        </p>
      )}

      <div className="rounded-2xl bg-accent/10 border border-accent/30 p-4 text-sm">
        <Sparkles className="size-4 inline mr-1 text-accent-foreground" />
        Tip: question counts above are used as a fallback. When a template is provided, we follow the template's number and mix of questions.
      </div>
    </motion.div>
  );
}
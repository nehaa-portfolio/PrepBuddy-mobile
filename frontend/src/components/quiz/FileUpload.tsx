import { useCallback, useRef, useState } from "react";
import { FileText, Image as ImageIcon, UploadCloud, X } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { UploadingOwl } from "@/components/quiz/UploadingOwl";

interface FileUploadProps {
  file: File | null;
  previewUrl: string | null;
  progress: number;
  progressLabel: string;
  isProcessing: boolean;
  onFile: (file: File) => void;
  onClear: () => void;
  dropLabel?: string;
  dropSublabel?: string;
}

const ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

export function FileUpload({
  file,
  previewUrl,
  progress,
  progressLabel,
  isProcessing,
  onFile,
  onClear,
  dropLabel = "Drop your document here",
  dropSublabel = "PDF, JPG, JPEG, or PNG — up to 25MB",
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || !files[0]) return;
      onFile(files[0]);
    },
    [onFile],
  );

  const isImage = file?.type.startsWith("image/");
  const isPdf = file?.type === "application/pdf" || file?.name.toLowerCase().endsWith(".pdf");

  return (
    <div className="w-full">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-smooth bg-gradient-card shadow-card",
          dragOver ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-primary/60",
        )}
      >
        {!file ? (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-gradient-hero p-5 shadow-glow">
              <UploadCloud className="size-10 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold">{dropLabel}</h3>
              <p className="text-muted-foreground mt-1">{dropSublabel}</p>
            </div>
            <Button
              variant="hero"
              size="lg"
              onClick={() => inputRef.current?.click()}
              type="button"
            >
              Browse files
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5">
            <div className="flex items-center gap-4 w-full max-w-md p-4 rounded-2xl bg-card shadow-soft">
              <div className="size-14 rounded-xl bg-gradient-mint flex items-center justify-center shrink-0">
                {isImage ? (
                  <ImageIcon className="size-7 text-accent-foreground" />
                ) : (
                  <FileText className="size-7 text-accent-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="font-bold truncate">{file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB · {isPdf ? "PDF document" : "Image"}
                </div>
              </div>
              {!isProcessing && (
                <Button variant="ghost" size="icon" onClick={onClear} aria-label="Remove file">
                  <X className="size-4" />
                </Button>
              )}
            </div>

            {previewUrl && isImage && (
              <img
                src={previewUrl}
                alt="Uploaded preview"
                className="max-h-56 rounded-2xl shadow-soft object-contain"
              />
            )}
            {isPdf && (
              <div className="text-sm text-muted-foreground">PDF ready for text extraction</div>
            )}

            {isProcessing && (
              <div className="w-full max-w-md flex flex-col items-center">
                <UploadingOwl label={progressLabel} />
                <Progress value={progress} className="h-3 w-full" />
                <div className="text-xs text-muted-foreground mt-2">{progressLabel} · {progress}%</div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

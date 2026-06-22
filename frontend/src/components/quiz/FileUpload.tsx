import { useCallback, useRef, useState } from "react";
import { Camera, FileText, Image as ImageIcon, ImagePlus, UploadCloud, X } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { UploadingOwl } from "@/components/quiz/UploadingOwl";
import { isNative } from "@/lib/platform";
import { captureFromNative } from "@/lib/nativeCapture";
import { hapticImpact } from "@/lib/haptics";
import { useToast } from "@/hooks/use-toast";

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
  const [nativeBusy, setNativeBusy] = useState<"camera" | "gallery" | null>(null);
  const { toast } = useToast();
  const onNative = isNative();

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || !files[0]) return;
      onFile(files[0]);
    },
    [onFile],
  );

  const handleNative = async (source: "camera" | "gallery") => {
    try {
      setNativeBusy(source);
      await hapticImpact();
      const f = await captureFromNative(source);
      onFile(f);
    } catch (err) {
      toast({
        title: source === "camera" ? "Camera unavailable" : "Couldn't open gallery",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setNativeBusy(null);
    }
  };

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
          "rounded-3xl border-2 border-dashed p-6 sm:p-12 text-center transition-smooth bg-gradient-card shadow-card",
          dragOver ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-primary/60",
        )}
      >
        {!file ? (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-full bg-gradient-hero p-4 sm:p-5 shadow-glow">
              <UploadCloud className="size-9 sm:size-10 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg sm:text-2xl font-bold">{dropLabel}</h3>
              <p className="text-sm sm:text-base text-muted-foreground mt-1">
                {onNative ? "Snap a photo or pick a file from your device" : dropSublabel}
              </p>
            </div>

            {onNative ? (
              <div className="grid grid-cols-2 gap-2 w-full max-w-xs">
                <Button
                  variant="hero"
                  size="lg"
                  type="button"
                  className="w-full tap-target"
                  disabled={nativeBusy !== null}
                  onClick={() => handleNative("camera")}
                >
                  <Camera className="size-4" />
                  {nativeBusy === "camera" ? "Opening…" : "Take photo"}
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  type="button"
                  className="w-full tap-target"
                  disabled={nativeBusy !== null}
                  onClick={() => handleNative("gallery")}
                >
                  <ImagePlus className="size-4" />
                  {nativeBusy === "gallery" ? "Opening…" : "Gallery"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  className="col-span-2 text-muted-foreground"
                  onClick={() => inputRef.current?.click()}
                >
                  <FileText className="size-4" /> Browse PDFs & files
                </Button>
              </div>
            ) : (
              <Button
                variant="hero"
                size="lg"
                className="tap-target"
                onClick={() => inputRef.current?.click()}
                type="button"
              >
                Browse files
              </Button>
            )}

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
            <div className="flex items-center gap-3 sm:gap-4 w-full max-w-md p-3 sm:p-4 rounded-2xl bg-card shadow-soft">
              <div className="size-12 sm:size-14 rounded-xl bg-gradient-mint flex items-center justify-center shrink-0">
                {isImage ? (
                  <ImageIcon className="size-6 sm:size-7 text-accent-foreground" />
                ) : (
                  <FileText className="size-6 sm:size-7 text-accent-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="font-bold truncate text-sm sm:text-base">{file.name}</div>
                <div className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB · {isPdf ? "PDF document" : "Image"}
                </div>
              </div>
              {!isProcessing && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClear}
                  aria-label="Remove file"
                  className="tap-target"
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>

            {previewUrl && isImage && (
              <img
                src={previewUrl}
                alt="Uploaded preview"
                className="max-h-48 sm:max-h-56 rounded-2xl shadow-soft object-contain"
              />
            )}
            {isPdf && (
              <div className="text-sm text-muted-foreground">PDF ready for text extraction</div>
            )}

            {isProcessing && (
              <div className="w-full max-w-md flex flex-col items-center">
                <UploadingOwl label={progressLabel} />
                <Progress value={progress} className="h-3 w-full" />
                <div className="text-xs text-muted-foreground mt-2">
                  {progressLabel} · {progress}%
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

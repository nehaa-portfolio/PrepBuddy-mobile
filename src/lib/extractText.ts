// Extract text from PDFs and images. PDFs use pdfjs-dist; images use tesseract.js OCR.
import * as pdfjsLib from "pdfjs-dist";
// Vite-friendly worker import
// @ts-expect-error no types for ?url
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export type ProgressCb = (pct: number, label?: string) => void;

export async function extractTextFromPdf(file: File, onProgress?: ProgressCb): Promise<string> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const total = pdf.numPages;
  let out = "";
  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((it: any) => ("str" in it ? it.str : "")).join(" ");
    out += pageText + "\n\n";
    onProgress?.(Math.round((i / total) * 100), `Reading page ${i} of ${total}`);
  }
  return out.trim();
}

export async function extractTextFromImage(file: File, onProgress?: ProgressCb): Promise<string> {
  const { default: Tesseract } = await import("tesseract.js");
  const result = await Tesseract.recognize(file, "eng", {
    logger: (m: any) => {
      if (m.status === "recognizing text") {
        onProgress?.(Math.round((m.progress ?? 0) * 100), "Reading image text");
      } else if (m.status) {
        onProgress?.(5, m.status);
      }
    },
  });
  return (result.data.text ?? "").trim();
}

export async function extractText(file: File, onProgress?: ProgressCb): Promise<string> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return extractTextFromPdf(file, onProgress);
  }
  if (file.type.startsWith("image/")) {
    return extractTextFromImage(file, onProgress);
  }
  throw new Error("Unsupported file type. Please upload a PDF or image (JPG, PNG).");
}

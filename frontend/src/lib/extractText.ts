// Extract text from PDFs and images. PDFs use pdfjs-dist; images use tesseract.js OCR.
import * as pdfjsLib from "pdfjs-dist";
// @ts-ignore vite ?url import has no types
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

// Render PDF pages to JPEG data URLs so a vision model can read scanned PDFs.
export async function renderPdfToImages(
  file: File,
  onProgress?: ProgressCb,
  maxPages = 8,
): Promise<string[]> {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const total = Math.min(pdf.numPages, maxPages);
  const images: string[] = [];
  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
    images.push(canvas.toDataURL("image/jpeg", 0.8));
    onProgress?.(Math.round((i / total) * 100), `Snapshotting page ${i} of ${total}`);
  }
  return images;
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

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export interface PreparedDocument {
  text: string;
  images: string[]; // data URLs (jpeg/png) suitable for vision models
}

// Prepare a document for AI: extract text when possible, otherwise fall back to images
// so the model can read scanned PDFs or photos.
export async function prepareDocument(
  file: File,
  onProgress?: ProgressCb,
): Promise<PreparedDocument> {
  if (file.type.startsWith("image/")) {
    onProgress?.(20, "Reading image");
    const dataUrl = await fileToDataUrl(file);
    // Best-effort OCR for a quick preview, but vision model will see the image too.
    let text = "";
    try {
      text = await extractTextFromImage(file, onProgress);
    } catch {
      // ignore OCR failure — vision model will still read the image
    }
    onProgress?.(100, "Ready");
    return { text, images: [dataUrl] };
  }

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const text = await extractTextFromPdf(file, onProgress);
    // If embedded text is rich enough, skip image rendering.
    if (text.replace(/\s+/g, "").length >= 200) {
      return { text, images: [] };
    }
    onProgress?.(0, "Scanned PDF — capturing pages");
    const images = await renderPdfToImages(file, onProgress);
    return { text, images };
  }

  throw new Error("Unsupported file type. Please upload a PDF or image (JPG, PNG).");
}

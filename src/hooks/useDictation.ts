import { useCallback, useEffect, useRef, useState } from "react";

// Browser Speech Recognition (Web Speech API). Works in Chrome/Edge/Safari.
type SRConstructor = new () => SpeechRecognition;

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
}

function getSR(): SRConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as SRConstructor | null;
}

export function useDictation(onTranscript: (text: string) => void, lang = "en-US") {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognition | null>(null);
  const baseRef = useRef<string>("");
  const cbRef = useRef(onTranscript);
  cbRef.current = onTranscript;

  useEffect(() => {
    setSupported(Boolean(getSR()));
    return () => {
      try { recRef.current?.abort(); } catch { /* noop */ }
    };
  }, []);

  const start = useCallback((existing: string) => {
    const SR = getSR();
    if (!SR) {
      setSupported(false);
      return;
    }
    try { recRef.current?.abort(); } catch { /* noop */ }
    const rec = new SR();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    baseRef.current = existing ? existing.replace(/\s+$/, "") + " " : "";
    rec.onresult = (e: any) => {
      let finalText = "";
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + " ";
        else interim += r[0].transcript;
      }
      if (finalText) baseRef.current += finalText;
      cbRef.current((baseRef.current + interim).trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, [lang]);

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* noop */ }
    setListening(false);
  }, []);

  return { listening, supported, start, stop };
}
// Sound + speech feedback helpers.
// Uses Web Audio API for celebration chime and SpeechSynthesis for spoken feedback.
// No backend required.

import confetti from "canvas-confetti";

let audioCtx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playTone(freq: number, start: number, duration: number, type: OscillatorType = "triangle", gain = 0.18) {
  const ctx = getCtx();
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** Happy ascending arpeggio + confetti burst. */
export function celebrate() {
  // C major arpeggio: C5, E5, G5, C6
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => playTone(f, i * 0.09, 0.35, "triangle", 0.2));
  // Sparkle on top
  playTone(1568, 0.45, 0.25, "sine", 0.15);

  if (typeof window !== "undefined") {
    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#FFC93C", "#FF6B6B", "#4ECDC4", "#A78BFA", "#34D399"],
      scalar: 1.1,
    });
  }
}

/** Soft descending "aww" tone, gentle — not punishing. */
function sadTone() {
  playTone(392, 0, 0.25, "sine", 0.15);
  playTone(329.63, 0.18, 0.4, "sine", 0.15);
}

let voicesCache: SpeechSynthesisVoice[] = [];
function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  if (voicesCache.length) return voicesCache;
  voicesCache = window.speechSynthesis.getVoices();
  if (!voicesCache.length) {
    window.speechSynthesis.onvoiceschanged = () => {
      voicesCache = window.speechSynthesis.getVoices();
    };
  }
  return voicesCache;
}

function pickVoice(energetic: boolean): SpeechSynthesisVoice | undefined {
  const voices = loadVoices();
  if (!voices.length) return undefined;
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = en.length ? en : voices;
  if (energetic) {
    return (
      pool.find((v) => /female|samantha|zira|google us english|karen|tessa|aria/i.test(v.name)) ||
      pool[0]
    );
  }
  return pool.find((v) => /google|natural|samantha|aria/i.test(v.name)) || pool[0];
}

/** Speak a phrase. Cancels any current utterance unless append=true. */
export function speak(
  text: string,
  opts: { rate?: number; pitch?: number; volume?: number; energetic?: boolean; append?: boolean } = {},
) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  if (!opts.append) synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(opts.energetic ?? false);
  if (v) u.voice = v;
  u.rate = opts.rate ?? 1;
  u.pitch = opts.pitch ?? 1;
  u.volume = opts.volume ?? 1;
  synth.speak(u);
}

export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

/** Energetic encouragement for wrong answers. */
export function encourage() {
  sadTone();
  speak("I am sure you can do better!", { rate: 1.15, pitch: 1.3, energetic: true });
}

/** Soft, slow narration of the correct answer + a short explanation for wrong attempts. */
export function narrateCorrection(correctAnswer: string, explanation?: string) {
  sadTone();
  const intro = "Good try! The correct answer is";
  const expl = explanation ? ` Here's why. ${explanation}` : "";
  speak(`${intro} ${correctAnswer}.${expl}`, { rate: 0.82, pitch: 1.05, volume: 1 });
}

/** Read a question slowly for young learners (grade <= 5). */
export function readQuestionSlowly(prompt: string, options?: string[]) {
  let text = prompt;
  if (options && options.length) {
    const letters = ["A", "B", "C", "D", "E", "F"];
    text +=
      ". Your choices are: " +
      options.map((o, i) => `${letters[i]}. ${o}`).join(". ");
  }
  speak(text, { rate: 0.78, pitch: 1.05 });
}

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
  // Applause-like burst: layered noise via rapid clicks + cheerful "Yay!"
  playApplause();
  speak("Yay! Well done!", { rate: 1.1, pitch: 1.4, energetic: true });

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

/** Synthesised applause: white-noise bursts that fade out, mimicking clapping. */
function playApplause() {
  const ctx = getCtx();
  if (!ctx) return;
  const duration = 1.6;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    // Many random "claps" — noise with overall envelope
    const t = i / ctx.sampleRate;
    const env = Math.exp(-1.2 * t) * (0.6 + 0.4 * Math.sin(40 * t));
    data[i] = (Math.random() * 2 - 1) * env * 0.35;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2200;
  filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = 0.7;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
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

/** Speak a phrase. Cancels any current utterance unless append=true. Returns a promise that resolves when speech ends. */
export function speak(
  text: string,
  opts: { rate?: number; pitch?: number; volume?: number; energetic?: boolean; append?: boolean } = {},
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    const synth = window.speechSynthesis;
    if (!opts.append) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(opts.energetic ?? false);
    if (v) u.voice = v;
    u.rate = opts.rate ?? 1;
    u.pitch = opts.pitch ?? 1;
    u.volume = opts.volume ?? 1;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    synth.speak(u);
  });
}

export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

/** Gentle tone for wrong answers — no speech, narration comes from narrateCorrection. */
export function encourage() {
  sadTone();
}

/**
 * Teacher-style narration of the correct answer + explanation. Returns a Promise
 * that resolves when the speech ends so the UI can gate the Next button.
 * Uses natural human pace (~1.0) with subtle modulation via a two-part utterance.
 */
export async function narrateCorrection(correctAnswer: string, explanation?: string): Promise<void> {
  sadTone();
  // Part 1: warm intro + answer (slightly higher pitch, normal pace).
  await speak(`Good try! The correct answer is ${correctAnswer}.`, {
    rate: 1.0,
    pitch: 1.15,
    volume: 1,
  });
  // Part 2: explanation (a touch slower & lower for emphasis — teacher cadence).
  if (explanation && explanation.trim().length) {
    await speak(`Here's why. ${explanation}`, {
      rate: 0.95,
      pitch: 1.0,
      volume: 1,
      append: true,
    });
  }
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

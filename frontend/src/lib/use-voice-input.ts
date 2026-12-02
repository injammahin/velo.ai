"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceStatus = "idle" | "listening" | "transcribing";

const MAX_RECORD_MS = 20000; // hard stop
const SILENCE_STOP_MS = 1800; // stop after this much silence once speech was heard

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyWindow = Window & {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
  webkitAudioContext?: typeof AudioContext;
};

/** iPhone/iPad (incl. iPadOS that reports as Mac) or Safari: native Bangla STT is not available. */
function prefersRecorder(): boolean {
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const safari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/i.test(ua);
  return iOS || safari;
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac", "audio/ogg;codecs=opus"];
  return types.find((t) => MediaRecorder.isTypeSupported?.(t));
}

/**
 * Voice → text that works on every device:
 * - Chrome/Edge (Android, desktop): built-in speech recognition (fast, free).
 * - iPhone Safari, in-app browsers, or when built-in recognition fails:
 *   record audio and transcribe it on our server with Gemini.
 * Tap once to start, tap again to stop (also stops on silence / after 20s).
 */
export function useVoiceInput(onText: (text: string) => void) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [error, setError] = useState("");
  const forceRecorder = useRef(false);
  /** Live microphone loudness 0..1, updated every animation frame while listening. */
  const levelRef = useRef(0);
  const meterStopRef = useRef<(() => void) | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(
    () => () => {
      stopRef.current?.();
      meterStopRef.current?.();
    },
    []
  );

  const transcribe = useCallback(async (blob: Blob) => {
    setStatus("transcribing");
    try {
      const fd = new FormData();
      const ext = blob.type.includes("mp4") || blob.type.includes("aac") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
      fd.append("audio", blob, `voice.${ext}`);
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.text) {
        setError(data.error || "Couldn't understand the recording. Please try again or type below.");
      } else {
        onTextRef.current(String(data.text));
      }
    } catch {
      setError("Network problem while sending your voice. Please try again.");
    } finally {
      setStatus("idle");
    }
  }, []);

  const startRecorder = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice input isn't supported in this browser. Open the site in Safari or Chrome, or type below.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      const name = (e as DOMException)?.name;
      setError(
        name === "NotAllowedError"
          ? "Microphone permission is blocked. Allow the microphone for this site (Safari: aA → Website Settings → Microphone) and try again."
          : "Couldn't access the microphone. Please check it and try again."
      );
      return;
    }

    const mimeType = pickMimeType();
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);

    // Silence detection → auto stop
    const AC = window.AudioContext || (window as AnyWindow).webkitAudioContext;
    const ctx = AC ? new AC() : null;
    let raf = 0;
    if (ctx) {
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      let heard = false;
      let silentSince = performance.now();
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / buf.length);
        levelRef.current = Math.min(1, rms * 6);
        const now = performance.now();
        if (rms > 0.035) {
          heard = true;
          silentSince = now;
        } else if (heard && now - silentSince > SILENCE_STOP_MS) {
          stop();
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    const hardStop = setTimeout(() => stop(), MAX_RECORD_MS);
    let stopped = false;
    function stop() {
      if (stopped) return;
      stopped = true;
      clearTimeout(hardStop);
      cancelAnimationFrame(raf);
      if (recorder.state !== "inactive") recorder.stop();
    }

    recorder.onstop = () => {
      levelRef.current = 0;
      stream.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
      stopRef.current = null;
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || "audio/webm" });
      if (blob.size < 2000) {
        setStatus("idle");
        setError("We didn't hear anything. Tap the mic and speak a little louder.");
        return;
      }
      transcribe(blob);
    };

    stopRef.current = stop;
    recorder.start(250);
    setStatus("listening");
  }, [transcribe]);

  /** Visual-only mic meter used alongside built-in speech recognition. */
  const startMeter = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || (window as AnyWindow).webkitAudioContext;
      if (!AC) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      let raf = 0;
      const tick = () => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        levelRef.current = Math.min(1, Math.sqrt(sum / buf.length) * 6);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      meterStopRef.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
        levelRef.current = 0;
        meterStopRef.current = null;
      };
    } catch {
      /* visuals only — ignore */
    }
  }, []);

  const startNative = useCallback(
    (SR: any) => {
      const recognition = new SR();
      recognition.lang = "bn-BD";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      let gotResult = false;

      recognition.onresult = (event: any) => {
        gotResult = true;
        onTextRef.current(event.results[0][0].transcript);
      };
      recognition.onerror = (event: any) => {
        const code = event?.error as string;
        if (code === "not-allowed") {
          setError("Microphone permission is blocked. Allow it in your browser's site settings and try again.");
        } else if (code === "no-speech") {
          setError("We didn't hear anything. Tap the mic and try again.");
        } else {
          // language-not-supported, service-not-allowed, network, audio-capture…
          forceRecorder.current = true;
          setError("Switching to high-accuracy voice mode — tap the mic again.");
        }
      };
      recognition.onend = () => {
        meterStopRef.current?.();
        stopRef.current = null;
        setStatus("idle");
        if (!gotResult) return;
      };
      stopRef.current = () => recognition.stop();
      recognition.start();
      setStatus("listening");
      startMeter();
    },
    [startMeter]
  );

  const toggle = useCallback(() => {
    if (status === "listening") {
      stopRef.current?.();
      return;
    }
    if (status === "transcribing") return;
    setError("");
    const w = window as AnyWindow;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SR && !forceRecorder.current && !prefersRecorder()) {
      try {
        startNative(SR);
        return;
      } catch {
        forceRecorder.current = true;
      }
    }
    startRecorder();
  }, [status, startNative, startRecorder]);

  return { status, error, setError, toggle, levelRef };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

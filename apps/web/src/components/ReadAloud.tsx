import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useLocation } from "react-router";
import { useT } from "../lib/NavigatorContext";
import { collectSpeechBlocks, pickVoice, speechSupported, splitIntoChunks } from "../lib/readAloud";

type Status = "idle" | "reading" | "noVoice" | "failed";

/**
 * "Read aloud" button: reads the page's main content with a voice built into
 * the device. It never starts on its own. It stops when pressed again, on
 * Escape, when the page or language changes, and when the tab is closed.
 * Browsers without speech synthesis don't show the button at all.
 */
export function ReadAloud({ mainRef }: { mainRef: RefObject<HTMLElement | null> }) {
  const { t, lang } = useT();
  const { pathname, search } = useLocation();
  const [supported] = useState(speechSupported);
  const [status, setStatus] = useState<Status>("idle");
  // Each reading gets a number, so events from a reading that was stopped are ignored.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    if (speechSupported()) window.speechSynthesis.cancel();
    setStatus((s) => (s === "reading" ? "idle" : s));
  }, []);

  // Some browsers (Chrome) load their voice list after the page; asking early starts that.
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const noop = () => {};
    synth.addEventListener?.("voiceschanged", noop);
    return () => synth.removeEventListener?.("voiceschanged", noop);
  }, [supported]);

  // A new page, a new screener step or a new language: stop, and clear any message.
  useEffect(() => {
    stop();
    setStatus("idle");
  }, [pathname, search, lang, stop]);

  // Stop when the tab is closed or the button goes away.
  useEffect(() => {
    if (!supported) return;
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [supported, stop]);

  // Escape stops reading, from anywhere on the page.
  useEffect(() => {
    if (status !== "reading") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stop();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [status, stop]);

  const start = () => {
    const synth = window.speechSynthesis;
    const id = ++run.current;
    // Cancelling an idle engine right before speaking makes some Chrome versions drop the first piece.
    if (synth.speaking || synth.pending) synth.cancel();
    const voice = pickVoice(synth.getVoices(), lang);
    if (!voice) {
      setStatus("noVoice");
      return;
    }
    const chunks = mainRef.current ? splitIntoChunks(collectSpeechBlocks(mainRef.current)) : [];
    if (!chunks.length) {
      setStatus("idle");
      return;
    }
    setStatus("reading");
    // Every piece is queued now, inside the click, because some browsers (Safari)
    // only allow speech that starts from a tap or key press.
    try {
      queue(chunks, voice, id);
    } catch {
      // A browser that refuses the voice or the queue: stop cleanly rather than look stuck.
      run.current += 1;
      synth.cancel();
      setStatus("failed");
    }
  };

  const queue = (chunks: string[], voice: SpeechSynthesisVoice, id: number) => {
    const synth = window.speechSynthesis;
    chunks.forEach((text, i) => {
      const u = new window.SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang.replace(/_/g, "-");
      u.rate = 0.9; // a little slower than the default, which many older listeners find easier
      if (i === chunks.length - 1) {
        u.onend = () => {
          if (run.current === id) setStatus("idle");
        };
      }
      u.onerror = (e) => {
        if (run.current !== id) return;
        // "interrupted" and "canceled" come from stopping; anything else is a real failure.
        if (e.error === "interrupted" || e.error === "canceled") return;
        run.current += 1;
        synth.cancel();
        setStatus("failed");
      };
      synth.speak(u);
    });
  };

  if (!supported) return null;
  const reading = status === "reading";
  const message = status === "noVoice" ? t.readAloud.noVoice : status === "failed" ? t.readAloud.failed : "";

  return (
    <div className="no-print">
      <button
        type="button"
        onClick={reading ? stop : start}
        className={`min-h-11 rounded-md border px-3 font-semibold ${
          reading ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
        }`}
      >
        <span aria-hidden="true">{reading ? "■ " : "▶ "}</span>
        {reading ? t.readAloud.stop : t.readAloud.start}
      </button>
      <p role="status" className={message ? "mt-2 max-w-xs text-[0.95rem] text-ink" : "sr-only"}>
        {message}
      </p>
    </div>
  );
}

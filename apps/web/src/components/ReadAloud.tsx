import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useT } from "../lib/NavigatorContext";
import { collectSpeechBlocks, pickVoice, speechSupported, splitIntoChunks, type SpeechBlock } from "../lib/readAloud";
import { Icon } from "./Icon";

type Status = "idle" | "reading" | "noVoice" | "failed";

/** How long to wait for a browser that loads its voice list after the page (Chrome on Android). */
const VOICE_WAIT_MS = 1500;

/** The voice list, waiting briefly for it if the browser hasn't loaded it yet. */
function voicesSoon(synth: SpeechSynthesis): Promise<SpeechSynthesisVoice[]> {
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      window.clearTimeout(timer);
      synth.removeEventListener?.("voiceschanged", done);
      resolve(synth.getVoices());
    };
    const timer = window.setTimeout(done, VOICE_WAIT_MS);
    synth.addEventListener?.("voiceschanged", done);
  });
}

/**
 * "Read aloud" button: reads the page's main content with a voice built into
 * the device. It never starts on its own. It stops when pressed again, on
 * Escape, when the page or language changes, and when the tab is closed.
 * Browsers without speech synthesis don't show the button at all.
 *
 * `getRoots` gives the parts of the page to read, in order.
 */
export function ReadAloud({ getRoots }: { getRoots: () => Element[] }) {
  const { t, lang } = useT();
  const { pathname, hash } = useLocation();
  const [supported] = useState(speechSupported);
  const [status, setStatus] = useState<Status>("idle");
  // Each press gets a number, so events and timers from an earlier press are ignored.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    if (speechSupported()) window.speechSynthesis.cancel();
    setStatus((s) => (s === "reading" ? "idle" : s));
  }, []);

  // Asking for the voices early starts loading them in browsers that load them late.
  // If a "no voice" message is showing and a usable voice arrives, the message goes.
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const onVoices = () => setStatus((s) => (s === "noVoice" && pickVoice(synth.getVoices(), lang) ? "idle" : s));
    synth.addEventListener?.("voiceschanged", onVoices);
    return () => synth.removeEventListener?.("voiceschanged", onVoices);
  }, [supported, lang]);

  // A new page, a new screener step or a new language: stop, and clear any message.
  // The step (and the topic or state on "All programs") is the part of the address after the "#".
  useEffect(() => {
    stop();
    setStatus("idle");
  }, [pathname, hash, lang, stop]);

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

  /** Shows a message, clearing it first so a screen reader announces it again on every press. */
  const showMessage = (id: number, s: "noVoice" | "failed") => {
    setStatus("idle");
    window.setTimeout(() => {
      if (run.current === id) setStatus(s);
    }, 50);
  };

  const start = () => {
    const synth = window.speechSynthesis;
    const id = ++run.current;
    // Cancelling an idle engine right before speaking makes some Chrome versions drop the first piece.
    if (synth.speaking || synth.pending) synth.cancel();
    setStatus("idle");
    // Safari and Firefox have the voices at once, so speech starts inside the tap, as Safari
    // requires. Chrome may load them a moment later; it allows speech after a recent tap.
    const voices = synth.getVoices();
    if (voices.length) begin(id, voices);
    else void voicesSoon(synth).then((v) => run.current === id && begin(id, v));
  };

  const begin = (id: number, voices: SpeechSynthesisVoice[]) => {
    const synth = window.speechSynthesis;
    const pageVoice = pickVoice(voices, lang);
    if (!pageVoice) return showMessage(id, "noVoice");
    const chunks = splitIntoChunks(collectSpeechBlocks(getRoots()));
    if (!chunks.length) return;
    setStatus("reading");
    // Every piece is queued now, because some browsers (Safari) only allow
    // speech that starts from a tap or key press.
    try {
      queue(id, chunks, voices, pageVoice);
    } catch {
      // A browser that refuses the voice or the queue: stop cleanly rather than look stuck.
      run.current += 1;
      synth.cancel();
      showMessage(run.current, "failed");
    }
  };

  const queue = (id: number, chunks: SpeechBlock[], voices: SpeechSynthesisVoice[], pageVoice: SpeechSynthesisVoice) => {
    const synth = window.speechSynthesis;
    chunks.forEach((chunk, i) => {
      // Text marked as the other language (an official English program name on a Spanish
      // page) gets a voice for that language when the device has one.
      const voice = (chunk.lang && chunk.lang !== lang && pickVoice(voices, chunk.lang)) || pageVoice;
      const u = new window.SpeechSynthesisUtterance(chunk.text);
      u.voice = voice;
      u.lang = voice.lang.replace(/_/g, "-");
      u.rate = 0.9; // a little slower than the default, which many older listeners find easier
      if (i === chunks.length - 1) {
        u.onend = () => {
          if (run.current === id) setStatus("idle");
        };
      }
      u.onerror = (e) => {
        // Our own stops change the run number first, so their events are ignored here.
        if (run.current !== id) return;
        run.current += 1;
        // "interrupted" or "canceled" here means the browser or phone stopped it (a call,
        // an alarm, the screen locking): go back to "Read aloud" without a message.
        if (e.error === "interrupted" || e.error === "canceled") {
          setStatus("idle");
          return;
        }
        synth.cancel();
        showMessage(run.current, "failed");
      };
      synth.speak(u);
    });
  };

  if (!supported) return null;
  const reading = status === "reading";
  const message = status === "noVoice" ? t.readAloud.noVoice : status === "failed" ? t.readAloud.failed : "";

  return (
    <div className="no-print contents sm:block">
      <button
        type="button"
        onClick={reading ? stop : start}
        className={`inline-flex min-h-11 grow items-center justify-center gap-[0.25em] rounded-md border px-2 font-semibold sm:pr-3 ${
          reading ? "border-brand bg-brand text-brand-ink" : "border-line bg-surface text-ink"
        }`}
      >
        <Icon name={reading ? "stop" : "speaker"} />
        <span>{reading ? t.readAloud.stop : t.readAloud.start}</span>
      </button>
      <p role="status" className={message ? "basis-full text-[0.95rem] text-ink sm:mt-2 sm:max-w-xs" : "sr-only"}>
        {message}
      </p>
    </div>
  );
}

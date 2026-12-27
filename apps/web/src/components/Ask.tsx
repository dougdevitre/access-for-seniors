import { useT } from "../lib/NavigatorContext";

/** A question in bold letters, so that people find their own case at a glance, and then what to do. */
export function Ask({ words: [question, answer] }: { words: string[] }) {
  return (
    <p>
      <strong>{question}</strong> <Words text={answer!} />
    </p>
  );
}

/** What to look for on the Eldercare Locator's website, which is only in English. */
const ON_ENGLISH_SITE = /(Filter By Service Type|Elder Abuse Prevention|Adult Protective Services|Expand)/;

/** Marks these words as English in a Spanish sentence, so that "Read aloud" and screen readers say them that way. */
export function Words({ text }: { text: string }) {
  const { lang } = useT();
  if (lang === "en") return text;
  return text.split(ON_ENGLISH_SITE).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="en">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

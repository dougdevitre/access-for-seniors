import { useT } from "../lib/NavigatorContext";

/** A question in bold letters, so that people find their own case at a glance, and then what to do. */
export function Ask({ words: [question, answer] }: { words: string[] }) {
  // The key makes a new paragraph when the language changes. After the browser itself has translated the page
  // (src/test/translatePage.ts), React can't take out the pieces of text that <Words> leaves between its marks.
  return (
    <p key={question}>
      <strong>{question}</strong> <Words text={answer!} />
    </p>
  );
}

/** What to look for on the Eldercare Locator's website, which is only in English. */
const ON_ENGLISH_SITE = /(Filter By Service Type|Elder Abuse Prevention|Protective|Abuse|Expand)/;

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

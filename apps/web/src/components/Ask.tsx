/** A question in bold letters, so that people find their own case at a glance, and then what to do. */
export function Ask({ words: [question, answer] }: { words: string[] }) {
  return (
    <p>
      <strong>{question}</strong> {answer}
    </p>
  );
}

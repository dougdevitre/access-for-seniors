import type { ReactNode } from "react";
import { useT } from "../lib/NavigatorContext";

interface Props {
  href: string;
  /** The language of the other page, when it isn't the reader's. */
  hrefLang?: string;
  className?: string;
  children: ReactNode;
}

/** A link to another site. It opens in a new tab, and says so to people who use a screen reader. */
export function NewTabLink({ children, ...link }: Props) {
  const { t } = useT();
  return (
    <a {...link} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> {t.contact.newTab}</span>
    </a>
  );
}

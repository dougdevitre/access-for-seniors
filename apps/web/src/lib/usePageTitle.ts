import { useEffect } from "react";
import { useT } from "./NavigatorContext";

/** Sets a unique, descriptive document title per page (WCAG 2.4.2). */
export function usePageTitle(title: string): void {
  const { t } = useT();
  useEffect(() => {
    document.title = `${title} — ${t.pageTitleSuffix}`;
  }, [title, t]);
}

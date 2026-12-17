import { useEffect } from "react";

/** Sets a unique, descriptive document title per page (WCAG 2.4.2). */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} — Access for Seniors`;
  }, [title]);
}

/**
 * Browsers don't print the contents of a closed <details>, whatever the CSS says.
 * Open every closed one just before printing (so "What to have ready" lands in the
 * printed help plan) and close the same ones again afterwards.
 */
export function installPrintDetails(win: Window = window): () => void {
  let opened: HTMLDetailsElement[] = [];
  const before = () => {
    opened = [...win.document.querySelectorAll<HTMLDetailsElement>("details:not([open])")];
    opened.forEach((d) => (d.open = true));
  };
  const after = () => {
    opened.forEach((d) => (d.open = false));
    opened = [];
  };
  win.addEventListener("beforeprint", before);
  win.addEventListener("afterprint", after);
  return () => {
    win.removeEventListener("beforeprint", before);
    win.removeEventListener("afterprint", after);
  };
}

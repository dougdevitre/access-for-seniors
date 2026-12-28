import type { ReactNode } from "react";

/**
 * Small line drawings, made for this site. Each one goes next to words that say the same thing, never
 * in place of them, so screen readers skip it and nothing is lost if someone doesn't know the symbol.
 * One path each, on a 24 by 24 grid, drawn in the color of the words around it.
 */
export const DRAWINGS = {
  alert: "M12 4 2.5 20h19zM12 10v4.5M12 17.2h.01",
  arrow: "M4 12h16M13.5 5.5 20 12l-6.5 6.5",
  back: "M20 12H4M10.5 5.5 4 12l6.5 6.5",
  bolt: "M13.5 3 5 13.5h6L10 21l8.5-10.5h-6z",
  building: "M5 21V3.5h14V21M3 21h18M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4.5h4V21",
  car: "M5 16.5H3V12l2.5-5.5H14l4 5.5h3v4.5h-2M9 16.5h6M3 12h15M5 16.5a2 2 0 1 0 4 0 2 2 0 0 0-4 0M15 16.5a2 2 0 1 0 4 0 2 2 0 0 0-4 0",
  card: "M3 5.5h18v13H3zM3 10h18M7 14.5h4",
  chat: "M3.5 5h17v11.5H11L6.5 20.5v-4h-3z",
  clipboard: "M8 5H5v16h14V5h-3M8 3h8v4H8zM8.5 12h7M8.5 16h4.5",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5.5l3.5 2",
  close: "M5.5 5.5l13 13M18.5 5.5l-13 13",
  down: "M5 8.5l7 7 7-7",
  dollar: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M14.8 9.2C14.3 8.3 13.3 8 12 8c-1.6 0-2.8.7-2.8 2 0 2.8 5.8 1.4 5.8 4.1 0 1.3-1.3 2-3 2-1.4 0-2.5-.5-3-1.4M12 6.5V8M12 16.1v1.4",
  external: "M10 5H4.5v14.5H19V14M14 4h6v6M20 4l-9 9",
  eye: "M2.5 12C5 7.6 8.2 5.5 12 5.5s7 2.1 9.5 6.5c-2.5 4.4-5.7 6.5-9.5 6.5S5 16.4 2.5 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6",
  folder: "M3 5.5h6.5l2 3H21v11H3z",
  food: "M7 3v18M4 3v4.5a3 3 0 0 0 6 0V3M17.5 21V3C15 4.5 14 8 14 12.5h3.5",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M3 12h18M12 3c-4.8 5-4.8 13 0 18M12 3c4.8 5 4.8 13 0 18",
  heart: "M12 20.5 4.4 13A4.9 4.9 0 0 1 12 6.8 4.9 4.9 0 0 1 19.6 13z",
  home: "M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8M10 20v-5.5h4V20",
  homeHelp: "M3 11.5 12 4l9 7.5M5.5 9.8V20h13V9.8M12 17.2l-2.7-2.7a1.8 1.8 0 0 1 2.7-2.3 1.8 1.8 0 0 1 2.7 2.3z",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5.5M12 7.5h.01",
  list: "M9 6h11.5M9 12h11.5M9 18h11.5M4 6h.01M4 12h.01M4 18h.01",
  menu: "M3.5 6h17M3.5 12h17M3.5 18h17",
  no: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M5.7 5.7l12.6 12.6",
  page: "M5.5 3H14l4.5 4.5V21h-13zM14 3v4.5h4.5M9 12.5h6M9 16.5h6",
  people: "M8.5 4a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8M2 20c.2-4.2 2.6-6 6.5-6s6.3 1.8 6.5 6M15.5 4.3a3.4 3.4 0 0 1 0 6.3M18 14.6c2.6.8 3.9 2.6 4 5.4",
  phone: "M6.3 3.6 9.4 3l1.8 4.9L8.7 10c1.2 2.4 2.9 4.1 5.3 5.3l2.1-2.5 4.9 1.8-.6 3.1c-.4 2-1.9 3.1-3.9 2.8C9.6 19.4 4.6 14.4 3.5 7.5c-.3-2 .8-3.5 2.8-3.9z",
  pill: "M5 19a4.6 4.6 0 0 1 0-6.5L12.5 5A4.6 4.6 0 0 1 19 11.5L11.5 19A4.6 4.6 0 0 1 5 19zM8.8 8.8l6.4 6.4",
  pin: "M12 21.5C7.4 16.9 5 13.3 5 10a7 7 0 0 1 14 0c0 3.3-2.4 6.9-7 11.5zM12 7.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2",
  print: "M7 8V3h10v5M7 17H3V8h18v9h-4M7 13.5h10V21H7z",
  question: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M9.3 9.5c.2-1.5 1.2-2.3 2.7-2.3s2.7.9 2.7 2.3c0 1.9-2.7 2-2.7 4.2M12 16.7h.01",
  search: "M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15.6 15.6 21 21",
  shield: "M12 3 4.5 5.8v5.7c0 4.6 2.8 7.9 7.5 9.5 4.7-1.6 7.5-4.9 7.5-9.5V5.8z",
  speaker: "M3.5 9.5h4L12.5 5v14l-5-4.5h-4zM16 9.2c1.4 1.7 1.4 3.9 0 5.6M18.8 6.5c3 3.3 3 7.7 0 11",
  stop: "M6 6h12v12H6z",
  trash: "M4 7h16M9 7V3.5h6V7M6 7l1 14h10l1-14M10 11v6M14 11v6",
} as const;

export type IconName = keyof typeof DRAWINGS;

/**
 * Sized in "em", so it grows with the words when someone picks a larger text size. The width and height are for
 * phones too old to read that size from the style sheet: without them, a drawing would fill their whole screen.
 */
export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-[1.25em] shrink-0 ${className}`}
    >
      <path d={DRAWINGS[name]} />
    </svg>
  );
}

/**
 * A drawing and the words it goes with, lined up on the first line of the words. With large text on a small
 * phone, the words go under the drawing when the longest one doesn't fit beside it.
 */
export function WithIcon({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-wrap items-start gap-x-[0.5em]">
      {/* Half the line height less half the drawing: the middle of the first line. */}
      <Icon name={icon} className="mt-[calc(0.5lh-0.625em)]" />
      <span className="max-w-full flex-1">{children}</span>
    </span>
  );
}

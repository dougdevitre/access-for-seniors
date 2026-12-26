import { DRAWINGS, type IconName } from "../components/Icon";

/** The names of the drawings (SVG icons) inside an element, in page order. One that isn't in Icon.tsx comes out as undefined. */
export function drawingsIn(element: ParentNode): (IconName | undefined)[] {
  return [...element.querySelectorAll("svg")].map((svg) => {
    const d = svg.querySelector("path")?.getAttribute("d");
    return (Object.keys(DRAWINGS) as IconName[]).find((name) => DRAWINGS[name] === d);
  });
}

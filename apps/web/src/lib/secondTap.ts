import { useEffect } from "react";

/**
 * Some people tap everything twice, and a shaky hand can too. The second tap would undo the first one, like a tick that
 * goes away again, or press what has just moved under the finger: a button of the next question, a number to call.
 * So it doesn't count if it comes within half a second, the time that computers allow for a double click, on the same
 * thing or near it: 100px is about 1.5 cm on a phone, and less than from one link to the next in the menu on a computer.
 * If the first tap opened a page or a question, the wait is 0.7 seconds: nobody has read what is under the finger yet.
 *
 * A press farther away always counts. After a choice, 50px is far enough: nothing moves then, and some people do tick
 * several boxes quickly. The wait doesn't start again when a second tap misses everything, or is on a number to call or
 * text. So someone who keeps tapping fast on 911 gets through after that half second (or 0.7).
 *
 * 911 and 988 in the red bar don't wait at all after a tap beside the bar, such as on the site's name right below it. The
 * bar has to have been in the same place then, so that nothing has moved under the finger.
 */
export function useSkipSecondTap() {
  useEffect(() => {
    let last = { at: -Infinity, x: 0, y: 0, on: null as Element | null, page: "", barAt: 0 };
    const skipSecondTap = (e: MouseEvent) => {
      // The words of a choice are left out: the browser follows a tap on them with a click on the box beside them.
      const on = (e.target as Element).closest("a, button, summary, [type=checkbox], [type=radio]");
      // A press from a keyboard or a helper app can come without a place on the screen: 0, 0.
      const near = e.clientX + e.clientY > 0 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < (last.on?.matches("input") ? 50 : 100);
      const bar = document.querySelector(".crisis-bar")!;
      const barAt = bar.getBoundingClientRect().top;
      const aimed = bar.contains(on) && !bar.contains(last.on) && barAt === last.barAt;
      const again = !aimed && e.timeStamp - last.at < (last.page === location.href ? 500 : 700) && (near || (on !== null && on === last.on));
      if (again) {
        e.preventDefault();
        e.stopPropagation();
      }
      // A list to choose from opens on "mousedown", before the click.
      if (e.type !== "click") return;
      // The next tap is measured from this one, unless this one missed, or was a second tap on a number to call or text.
      // A press without a place is far from all others. Its 0, 0 would be the top left corner, next to 911 in the red bar.
      if (on && !(again && on.matches('[href^="tel:"], [href^="sms:"]'))) last = { at: e.timeStamp, x: e.clientX || -999, y: e.clientY, on, page: location.href, barAt };
    };
    // A key held down presses a button again and again.
    const skipRepeat = (e: KeyboardEvent) => {
      if (e.repeat && e.key === "Enter") e.preventDefault();
    };
    document.addEventListener("mousedown", skipSecondTap, true);
    document.addEventListener("click", skipSecondTap, true);
    document.addEventListener("keydown", skipRepeat, true);
    return () => {
      document.removeEventListener("mousedown", skipSecondTap, true);
      document.removeEventListener("click", skipSecondTap, true);
      document.removeEventListener("keydown", skipRepeat, true);
    };
  }, []);
}

/**
 * A test presses things faster than a person, and the site takes two quick presses as one (src/lib/secondTap.ts).
 * So in every test, each press comes a second after the one before it, unless the test sets another pause.
 */
export const pace = { pause: 1000 };

let now = 0;
const times = new WeakMap<Event, number>();
Object.defineProperty(Event.prototype, "timeStamp", {
  configurable: true,
  get(this: Event) {
    if (!times.has(this)) times.set(this, (now += this.type === "click" || this.type === "mousedown" ? pace.pause : 0));
    return times.get(this)!;
  },
});

import { afterEach, describe, expect, it } from "vitest";
import { installPrintDetails } from "./printDetails";

describe("installPrintDetails", () => {
  let uninstall = () => {};
  afterEach(() => {
    uninstall();
    document.body.innerHTML = "";
  });

  it("opens closed <details> for printing and restores them afterwards", () => {
    document.body.innerHTML = `<details id="a"><summary>A</summary>x</details><details id="b" open><summary>B</summary>y</details>`;
    uninstall = installPrintDetails(window);
    const a = document.getElementById("a") as HTMLDetailsElement;
    const b = document.getElementById("b") as HTMLDetailsElement;

    window.dispatchEvent(new Event("beforeprint"));
    expect(a.open).toBe(true);
    expect(b.open).toBe(true);

    window.dispatchEvent(new Event("afterprint"));
    expect(a.open).toBe(false);
    expect(b.open).toBe(true); // was already open: left as the user had it
  });
});

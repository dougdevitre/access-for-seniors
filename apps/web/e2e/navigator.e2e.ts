import { devices, expect, test } from "@playwright/test";
import { axeViolations, MISSOURI_ANSWERS, PAGES, seed, type Lang } from "./helpers";

const LANGS: Lang[] = ["en", "es"];

test.describe("crisis bar on phones", () => {
  for (const device of ["iPhone SE", "Pixel 5", "iPhone 13"] as const) {
    for (const lang of LANGS) {
      test(`stays on one row: ${device}, ${lang}`, async ({ browser }) => {
        const { defaultBrowserType: _ignored, ...descriptor } = devices[device];
        const context = await browser.newContext(descriptor);
        const page = await context.newPage();
        await seed(page, { lang });
        await page.goto("/");
        const bar = page.locator(".crisis-bar");
        const links = bar.getByRole("link");
        await expect(links).toHaveCount(3);
        const tops = await links.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
        expect(new Set(tops).size, `links on different rows: ${tops.join(", ")}`).toBe(1);
        // Every crisis link stays a comfortable tap target.
        for (const box of await links.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) {
          expect(box).toBeGreaterThanOrEqual(44);
        }
        await context.close();
      });
    }
  }
});

test.describe("reflow: 320px wide with the largest text", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const lang of LANGS) {
    for (const { path, answers } of PAGES) {
      test(`${lang} ${path} has no sideways scrolling`, async ({ page }) => {
        await seed(page, { lang, textSize: "larger", answers });
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          const wide = [...document.querySelectorAll<HTMLElement>("body *")]
            .filter((e) => e.getBoundingClientRect().right > doc.clientWidth + 1)
            .slice(0, 5)
            .map((e) => `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}.${[...e.classList].slice(0, 3).join(".")}`);
          return { scroll: doc.scrollWidth, client: doc.clientWidth, wide };
        });
        expect(overflow.scroll, `too wide: ${overflow.wide.join(" | ")}`).toBeLessThanOrEqual(overflow.client);
      });
    }
  }
});

test.describe("axe in a real browser, color contrast included", () => {
  for (const highContrast of [false, true]) {
    for (const lang of LANGS) {
      for (const { path, answers } of PAGES) {
        test(`${highContrast ? "high contrast" : "default"} ${lang} ${path}`, async ({ page }) => {
          await seed(page, { lang, highContrast, answers });
          await page.goto(path);
          await expect(page.locator("main h1").first()).toBeVisible();
          expect(await axeViolations(page)).toEqual([]);
        });
      }
    }
  }
});

test.describe("keyboard", () => {
  for (const highContrast of [false, true]) {
    test(`focus ring is white on the red crisis bar (${highContrast ? "high contrast" : "default"})`, async ({ page }) => {
      await seed(page, { highContrast });
      await page.goto("/");
      await page.keyboard.press("Tab"); // skip link
      await page.keyboard.press("Tab"); // first crisis link
      const focused = page.locator(".crisis-bar a:focus-visible");
      await expect(focused).toHaveCount(1);
      await expect(focused).toHaveCSS("outline-color", "rgb(255, 255, 255)");
      await expect(focused).toHaveCSS("outline-style", "solid");
    });
  }

  test("the skip link moves focus to the main content", async ({ page }) => {
    await seed(page);
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to main content/i });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
    const active = await page.evaluate(() => document.activeElement?.closest("main")?.id ?? document.activeElement?.id);
    expect(active).toBe("main");
  });
});

test.describe("printing the help plan", () => {
  test("hides the site chrome and prints 'What to have ready'", async ({ page }) => {
    await seed(page, { answers: MISSOURI_ANSWERS });
    await page.goto("/results");
    const details = page.locator("main details");
    expect(await details.count()).toBeGreaterThan(0);
    await expect(details.first()).not.toHaveAttribute("open", "");

    await page.emulateMedia({ media: "print" });
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await expect(page.locator(".crisis-bar")).toBeHidden();
    await expect(page.getByRole("navigation").first()).toBeHidden();
    for (const d of await details.all()) {
      await expect(d).toHaveAttribute("open", "");
      await expect(d.locator("li").first()).toBeVisible();
    }

    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await page.emulateMedia({ media: "screen" });
    await expect(details.first()).not.toHaveAttribute("open", "");
  });
});

test("deep links load straight into the app (SPA fallback)", async ({ page }) => {
  await seed(page, { answers: MISSOURI_ANSWERS });
  for (const path of ["/results", "/programs?need=food", "/help-now", "/about"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("main h1").first()).toBeVisible();
  }
});

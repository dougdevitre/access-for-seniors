import { devices, expect, type Locator, type Page } from "@playwright/test";
import { axeViolations, MISSOURI_ANSWERS, openTopics, PAGES, pause, press, ROUTES, seed, sideways, tapTwice, test, type Lang } from "./helpers";

const LANGS: Lang[] = ["en", "es"];

test.describe("crisis bar on phones", () => {
  // Fonts differ by device: system-ui is San Francisco on iPhones, Roboto on Android, and a
  // wider fallback on some Linux machines (including CI). On a 320px-wide iPhone SE the bar may
  // take a second row with a wide font; on wider phones it must stay on one row. Either way
  // every link must be fully on screen and a comfortable tap target.
  const MAX_ROWS = { "iPhone SE": 2, "Pixel 5": 1, "iPhone 13": 1 } as const;
  for (const device of Object.keys(MAX_ROWS) as (keyof typeof MAX_ROWS)[]) {
    for (const lang of LANGS) {
      test(`fits: ${device}, ${lang}`, async ({ browser }) => {
        const { defaultBrowserType: _ignored, ...descriptor } = devices[device];
        const context = await browser.newContext(descriptor);
        const page = await context.newPage();
        await seed(page, { lang });
        await page.goto("/");
        const links = page.locator(".crisis-bar").getByRole("link");
        await expect(links).toHaveCount(3);
        const boxes = await links.evaluateAll((els) =>
          els.map((e) => {
            const r = e.getBoundingClientRect();
            return { top: Math.round(r.top), left: r.left, right: r.right, height: r.height };
          }),
        );
        const width = await page.evaluate(() => document.documentElement.clientWidth);
        const rows = new Set(boxes.map((b) => b.top)).size;
        expect(rows, `rows at ${boxes.map((b) => b.top).join(", ")}`).toBeLessThanOrEqual(MAX_ROWS[device]);
        for (const b of boxes) {
          expect(b.left).toBeGreaterThanOrEqual(0);
          expect(b.right).toBeLessThanOrEqual(width);
          expect(b.height).toBeGreaterThanOrEqual(44);
        }
        await context.close();
      });
    }
  }
});

for (const lang of LANGS) {
  test(`the home page shows both ways to get help without scrolling (${lang})`, async ({ page }) => {
    await seed(page, { lang });
    // The Spanish words are longer. In a wide font, as on some Linux machines, the number needs a slightly bigger phone.
    for (const [width, height] of lang === "en" ? [[390, 664]] : [[412, 732]]) {
      await page.setViewportSize({ width: width!, height: height! });
      await page.goto("/");
      await expect(page.locator('main a[href="/find-help"]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('main a[href="tel:18006771116"]')).toBeInViewport({ ratio: 1 });
    }
  });

  test(`the danger question shows both answers without scrolling (${lang})`, async ({ page }) => {
    for (const [width, height, textSize] of [[390, 664, "normal"], [375, 553, "normal"], [360, 640, "large"], [412, 732, "larger"], [320, 568, "large"], [375, 553, "larger"], [360, 560, "larger"], [320, 504, "large"], [667, 375, "larger"]] as const) {
      await page.setViewportSize({ width, height });
      await seed(page, { lang, textSize });
      await page.goto("/");
      await page.locator('main a[href="/find-help"]').first().click();
      await expect(page).toHaveURL(/\/find-help$/);
      await expect(page.locator("main h1")).toBeFocused();
      await expect(page.locator("main label").first(), `${width} by ${height}, ${textSize} text`).toBeInViewport({ ratio: 0.5 });
      // With only "Yes, someone may be in danger" on the screen, it is not clear that there is a "No".
      await expect(page.locator("main label").nth(1), `the second one, ${width} by ${height}, ${textSize} text`).toBeInViewport({ ratio: 0.7 });
    }

    // A phone of 360 by 640 with the browser's zoom at 200 %: the question grows too, and stays larger than the words under it.
    await page.setViewportSize({ width: 180, height: 320 });
    await seed(page, { lang, textSize: "larger" });
    await page.goto("/find-help");
    const size = (selector: string) => page.locator(selector).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(await size("main h1")).toBeGreaterThan(await size("#danger-hint"));

    // Opened by its address, or loaded again, the page stays at its top, with 911 and 988. The answer shows there too.
    await page.setViewportSize({ width: 390, height: 664 });
    await seed(page, { lang });
    for (const open of [() => page.goto("/find-help"), () => page.reload()]) {
      await open();
      await expect(page.locator("main label .font-semibold").first()).toBeInViewport({ ratio: 0.9 });
      await expect(page.locator('.crisis-bar a[href="tel:911"]')).toBeInViewport({ ratio: 1 });
    }
  });

  test(`on a computer or a tablet, it leaves 911 and 988 on the screen (${lang})`, async ({ page }) => {
    for (const [width, height, textSize] of lang === "en" ? ([[1280, 593, "large"], [1024, 698, "large"]] as const) : ([[1280, 593, "normal"], [1366, 641, "large"]] as const)) {
      await page.setViewportSize({ width, height });
      await seed(page, { lang, textSize });
      await page.goto("/");
      await page.locator('main a[href="/find-help"]').first().click();
      await expect(page.locator("main h1")).toBeFocused();
      for (const number of ["911", "988"]) await expect(page.locator(`.crisis-bar a[href="tel:${number}"]`), `${width} by ${height}, ${textSize} text`).toBeInViewport({ ratio: 1 });
      await expect(page.locator("main label").first(), `${width} by ${height}, ${textSize} text`).toBeInViewport({ ratio: 0.5 });
    }
  });

  test(`in a low window on a computer, it moves up, so that an answer shows (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 480 });
    await seed(page, { lang, textSize: lang === "en" ? "large" : "normal" });
    await page.goto("/");
    await page.locator('main a[href="/find-help"]').first().click();
    await expect(page.locator("main label").first()).toBeInViewport({ ratio: 0.5 });
  });

  test(`"Urgent help", opened from the red bar, shows the big button for 911 without scrolling (${lang})`, async ({ page }) => {
    await seed(page, { lang });
    for (const [width, height] of [[390, 664], [375, 553], [320, 568]] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await press(page.locator('.crisis-bar a[href="/help-now"]'));
      await expect(page.locator("main h1")).toBeFocused();
      await expect(page.locator('main a[href="tel:911"]').first(), `${width} by ${height}`).toBeInViewport({ ratio: 1 });
    }
  });

  test(`a "yes" to it shows a number to call without scrolling, on the button or in the red bar (${lang})`, async ({ page }) => {
    for (const [width, height, textSize] of [[390, 664, "normal"], [375, 553, "normal"], [320, 568, lang === "es" ? "large" : "larger"]] as const) {
      await page.setViewportSize({ width, height });
      await seed(page, { lang, textSize });
      await page.goto("/find-help");
      await page.locator("main label").first().click();
      await press(page.locator('main button[type="submit"]'));
      await expect(page).toHaveURL(/\/help-now$/);
      await expect(page.locator("main h1")).toBeFocused();
      const inSight = await page.locator('a[href="tel:911"]').evaluateAll((all) =>
        all.filter((e) => e.getBoundingClientRect().top >= 0 && e.getBoundingClientRect().bottom <= innerHeight).length,
      );
      expect(inSight, `${width} by ${height}, ${textSize} text`).toBeGreaterThan(0);
    }
    // With text this large, the red bar has scrolled away by the time the heading is in view. Then it has to be the button.
    await expect(page.locator('main a[href="tel:911"]').first()).toBeInViewport({ ratio: 0.9 });
  });
}

test.describe("the menu on phones", () => {
  const phone = (device: "iPhone SE" | "Pixel 5" | "iPhone 13") => {
    const { defaultBrowserType: _ignored, ...descriptor } = devices[device];
    return descriptor;
  };
  const menu = (page: Page) => {
    const nav = page.getByRole("navigation", { name: /^(Main|Principal)$/ });
    return {
      button: nav.getByRole("button", { name: /^Men[uú]$/ }),
      close: nav.getByRole("button", { name: /^(Close menu|Cerrar el menú)$/ }),
      list: page.locator("#main-menu"),
      links: page.locator("#main-menu a"),
    };
  };
  const tap = async (target: Locator) => {
    await pause(target.page());
    await target.tap();
  };
  const expectClosed = async (page: Page) => {
    const { button, close, list } = menu(page);
    await expect(list).toBeHidden();
    await expect(close).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
  };

  for (const device of ["iPhone SE", "Pixel 5", "iPhone 13"] as const) {
    test.describe(device, () => {
      test.use(phone(device));
      for (const lang of LANGS) {
        test(`is one big button that opens a list that fits (${lang})`, async ({ page }) => {
          await seed(page, { lang });
          await page.goto("/about");
          const { button, close, list, links } = menu(page);
          await expectClosed(page);
          await expect(button).toBeInViewport({ ratio: 1 });
          expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);

          await button.tap();
          await expect(list).toBeVisible();
          await expect(links).toHaveCount(7);
          const width = await page.evaluate(() => document.documentElement.clientWidth);
          for (const link of await links.all()) {
            const box = (await link.boundingBox())!;
            expect(box.height, await link.innerText()).toBeGreaterThanOrEqual(48);
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            // The drawing has its full size beside the words, even when they take several lines.
            const drawing = (await link.locator("svg").boundingBox())!;
            expect(drawing.width).toBeGreaterThanOrEqual(20);
            expect(drawing.height).toBeCloseTo(drawing.width, 0);
          }
          expect(await sideways(page)).toEqual({ by: 0, wide: [] });
          expect(await axeViolations(page)).toEqual([]);
          // Opening the menu moves nothing above it: 911 and 988 are where they were.
          for (const number of ["911", "988"]) await expect(page.locator(`.crisis-bar a[href="tel:${number}"]`)).toBeInViewport({ ratio: 1 });

          // From the bottom of the list, one tap closes it and brings the button back on screen.
          await close.scrollIntoViewIfNeeded();
          expect((await close.boundingBox())!.height).toBeGreaterThanOrEqual(48);
          await tap(close);
          await expectClosed(page);
          await expect(button).toBeFocused();
          await expect(button).toBeInViewport({ ratio: 1 });
        });
      }
    });
  }

  test.describe("whichever phone it is", () => {
    test.use(phone("iPhone SE"));

    test("opens a page, closes, and starts at the page's heading", async ({ page }) => {
      await seed(page, { textSize: "larger" }); // so that the heading is below the first screen until the page moves
      await page.goto("/");
      const { button, links } = menu(page);
      await tap(button);
      await tap(links.filter({ hasText: "How to clear your answers" }));
      await expect(page).toHaveURL(/\/trust\/clear$/);
      await expectClosed(page);
      const h1 = page.getByRole("heading", { level: 1, name: "How to clear your answers" });
      await expect(h1).toBeFocused();
      // Not all of it: when the browser scrolls it to the edge of the screen, part of a pixel can be left out.
      await expect(h1).toBeInViewport({ ratio: 0.9 });

      // The page that is already open: the menu closes and the focus goes to its heading again.
      await tap(button);
      await tap(links.filter({ hasText: "How to clear your answers" }));
      await expectClosed(page);
      await expect(h1).toBeFocused();
      await expect(h1).toBeInViewport({ ratio: 0.9 });

      // Back closes it too.
      await tap(button);
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
      await expectClosed(page);
    });

    test("closes when a saved link opens a step of the page that is already open", async ({ page }) => {
      await seed(page);
      await page.goto("/find-help");
      const { button, list } = menu(page);
      await tap(button);
      await expect(list).toBeVisible();
      await page.goto("/find-help#step=needs");
      await expect(page.locator("main h1")).toBeFocused();
      await expectClosed(page);
    });

    test("takes a double tap as one tap, whatever is under the finger by the second one", async ({ page }) => {
      await seed(page);
      const { button, list } = menu(page);
      await page.goto("/about");
      expect(await tapTwice(button)).toBe("Menu");
      await expect(list).toBeVisible();

      // From the menu to a page: the second tap doesn't press anything there.
      await tap(list.getByRole("link", { name: "Find help" }).and(page.locator(":visible")));
      await expect(page).toHaveURL(/\/find-help$/);

      // From a page to "Menu", which is under the finger when the next page opens at its top.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto("/");
      const start = page.getByRole("link", { name: "Start finding help" });
      await start.evaluate((link, to) => {
        const { y, height } = link.getBoundingClientRect();
        window.scrollBy(0, y + height / 2 - to);
      }, await button.evaluate((e) => e.getBoundingClientRect().y + e.getBoundingClientRect().height / 2));
      expect(await tapTwice(start)).toBe("Menu");
      await expect(page).toHaveURL(/\/find-help$/);
      await expectClosed(page);
    });

    // As tall as the smallest iPhones with the browser's bars, in the language with the longest words, and the largest text.
    test("opens a page at the top of the screen when its heading would be at the bottom, with nothing under it", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 553 });
      await seed(page, { lang: "es", textSize: "larger" });
      await page.goto("/about");
      const { button, list } = menu(page);
      for (const path of ["/programs", "/help-now", "/trust", "/trust/clear"]) {
        await tap(button);
        await tap(list.locator(`a[href="${path}"]`));
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        const h1 = page.locator("main h1");
        await expect(h1).toBeFocused();
        const { top, under } = await h1.evaluate((h) => ({ top: h.getBoundingClientRect().top, under: innerHeight - h.getBoundingClientRect().bottom }));
        expect(top, path).toBeGreaterThanOrEqual(-1);
        expect(under, path).toBeGreaterThan(553 / 2);
      }
    });

    test("works from a keyboard, and its links can't be reached while it is closed", async ({ page }) => {
      await seed(page);
      await page.goto("/about");
      const { button, links } = menu(page);
      await expect(button).toBeVisible();
      await button.focus();
      // Held down for a moment, the key repeats. The first time is after about half a second.
      await page.keyboard.down("Enter");
      await page.waitForTimeout(500);
      await page.keyboard.down("Enter");
      await page.keyboard.up("Enter");
      await page.keyboard.press("Tab");
      await expect(links.first()).toBeFocused();
      await page.keyboard.press("Escape");
      await expectClosed(page);
      await expect(button).toBeFocused();
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);
    });

    for (const lang of LANGS) {
      test(`fits with the largest text and high contrast (${lang})`, async ({ page }) => {
        await seed(page, { lang, textSize: "larger", highContrast: true });
        await page.goto("/trust/platform");
        const { button, list, links } = menu(page);
        await button.tap();
        await expect(list).toBeVisible();
        // The button can be at the bottom of the screen, with the list below it. The first link comes into view.
        await expect(links.first()).toBeInViewport({ ratio: 0.9 });
        expect(await sideways(page)).toEqual({ by: 0, wide: [] });
        expect(await axeViolations(page)).toEqual([]);
      });
    }

    for (const lang of LANGS) {
      test(`leaves 911 and 988 on the screen when it opens, with large text too (${lang})`, async ({ page }) => {
        await seed(page, { lang, textSize: "large" });
        await page.goto("/about");
        const { button, links } = menu(page);
        await button.tap();
        await expect(links.first()).toBeInViewport({ ratio: 0.9 });
        // At least half of each, because the page moves a little farther in a wide font.
        for (const number of ["911", "988"]) await expect(page.locator(`.crisis-bar a[href="tel:${number}"]`)).toBeInViewport({ ratio: 0.5 });
      });
    }

    for (const lang of LANGS) {
      test(`fits with the browser's text at 200% (${lang})`, async ({ page }) => {
        await seed(page, { lang });
        await page.goto("/trust");
        await page.evaluate(() => (document.documentElement.style.fontSize = "36px")); // the usual size is 18px
        const { button, list } = menu(page);
        await tap(button);
        await expect(list).toBeVisible();
        // Only the menu: in a wide font, a long Spanish word further down the page can stick out a little.
        const tooWide = await list.locator("*").evaluateAll((all) =>
          all.filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth || (e.clientWidth && e.scrollWidth > e.clientWidth)).map((e) => e.textContent),
        );
        expect(tooWide).toEqual([]);
      });
    }
  });
});

test("wider screens show the main links in a row, with no Menu button", async ({ page }) => {
  await seed(page, { lang: "es", textSize: "larger" });
  for (const width of [640, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/trust");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link")).toHaveCount(5);
    await expect(nav.getByRole("button")).toHaveCount(0);
    expect(await sideways(page), `${width}px`).toEqual({ by: 0, wide: [] });
  }

  // On a tablet there is no room for the drawings: with them, the row would take a second line.
  await seed(page);
  await page.setViewportSize({ width: 700, height: 800 });
  await page.goto("/trust");
  const row = page.getByRole("navigation", { name: "Main" }).getByRole("link");
  const tops = await row.evaluateAll((links) => links.map((a) => a.getBoundingClientRect().top));
  expect(new Set(tops).size, tops.join(", ")).toBe(1);

  // On a computer there is, but not always with the largest text.
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(row.locator("svg:visible")).toHaveCount(5);
  await page.evaluate(() => (document.documentElement.dataset.textSize = "larger"));
  await expect(row.locator("svg:visible")).toHaveCount(0);

  // With a help plan there is one more link, and the row may take a second line.
  await seed(page, { lang: "es", textSize: "larger", answers: MISSOURI_ANSWERS });
  for (const width of [640, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/trust");
    await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link")).toHaveCount(6);
    expect(await sideways(page), `${width}px, with a plan`).toEqual({ by: 0, wide: [] });
  }
});

test("a double tap counts as one tap in the questions and on a program card", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seed(page, { answers: MISSOURI_ANSWERS });
  await page.goto("/find-help#step=needs");
  const [rides, bills] = [page.locator("#needs-rides"), page.locator("#needs-bills")];
  await expect(rides).not.toBeChecked();
  await rides.scrollIntoViewIfNeeded();
  await tapTwice(page.locator("label", { has: rides }).locator(".font-semibold"));
  await expect(rides).toBeChecked();
  await pause(page);
  await tapTwice(rides);
  await expect(rides).not.toBeChecked();
  // Two topics, one right after the other.
  await pause(page);
  await page.evaluate(() => {
    for (const box of document.querySelectorAll("#needs-rides, #needs-bills")) {
      const { x, y, width, height } = box.getBoundingClientRect();
      box.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: x + width / 2, clientY: y + height / 2 }));
    }
  });
  await expect(rides).toBeChecked();
  await expect(bills).toBeChecked();
  // One step on, not two.
  const next = page.getByRole("button", { name: "Continue", exact: true });
  await next.scrollIntoViewIfNeeded();
  await tapTwice(next);
  await expect(page).toHaveURL(/#step=about$/);

  await page.goto("/results");
  // A topic opens, and doesn't close again.
  const topic = page.locator("h2[id^=need-] button").first();
  await topic.scrollIntoViewIfNeeded();
  await tapTwice(topic);
  await expect(topic).toHaveAttribute("aria-expanded", "true");
  const fold = page.locator("main article details").first();
  await pause(page);
  await fold.scrollIntoViewIfNeeded();
  await tapTwice(fold.locator("summary"));
  await expect(fold).toHaveAttribute("open", "");
  await expect(fold.getByText("What to have ready", { exact: true })).toBeVisible();
});

test("911 in the red bar works right after a tap on the site's name below it, but not as the second half of a double tap", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seed(page);
  await page.goto("/");
  await expect(page.locator("main h1")).toBeVisible();
  /** Taps these, a fifth of a second apart, and says how many calls that makes. */
  const calls = (...targets: string[]) =>
    page.evaluate(async (targets) => {
      let calls = 0;
      const count = (e: MouseEvent) => {
        if (!(e.target as Element).closest('a[href="tel:911"]')) return;
        calls++;
        e.preventDefault(); // this browser can't open a phone app
      };
      window.addEventListener("click", count);
      for (const target of targets) {
        const { x, y, height } = document.querySelector(target)!.getBoundingClientRect();
        const at = { bubbles: true, cancelable: true, clientX: x + 20, clientY: y + height / 2 };
        document.elementFromPoint(at.clientX, at.clientY)!.dispatchEvent(new MouseEvent("click", at));
        await new Promise((done) => setTimeout(done, 200));
      }
      window.removeEventListener("click", count);
      return calls;
    }, targets);
  const [name, number, topic] = ['header a[href="/"]', '.crisis-bar a[href="tel:911"]', 'main a[href^="/programs#need="]'] as const;
  expect(await calls(name, number, name, number, name, number)).toBe(3);
  await pause(page);
  expect(await calls(number, number), "a double tap on it is one call").toBe(1);
  await pause(page);
  // The next page opens at its top, and puts 911 where the finger still is.
  await page.locator(topic).first().evaluate((link) => window.scrollBy(0, link.getBoundingClientRect().top - 4));
  expect(await calls(topic, number)).toBe(0);
  await expect(page).toHaveURL(/\/programs#need=/);
});

test.describe("reflow: 320px wide with the largest text", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const lang of LANGS) {
    for (const { path, answers } of PAGES) {
      test(`${lang} ${path} has no sideways scrolling`, async ({ page }) => {
        await seed(page, { lang, textSize: "larger", answers });
        await page.goto(path);
        await expect(page.locator("main h1").first()).toBeVisible();
        const { by, wide } = await sideways(page);
        expect(by, `too wide: ${wide.join(" | ")}`).toBe(0);
      });
    }

    for (const path of ["/results", "/programs#state=MO"]) {
      test(`${lang} ${path} has none with everything unfolded, and no axe violations`, async ({ page }) => {
        await seed(page, { lang, textSize: "larger", answers: MISSOURI_ANSWERS });
        await page.goto(path);
        const more = page.locator("main button[aria-expanded=false]");
        while (await more.count()) await press(more.first());
        await page.locator("main details").evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
        const { by, wide } = await sideways(page);
        expect(by, `too wide: ${wide.join(" | ")}`).toBe(0);
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  }
});

test("a help plan about every topic says at the top that it is ready, and stays short enough to use on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  const needs = ["food", "rides", "medicare", "medicine", "home", "caregiver", "bills", "safety", "care-facility", "connection", "planning"];
  for (const lang of LANGS) {
    await seed(page, { lang, answers: { ...MISSOURI_ANSWERS, needs } });
    await page.goto("about:blank"); // the same address again wouldn't load the page again
    await page.goto("/results");
    await expect(page.locator("main h1 + p")).toBeInViewport({ ratio: 1 });
    // It was 39 screens long, and the button to keep the plan was on the fifth.
    const screens = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
    expect(screens, lang).toBeLessThan(12);
    const print = page.getByRole("button", { name: lang === "es" ? "Imprimir o guardar como PDF" : "Print or save as PDF" });
    // The numbers about abuse stay in sight above it, never behind a tap. The hotline for domestic violence took it past 4 in Spanish.
    expect(await print.evaluate((e) => (e.getBoundingClientRect().bottom + scrollY) / innerHeight), lang).toBeLessThan(4.5);
  }
});

test("on a computer, ticking the first topic doesn't move the page under the hand", async ({ page }) => {
  for (const lang of LANGS) {
    for (const [width, textSize] of [[640, "normal"], [768, "large"], [1024, "larger"], [1280, "normal"]] as const) {
      await page.setViewportSize({ width, height: 800 });
      await seed(page, { lang, textSize, answers: { ...MISSOURI_ANSWERS, needs: [] } });
      await page.goto("about:blank"); // the same address again wouldn't load the page again
      await page.goto("/find-help#step=needs");
      const food = page.getByRole("checkbox").first();
      await expect(food).not.toBeChecked();
      const top = () => food.evaluate((box) => box.getBoundingClientRect().top + window.scrollY);
      const before = await top();
      await food.check();
      expect(Math.abs((await top()) - before), `${lang} ${width}px ${textSize}`).toBeLessThan(2);
    }
  }
});

test("a phone number is on one line on a phone with the largest text, and underlined in a link", async ({ page }) => {
  // At 320px, two numbers on the red buttons need two lines in a wide font, as on some Linux machines.
  await page.setViewportSize({ width: 360, height: 640 });
  await seed(page, { lang: "es", textSize: "larger", answers: MISSOURI_ANSWERS });
  for (const path of ["/", "/results", "/programs#state=MO", "/help-now"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    if (path === "/results") {
      await openTopics(page);
      // The number of the agency that a search finds is in a box inside a box.
      await page.locator("#zip").fill("63501");
      await press(page.locator("#local-agency ~ form button[type=submit]"));
      await expect(page.locator("#local-agency ~ div .btn .phone")).toBeVisible();
    }
    // Every number is one of those checked below.
    await expect(page.locator('main a[href^="tel:1"]:not(:has(.phone))'), path).toHaveCount(0);
    const wrong = await page.evaluate(() => {
      document.querySelectorAll("details").forEach((d) => (d.open = true));
      return [...document.querySelectorAll(".phone")]
        .filter((e) => e.checkVisibility())
        .filter((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
          return lines !== 1 || (!e.closest(".btn") && getComputedStyle(e).textDecorationLine !== "underline");
        })
        .map((e) => e.textContent);
    });
    expect(wrong, path).toEqual([]);
  }
});

test("every number to call or text is at least 44px high on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  for (const lang of LANGS) {
    // Which numbers a page has depends on the state.
    for (const state of ["MO", null]) {
      await seed(page, { lang, answers: { ...MISSOURI_ANSWERS, state } });
      for (const path of ["/", "/results", "/programs", "/help-now"]) {
        await page.goto(path);
        await expect(page.locator("main h1")).toBeVisible();
        if (path === "/results") await openTopics(page);
        const heights = await page.evaluate(() => {
          document.querySelectorAll("details").forEach((d) => (d.open = true));
          return [...document.querySelectorAll('main a[href^="tel:"], main a[href^="sms:"]')]
            .filter((a) => a.checkVisibility()) // the cards also hold copies for printing
            .map((a) => ({ words: a.textContent, height: a.getBoundingClientRect().height }));
        });
        expect(heights.length, `${lang} ${state} ${path}`).toBeGreaterThan(0);
        expect(heights.filter(({ height }) => height < 44), `${lang} ${state} ${path}`).toEqual([]);
      }
    }
  }
});

test("no page scrolls sideways on a common phone with the browser's text at 200%", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  for (const lang of LANGS) {
    await seed(page, { lang, answers: MISSOURI_ANSWERS });
    for (const { path } of PAGES) {
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.evaluate(() => (document.documentElement.style.fontSize = "36px")); // the usual size is 18px
      const { by, wide } = await sideways(page);
      expect(by, `${lang} ${path} too wide: ${wide.join(" | ")}`).toBe(0);
    }
  }
});

test.describe("Area Agency on Aging finder: 320px, largest text, every result state", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  for (const lang of LANGS) {
    for (const highContrast of [false, true]) {
      test(`${lang}${highContrast ? " high contrast" : ""}: no sideways scrolling and no axe violations`, async ({ page }) => {
        await seed(page, { lang, textSize: "larger", highContrast, answers: MISSOURI_ANSWERS });
        await page.goto("/results");
        const zip = page.locator("#zip");
        const submit = page.locator("#local-agency ~ form button[type=submit]");
        const check = async () => {
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
          expect(await axeViolations(page)).toEqual([]);
        };
        // Bad ZIP: the error.
        await zip.fill("123");
        await press(submit);
        await expect(page.locator("#zip-error")).toBeVisible();
        await check();
        // Crosses the state line: the "which county?" question.
        await zip.fill("63673");
        await press(submit);
        await expect(page.locator("input[name=aaa-county]").first()).toBeVisible();
        await pause(page);
        await page.locator("input[name=aaa-county]").first().check();
        await check();
        // One county, then "Wrong county?" and the county list.
        await zip.fill("63103");
        await press(submit);
        await press(page.locator("#local-agency ~ div button"));
        await page.locator("#county").selectOption({ index: 1 });
        await check();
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
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.keyboard.press("Tab"); // skip link
      await page.keyboard.press("Tab"); // first crisis link
      const focused = page.locator(".crisis-bar a:focus-visible");
      await expect(focused).toHaveCount(1);
      await expect(focused).toHaveCSS("outline-color", "rgb(255, 255, 255)");
      await expect(focused).toHaveCSS("outline-style", "solid");
    });
  }

  test("the skip link moves focus to the main content and leaves the address alone", async ({ page }) => {
    await seed(page);
    await page.goto("/programs#need=food&state=MO");
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to main content/i });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    // The choices after the "#" are still there, so the list is still filtered.
    expect(new URL(page.url()).hash).toBe("#need=food&state=MO");
    await expect(page.locator("#filter-need")).toHaveValue("food");
    await expect(page.locator("#filter-state")).toHaveValue("MO");
    // The top of the main content is on screen, and the next Tab goes into it.
    await expect(page.locator("main h1").first()).toBeInViewport();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("filter-need");
  });
});

/** The second print button of a help plan. Paper then has everything, until the first one is pressed. */
const allDetails = (page: Page, lang: Lang = "en") => page.getByRole("button", { name: lang === "es" ? "Imprimir todos los detalles (muchas páginas)" : "Print all details (many pages)" }).click();

test.describe("printing the help plan", () => {
  test("is short unless someone asks for all details", async ({ page }) => {
    const needs = ["food", "rides", "medicare", "medicine", "home", "caregiver", "bills", "safety", "care-facility", "connection", "planning"];
    const pages = async () => (await page.pdf({ format: "Letter" })).toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
    for (const lang of LANGS) {
      await seed(page, { lang, answers: { ...MISSOURI_ANSWERS, needs } });
      await page.goto("about:blank"); // the same address again wouldn't load the page again
      await page.goto("/results");
      await expect(page.locator("#phone-list")).toBeAttached();
      // It was 47 pages.
      expect(await pages(), lang).toBeLessThan(20);
      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      // Of each program shown: its name, and a number or website. Of each topic: at least one program.
      for (const need of needs) {
        const cards = page.locator(`#need-${need}-programs article`).filter({ visible: true });
        expect(await cards.count(), need).toBeGreaterThan(0);
        for (const card of await cards.all()) {
          await expect(card.getByRole("heading", { level: 3 })).toBeVisible();
          expect(await card.locator("a").filter({ visible: true }).count(), need).toBeGreaterThan(0);
        }
      }
      // What to do after a scam is in the red box, folded on the screen.
      await expect(page.locator('[aria-labelledby="safety-first"] a[href="tel:18333728311"]')).toBeVisible();
      await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
      await page.emulateMedia({ media: null }); // "screen" would stay for the next PDF
      await allDetails(page, lang);
      expect(await pages(), lang).toBeGreaterThan(35);
      await pause(page);
      await page.getByRole("button", { name: lang === "es" ? "Imprimir o guardar como PDF" : "Print or save as PDF" }).click();
      expect(await pages(), lang).toBeLessThan(20);
    }
  });

  test("hides the site chrome and, with all details, prints what is folded on the screen", async ({ page }) => {
    await seed(page, { answers: MISSOURI_ANSWERS });
    await page.goto("/results");
    await allDetails(page);
    const details = page.locator("main details");
    expect(await details.count()).toBeGreaterThan(0);
    await expect(details.first()).not.toHaveAttribute("open", "");

    await page.emulateMedia({ media: "print" });
    // The ZIP code search is of no use on paper until it has found an agency. A topic's heading stays with its first card.
    await expect(page.locator("#local-agency")).toBeHidden();
    await expect(page.locator("#need-food")).toHaveCSS("break-after", "avoid");
    // A browser that opens nothing before it prints still has the first step and number of each program.
    const firstSteps = page.locator("main .first-step");
    expect(await firstSteps.count()).toBeGreaterThan(0);
    await expect(firstSteps.filter({ visible: true })).toHaveCount(await firstSteps.count());
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    // They are among the rest too, so they are printed once.
    await expect(firstSteps.filter({ visible: true })).toHaveCount(0);
    await expect(page.locator(".crisis-bar")).toBeHidden();
    await expect(page.getByRole("navigation").first()).toBeHidden();
    for (const d of await details.all()) {
      await expect(d).toHaveAttribute("open", "");
      await expect(d.locator("li, p").first()).toBeVisible();
    }

    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await page.emulateMedia({ media: "screen" });
    await expect(details.first()).not.toHaveAttribute("open", "");
  });

  test("the red box starts under the title and goes on on the next page, but a number keeps its hours and the words that lead to it", async ({ page }) => {
    for (const lang of LANGS) {
      for (const state of [null, "MO"]) {
        await seed(page, { lang, answers: { ...MISSOURI_ANSWERS, state, needs: ["safety"] } });
        await page.goto("about:blank"); // the same address again wouldn't load the page again
        await page.goto("/results");
        await page.emulateMedia({ media: "print" });
        const box = page.locator("section", { has: page.locator("#safety-first") });
        await expect(box).toHaveCSS("break-inside", "auto");
        for (const part of await box.locator(":scope > *").all()) await expect(part).toHaveCSS("break-inside", "avoid");
        const words = box.locator(":scope > :is(h2, h3, p)");
        expect(await words.count()).toBeGreaterThan(3);
        for (const part of await words.all()) {
          await expect(part).toHaveCSS("break-after", "avoid");
          await expect(part).toHaveCSS("display", "block"); // "break-after" does nothing on the small "Missouri only" label otherwise
        }
        await page.emulateMedia({ media: "screen" });
      }
    }
  });

  test("988 stays with its hours in the box for families, a heading in a card with the words under it, and the cards aren't in a grid", async ({ page }) => {
    for (const lang of LANGS) {
      await seed(page, { lang, answers: MISSOURI_ANSWERS });
      await page.goto("about:blank"); // the same address again wouldn't load the page again
      await page.goto("/results");
      await allDetails(page, lang);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator('[aria-labelledby="talk-title"] div:has(> p):has(a[href="tel:988"])')).toHaveCSS("break-inside", "avoid");
      const headings = page.locator("main .card :is(h3, h4, h5)");
      expect(await headings.count()).toBeGreaterThan(20);
      for (const heading of await headings.all()) await expect(heading).toHaveCSS("break-after", "avoid");
      // A browser carries the rest of a grid's gap over to the next page. A card as long as a page then moves on by one more, and leaves an empty sheet.
      const lists = page.locator("[id^=need-][id$=-programs] > div:has(> article)");
      expect(await lists.count()).toBeGreaterThan(4);
      for (const list of await lists.all()) await expect(list).toHaveCSS("display", "block");
      await page.goto("/programs#need=food");
      await expect(page.locator("main div:has(> article)")).toHaveCSS("display", "block");
      await page.emulateMedia({ media: "screen" });
    }
  });
});

test.describe("the phone list on the first printed page", () => {
  const LIST = '[aria-labelledby="phone-list"]';
  const WHO = '[aria-labelledby="do-first"]';
  const RED = '[aria-labelledby="safety-first"]';
  const open = async (page: Page, lang: Lang, answers: object) => {
    await seed(page, { lang, answers: { ...MISSOURI_ANSWERS, ...answers } });
    await page.goto("about:blank"); // the same address again wouldn't load the page again
    await page.goto("/results");
  };
  /** How many pages it takes to print the title, the list, the empty page after it if there is one, and this part, and nothing else (not even the white after them). One means that they end on page 1. */
  const pages = async (page: Page, part = LIST) => {
    const style = await page.addStyleTag({ content: `@media print { main > div > :not(h1, ${LIST}, ${LIST} + p, ${part}), ${RED} > :not(h2), footer { display: none !important } main { padding-bottom: 0 !important } main > div > ${part} { margin-bottom: 0 !important } }` });
    const margin = { top: "0.5in", bottom: "0.5in", left: "0.5in", right: "0.5in" };
    const pdf = await page.pdf({ format: "Letter", margin });
    await style.evaluate((e) => (e as HTMLElement).remove());
    return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
  };

  test("ends there even with ten topics, and in a plan about meals and rides, what to say on the phone is there too", async ({ page }) => {
    const ten = ["food", "rides", "medicare", "medicine", "home", "caregiver", "bills", "care-facility", "connection", "planning"];
    for (const lang of LANGS) {
      await open(page, lang, { needs: ten });
      expect(await pages(page), lang).toBe(1);
    }
    // Not in Spanish for Missouri, whose own line makes the list longer: there the box with what to say is on page 2 if the computer has very wide letters, as GitHub's has.
    for (const [lang, state] of [["en", "MO"], ["en", "OH"], ["es", "OH"]] as const) {
      await open(page, lang, { needs: ["food", "rides"], state });
      expect(await pages(page, WHO), `${lang} ${state}`).toBe(1);
    }
  });

  test("leaves abuse and scams to the next sheet, and a red box with only 911 and 988 isn't printed again", async ({ page }) => {
    for (const lang of LANGS) {
      await open(page, lang, { needs: ["food", "safety"] });
      expect(await pages(page), lang).toBe(2); // the list, and the empty page
      expect(await pages(page, RED), lang).toBe(3); // only the title of the red box is printed here: the whole box can be longer than a page
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(RED)).toHaveCSS("break-before", "page");
      await expect(page.locator("main").locator("..")).toHaveCSS("display", "block"); // some browsers may not start a new page inside a flex box
      await page.emulateMedia({ media: null });
      await open(page, lang, { needs: ["food"], danger: "yes" });
      await expect(page.locator(RED)).toBeVisible();
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(RED)).toBeHidden();
      await page.emulateMedia({ media: null }); // "screen" would stay for the next PDF
    }
  });

  test("isn't on the screen, and its letters are 12 points or more on paper, with larger numbers", async ({ page }) => {
    for (const lang of LANGS) {
      await open(page, lang, { needs: ["food", "bills"] });
      await expect(page.locator(LIST)).toBeHidden();
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(LIST)).toBeVisible();
      await expect(page.locator(WHO)).toBeVisible();
      await expect(page.locator(`${LIST} li`).first()).toHaveCSS("break-inside", "avoid"); // a number stays with its words
      const points = await page.locator(`${LIST} :is(h2, a, p, strong)`).evaluateAll((all) => all.map((e) => parseFloat(getComputedStyle(e).fontSize) * 0.75));
      expect(Math.min(...points)).toBeGreaterThanOrEqual(12);
      for (const a of await page.locator(`${LIST} a`).all()) expect(await a.evaluate((e) => parseFloat(getComputedStyle(e).fontSize) * 0.75)).toBeGreaterThanOrEqual(16);
      await page.emulateMedia({ media: null }); // "screen" would stay for the next PDF
    }
  });
});

test("on paper, 911 and 988 are black and a web address never squeezes the words of its link", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await seed(page, { answers: MISSOURI_ANSWERS });
  for (const path of ["/help-now", "/results", "/trust/questions"]) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    await page.emulateMedia({ media: "print" });
    // First as in a browser that opens nothing before it prints. Then with everything open, as it should be.
    for (const unfold of [false, true]) {
      const where = unfold ? `${path}, unfolded` : path;
      if (unfold) await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
      if (unfold) await expect(page.locator("main details:not([open])")).toHaveCount(0);
      for (const button of await page.locator("main .btn:visible").all()) await expect(button, where).toHaveCSS("color", "rgb(0, 0, 0)");
      if (path === "/help-now") {
        for (const number of ["911", "988"]) await expect(page.locator(`main a[href="tel:${number}"]`).first()).toHaveCSS("color", "rgb(0, 0, 0)");
      }
      const links = await page.locator('main a[href^="http"]:visible').evaluateAll((all) => all.map((a) => ({ to: a.getAttribute("href")!, adds: getComputedStyle(a, "::after").content })));
      expect(links.filter(({ to, adds }) => !adds.includes(to)), `links on ${where} without their address on paper`).toEqual([]);
      const lines = await page.evaluate(() => {
        // The height of each link's words, with the address the print styles add after them and then without it. Only of
        // links that show: what is folded isn't laid out, and Chromium 153 can say that it is 0 high.
        const words = [...document.querySelectorAll('main a[href^="http"] > span:first-child')].filter((e) => e.checkVisibility());
        const heights = () => words.map((e) => e.getBoundingClientRect().height);
        const printed = heights();
        document.styleSheets[0]!.insertRule("a::after { content: none !important }", 0);
        const alone = heights();
        document.styleSheets[0]!.deleteRule(0);
        return { printed, alone };
      });
      expect(lines.printed.length, where).toBeGreaterThan(0);
      expect(lines.printed, where).toEqual(lines.alone);
    }
    await page.emulateMedia({ media: "screen" });
  }
  // A printed copy of the overview still says which other pages there are.
  await page.goto("/trust");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator('main a[href^="/trust/"]:visible')).toHaveCount(ROUTES.filter((path) => path.startsWith("/trust/")).length);
});

test("every drawing has a shape that fits its box, and grows with the text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await seed(page, { textSize: "larger", answers: MISSOURI_ANSWERS });
  for (const { path } of PAGES) {
    await page.goto(path);
    // A step opens in the page that is already there. In a fresh page, "Menu" is closed and no press came before.
    await page.reload();
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const drawings = await page.locator("svg:visible").evaluateAll((all) =>
      (all as SVGSVGElement[]).map((svg) => {
        const { x, y, width, height } = svg.getBBox();
        const line = 1; // half as wide as the line it is drawn with, on a 24 by 24 grid
        return {
          next: svg.parentElement!.textContent,
          drawn: width > 0 && height > 0 && getComputedStyle(svg).stroke === getComputedStyle(svg).color, // the color of the words
          inside: x >= line && y >= line && x + width <= 24 - line && y + height <= 24 - line,
          size: Math.round((100 * svg.getBoundingClientRect().width) / parseFloat(getComputedStyle(svg).fontSize)) / 100,
        };
      }),
    );
    expect(drawings.length, path).toBeGreaterThanOrEqual(10);
    expect(drawings.filter((d) => !d.drawn || !d.inside || d.size !== 1.25), path).toEqual([]);
  }
});

test("deep links load straight into the app (SPA fallback)", async ({ page }) => {
  await seed(page, { answers: MISSOURI_ANSWERS });
  for (const path of ["/results", "/programs#need=food", "/find-help#step=needs", "/help-now", "/about", "/trust", "/trust/clear", "/trust/gaps"]) {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("main h1").first()).toBeVisible();
  }
});

test.describe("choices stay out of what the host receives", () => {
  // A browser sends a website's host the path and the query of each page it loads, and the host
  // can keep them in its visit records. It never sends the part after the "#". So the topic, the
  // state and the step live after the "#", and a "yes" to the danger question is not in the
  // address at all (src/lib/addressChoices.ts, docs/trust.md).
  test("through the programs list, the questions, a 'yes' to the danger question, reloads and Back", async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost:4173").origin;
    const asked: { url: URL; page: boolean }[] = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.origin === origin) asked.push({ url, page: r.isNavigationRequest() });
    });
    const nav = page.getByRole("navigation", { name: "Main" });
    const next = page.getByRole("button", { name: "Continue", exact: true });

    await seed(page);
    await page.goto("/");
    await expect(page.locator("main h1").first()).toBeVisible();

    // A topic from the home page, then a state, then a reload.
    await page.getByRole("link", { name: /food or meals/i }).click();
    await expect(page).toHaveURL(/\/programs#need=food$/);
    await page.locator("#filter-state").selectOption("MO");
    await expect(page).toHaveURL(/\/programs#need=food&state=MO$/);
    await page.reload();
    await expect(page.locator("#filter-need")).toHaveValue("food");
    await expect(page.locator("#filter-state")).toHaveValue("MO");

    // The questions, answering "no" to danger, with a reload and the Back button on the way.
    await press(nav.getByRole("link", { name: "Find help" }));
    await page.getByLabel(/no, not right now/i).check();
    await press(next);
    await expect(page).toHaveURL(/\/find-help#step=helping$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await page.getByLabel("A family member or friend").check();
    await press(next);
    await expect(page).toHaveURL(/#step=state$/);
    await page.locator("#state").selectOption("MO");
    await press(next);
    await expect(page).toHaveURL(/#step=needs$/);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeVisible();
    await page.getByLabel(/abuse, neglect or scams/i).check();
    await press(next);
    await expect(page).toHaveURL(/#step=about$/);
    // Wait for the step to be on screen before going back, as a person would.
    const lastStep = page.getByRole("heading", { level: 1, name: /a few quick questions/i });
    await expect(lastStep).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#step=needs$/);
    await expect(page.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeFocused();
    await expect(page.getByLabel(/abuse, neglect or scams/i)).toBeChecked();
    await page.goForward();
    await expect(page).toHaveURL(/#step=about$/);
    await expect(lastStep).toBeFocused();
    await press(page.getByRole("button", { name: /see my help plan/i }));
    await expect(page).toHaveURL(/\/results$/);
    await press(page.getByRole("link", { name: /change my answers/i }));
    await expect(page).toHaveURL(/\/find-help#step=needs$/);

    // A "yes" to the danger question: urgent help, with nothing about the answer in the address.
    await press(nav.getByRole("link", { name: "Find help" }));
    await expect(page).toHaveURL(/\/find-help$/);
    await page.getByLabel(/yes, someone may be in danger/i).check();
    await press(next);
    await expect(page).toHaveURL(/\/help-now$/);
    const onward = page.getByRole("link", { name: /continue finding services/i });
    await expect(onward).toBeVisible();
    // The browser keeps the mark with the history entry, so a reload still offers the way back.
    await page.reload();
    await expect(page).toHaveURL(/\/help-now$/);
    await expect(onward).toBeVisible();
    await press(onward);
    await expect(page).toHaveURL(/\/find-help#step=helping$/);

    // The pages on information and AI: from the footer, from their list, with "Next", with "See" and with the link back.
    await press(page.getByRole("contentinfo").getByRole("link", { name: "How we handle information and AI" }));
    for (const path of ["/trust/website", "/trust/clear", "/trust/platform", "/trust/gaps", "/trust/platform", "/trust"]) {
      await press(page.locator(`main a[href="${path}"]`));
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
    for (const path of ["/trust", "/trust/clear", "/trust/questions"]) {
      await press(nav.getByRole("link", { name: "About" }));
      await press(page.locator(`main a[href="${path}"]`));
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }

    // Everything the browser asked the host for: the pages opened or reloaded above, their files, and never a query.
    const pages = asked.filter((a) => a.page).map((a) => a.url.pathname);
    expect(pages).toEqual(["/", "/programs", "/find-help", "/help-now"]);
    expect(asked.length).toBeGreaterThan(pages.length);
    for (const { url, page: isPage } of asked) {
      expect(url.search, url.href).toBe("");
      if (isPage) expect(ROUTES, url.href).toContain(url.pathname);
    }

    // Everything in the browser's storage by now: the answers in this tab, and the display settings on this device.
    const saved = await page.evaluate(async () => [
      ...Object.keys(sessionStorage).map((key) => `tab: ${key}`),
      ...Object.keys(localStorage).map((key) => `device: ${key}`),
      ...(await indexedDB.databases()).map((d) => `database ${d.name}`),
      ...(await caches.keys()).map((name) => `cache ${name}`),
    ]);
    expect(saved).toEqual(["tab: afs.navigator.answers.v1", "device: afs.navigator.prefs.v1"]);
    expect(await page.context().cookies()).toEqual([]);
  });

  test("an old link with a query string still works, and the query is removed at once", async ({ page }) => {
    await seed(page);
    await page.goto("/programs?need=food&state=MO");
    await expect(page).toHaveURL(/\/programs#need=food&state=MO$/);
    await expect(page.locator("#filter-need")).toHaveValue("food");
    await expect(page.locator("#filter-state")).toHaveValue("MO");

    await page.goto("/find-help?step=needs");
    await expect(page).toHaveURL(/\/find-help#step=needs$/);
    await expect(page.getByRole("heading", { level: 1, name: /what kind of help/i })).toBeVisible();

    await page.goto("/help-now?from=screener");
    await expect(page).toHaveURL(/\/help-now$/);
    await expect(page.getByRole("link", { name: "Find services", exact: true })).toBeVisible();

    // A reload now asks the host for the page alone.
    const [request] = await Promise.all([page.waitForRequest((r) => r.isNavigationRequest()), page.reload()]);
    expect(new URL(request.url()).search).toBe("");
    expect(new URL(request.url()).pathname).toBe("/help-now");
  });
});

test.describe("Clear my answers now", () => {
  const saved = (page: Page) => page.evaluate(() => sessionStorage.getItem("afs.navigator.answers.v1") ?? "");
  const clear = async (page: Page) => {
    await press(page.getByRole("button", { name: "Clear my answers now" }));
    await expect(page.getByText(/^The answers in this tab are cleared\./)).toBeVisible();
  };

  test("also clears a help plan open in another tab", async ({ page, context }) => {
    await seed(page, { answers: MISSOURI_ANSWERS });
    await page.goto("/results");
    await expect(page.getByRole("link", { name: /change my answers/i })).toBeVisible();
    expect(await saved(page)).toContain('"MO"');

    const other = await context.newPage();
    await other.goto("/trust/clear");
    await clear(other);

    await expect(page.getByRole("link", { name: /answer the questions/i })).toBeVisible();
    expect(await saved(page)).not.toMatch(/"MO"|"family"|"yes"/);
  });

  for (const lang of LANGS) {
    test(`shows its message on a small phone, even from the bottom edge of the screen (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await seed(page, { lang, textSize: "larger" });
      await page.goto("/trust/clear");
      const button = page.getByRole("button", { name: lang === "es" ? "Borrar mis respuestas ahora" : "Clear my answers now" });
      await button.evaluate((e) => window.scrollBy(0, e.getBoundingClientRect().bottom - window.innerHeight));
      await button.click();
      const message = page.getByText(lang === "es" ? /^Las respuestas de esta pestaña se borraron\./ : /^The answers in this tab are cleared\./);
      await expect(message).toBeInViewport({ ratio: 1 });
      await expect(button).toBeFocused();
    });
  }

  test("leaves no sign of a 'yes' to the danger question for the Back button", async ({ page }) => {
    await seed(page);
    await page.goto("/find-help");
    await page.getByLabel(/yes, someone may be in danger/i).check();
    await press(page.getByRole("button", { name: "Continue", exact: true }));
    const onward = page.getByRole("link", { name: /continue finding services/i });
    await expect(onward).toBeVisible();

    await press(page.getByRole("contentinfo").getByRole("link", { name: "How to clear your answers" }));
    await clear(page);

    await page.goBack();
    await expect(page).toHaveURL(/\/help-now$/);
    await expect(page.getByRole("link", { name: "Find services", exact: true })).toBeVisible();
    await expect(onward).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/find-help$/);
    await expect(page.getByLabel(/yes, someone may be in danger/i)).not.toBeChecked();
  });
});

test.describe("read aloud", () => {
  /** Replace the browser's speech engine with one that records what it is asked to say. */
  async function fakeSpeech(page: import("@playwright/test").Page) {
    await page.addInitScript(() => {
      const w = window as unknown as Record<string, unknown> & { __spoken: string[]; __cancels: number };
      w.__spoken = [];
      w.__cancels = 0;
      const voice = { lang: "en-US", localService: true, default: true, name: "Test voice", voiceURI: "test" };
      // A real utterance only accepts a real voice, so the fake engine gets a fake utterance too.
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        configurable: true,
        value: class {
          voice: unknown = null;
          lang = "";
          rate = 1;
          onend: unknown = null;
          onerror: unknown = null;
          constructor(public text: string) {}
        },
      });
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: {
          speaking: false,
          pending: false,
          getVoices: () => [voice],
          speak: (u: { text: string }) => w.__spoken.push(u.text),
          cancel: () => (w.__cancels += 1),
          addEventListener: () => {},
          removeEventListener: () => {},
        },
      });
    });
  }

  test("starts from the keyboard and reads what is on screen, not what is folded away", async ({ page }) => {
    await fakeSpeech(page);
    await seed(page, { answers: MISSOURI_ANSWERS });
    await page.goto("/results");
    await openTopics(page);
    const button = page.getByRole("banner").getByRole("button", { name: "Read aloud", exact: true });
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length)).toBe(0);

    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("banner").getByRole("button", { name: "Stop reading", exact: true })).toBeVisible();
    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
    const h1 = (await page.locator("main h1").first().innerText()).trim();
    expect(spoken[0]).toBe(h1);
    expect(spoken).toContain("Who it's for, steps, contacts and what to have ready");
    // What is in it is not read: its last list says what to have ready.
    const hiddenItem = (await page.locator("main article details").first().locator("li").last().textContent())?.trim() ?? "";
    expect(hiddenItem.length).toBeGreaterThan(0);
    expect(spoken.join(" ")).not.toContain(hiddenItem);

    // Programs collapsed under "Show N more options" are not read either.
    const collapsed = page.locator("main [id$='-more']").first();
    await expect(collapsed).toBeHidden();
    const collapsedTitle = (await collapsed.locator("h3").first().textContent())?.trim() ?? "";
    expect(collapsedTitle.length).toBeGreaterThan(0);
    expect(spoken).not.toContain(collapsedTitle);

    // No axe violations while reading, color contrast included.
    expect(await axeViolations(page)).toEqual([]);

    const cancelsBefore = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("banner").getByRole("button", { name: "Read aloud", exact: true })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(cancelsBefore);
  });
});

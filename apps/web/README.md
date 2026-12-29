# Access for Seniors: public navigator (web)

The first shipped piece of **Module 28: Aging-Services Navigation**. It is a public, no-login web app that helps older adults, families and caregivers find free and low-cost programs for meals, rides, Medicare, medicine costs, help at home, caregiver support, utilities and housing, and safety.

It holds **no PHI**: there is no sign-in, no server and no analytics. Answers live in `sessionStorage`, which is cleared when the tab closes. A browser that reopens a closed tab can bring them back, so `/trust/clear` has a "Clear my answers now" button, linked at the bottom of every page. Each tab has its own answers. The button clears its own tab and asks this site's other open tabs to clear theirs.

> Educational information only. Not legal, medical, financial or safety advice. In danger now? Call 911. For crisis support, call or text 988.

## Quick start

From the repository root (Node 22+):

```bash
npm install          # installs every workspace
npm run dev          # http://localhost:5173
npm test             # unit, content guardrails and accessibility tests
npm run e2e          # browser tests (Playwright; first run: npx playwright install chromium)
npm run typecheck
npm run build        # static site in apps/web/dist
npm run size -w apps/web   # gzip size of dist against size-budget.json (after a build)
```

## What's in it

| Route | Purpose |
|---|---|
| `/` | Starts with two ways to get help: start the screener, or call a person (the Eldercare Locator). Then the topics. While the tab has a finished help plan, a link back to it comes first |
| `/find-help#step=…` | The 5-step screener (danger check → who → state → needs → a few quick questions) |
| `/results` | "Your help plan": a red safety box when relevant (911, 988 and, for abuse or scams, where to report them in any state), what to do first (one number to call, what to say), and 1–3 programs per need with more behind a button. With more than one need, each opens with a tap. It can be printed or saved as a PDF, with a list of phone numbers on page 1 |
| `/programs#need=…&state=…` | Every program, filterable and shareable by URL |
| `/help-now` | 911, 988 (including Spanish), the signs of a stroke and of a dangerous hit on the head, Adult Protective Services, ombudsman, and the Senior Medicare Patrol |
| `/about` | Privacy, how information is checked, disclaimer |
| `/trust` | How information and AI are handled, in a few lines, with a list of the pages below. Together they are the short version of [`docs/trust.md`](../../docs/trust.md) |
| `/trust/website`, `/trust/clear` | What this website keeps, does not do and can show to others. How to clear your answers, with a button that does it |
| `/trust/platform`, `/trust/ai` | The full platform and its AI: planned, not in use. Both start with what this website does today |
| `/trust/gaps`, `/trust/questions` | What is missing or not decided. Where to ask a question or report a problem |

These pages have fixed text, but they are part of the same app, not separate HTML files. Opening or reloading one shows the host which page it was, as with any other page here. Moving between them inside the site does not.

### The menu

- On phones, the main links sit behind one full-width "Menu" button, with "How to clear your answers" and "How we handle information and AI" after them. On wider screens (640px and up) the main links are a row that is always there, and those two are in the footer. `/trust` lists the other pages on information and AI.
- "Your help plan" is in it, and on the home page, only while the tab has a finished plan. It disappears when the answers are cleared. It isn't in the menu on `/find-help`: on a computer, the first ticked topic would add it to the row, and the page would move under the hand.
- 911 and 988 are never in the menu. They are in the red bar at the top of every page.
- The list opens in the page itself. Nothing is covered, and the next item with the Tab key is the next one on the screen. If the first link would be below the screen, as on a small phone with large text, the page moves until it shows. It moves no further, because that would push 911 and 988 off the screen more often.
- It closes when a page or a question step opens, on Escape, with the "Menu" button itself, and with the "Close menu" button after the last link. After Escape or either button, the focus is on the "Menu" button. A page picked from the menu starts at its heading, even if it was already open.
- Code: `src/components/MainMenu.tsx`.

### Double taps

Some people tap everything twice, and a shaky hand can too. The second tap would take a tick away again, skip a question, or press something on the page that has just opened. It could even start a call to 911, because that button can come right under the finger after "Urgent help".

- On the whole site, a second tap within half a second, on the same thing or within 100px of the first (about 1.5 cm on a phone), counts as part of the first. The wait is 0.7 seconds when the first tap opened a page or a question. After a choice the distance is 50px, so someone who ticks two topics quickly gets both.
- Someone who keeps tapping a number to call or text gets through after that wait, however fast they tap, and also when some of the taps hit nothing.
- 911 and 988 in the red bar don't wait at all after a tap below the bar, such as on the site's name right under it. So someone in a hurry whose taps land now on the name and now on 911 still gets through. The bar has to have been in the same place at both taps. If it has moved, as when the page was scrolled before another one opened, 911 can be under the finger by accident, and the wait stays.
- Enter, when held down, presses once.
- Code: `src/lib/secondTap.ts`, used once in `Layout.tsx`.
- Tests press things faster than a person. In the unit tests, each press comes a second after the one before it (`src/test/pace.ts`). In the browser tests, use `press` from `e2e/helpers.ts` where presses follow each other.

### Program cards

- A card shows the name, what the program does, a "may not apply" note when it fits, the first step, and the number or website for that step as a big button, with its hours. Any other number to call is a big button too. The words under them name what a tap opens, such as "Who it's for, steps, contacts and what to have ready": who it is for, every step and contact, what to have ready, why it is in the plan, and the source.
- Nothing is folded on the cards about abuse, scams, care homes and crisis lines. Any program with the need `safety` gets such a card, apart from the Eldercare Locator, which is about every need.
- The first big button is the program's first contact, so that has to be the one its first step names first. A step can't name only the local Area Agency on Aging: the button says "Eldercare Locator", so the step has to say it too. There are two exceptions. "Medicaid rides to medical appointments" says to call the number on the person's own card, which this site can't know, so the button opens the page with every state's Medicaid office. "Plan for future health care" starts with thinking and talking, so its button is the guide.
- A contact whose id ends in `-en` or `-es` is a page in that language. The one in the reader's language comes first, so that card's button opens it. Only "Plan for future health care" has one today. Any other website button opens the same address in both languages.
- Someone may read a card for a person in another city or state, and a call to 211 goes by where the caller is. So no card starts with 211, the button for it says "for the area you call from", and no card says "your state" or "nearby".
- A warning that people must see goes in the summary, not in a step: "LIHEAP never charges a fee", for example. What someone in a hurry has to say goes in the first step: "Say if there is a shut-off notice."
- Print, and the first step of every card is there once, with all the rest. A browser that doesn't open folded parts for printing still prints the first step and its number.
- `src/test/cards.test.tsx` checks all of this, except two things. The browser tests check the print. `src/data/data-integrity.test.ts` checks that no card starts with 211 or says "your state" or "nearby", and what the button for 211 says.

### Numbers at the top of the help plan

- The blue box "Do these first" has one number for every topic, the Eldercare Locator, with what to say and what to have ready. With more than three topics it says to start with one or two.
- With more than one topic, each topic is closed until someone presses its name. Someone who ticked all eleven got a page of 39 phone screens and couldn't tell that it was a plan. The first programs of closed topics are always printed. 911, 988 and the numbers to report abuse are never behind a tap.
- Someone who chose "Abuse, neglect or scams" gets those numbers in the red "Safety first" box above it: 911 and 988, then where to report abuse, then "After a scam" with whom to contact first (the bank, the company behind the card or payment app, and the one that was used to send a wire transfer or cryptocurrency) and the National Elder Fraud Hotline. If that is their only topic, there is no blue box.
- `src/components/AbuseNumbers.tsx` holds the numbers to report abuse, for that box and for the "Urgent help" page. In Missouri it is the state's hotline and its online form, with the note that staff read the online reports only while the hotline is open. Elsewhere it is the Eldercare Locator: its number, and how to find the right number on its website at night and on weekends. 211 has no button there, because it goes by where the caller is. Without a state it is all of them, because the person may well be in Missouri. "Missouri only" stands above the hotline, also in the list of programs. For another state with its own hotline here, add it in that file.
- "Urgent help" also says whom to ask when help is needed outside Missouri, once someone has chosen Missouri. That answer was about one person, and the next worry can be about someone else. The help plan doesn't need it: it asks in which state the person lives.
- **On paper**, a list of phone numbers comes first, right under the title (`src/components/PhoneList.tsx`). It has 911, 988, the agency that a ZIP code found (in Missouri without one, the Missouri Senior Resource Line), the Eldercare Locator, 211 and the other numbers of the plan, once each. It isn't on the screen, where the cards' numbers are buttons. There, Missouri's line comes only after a ZIP code search, and 211 only with some topics.
- That page may hang where others see it. So it leaves out the numbers of the topic "Abuse, neglect or scams", also when one of them belongs to another topic too. They stay in the red box and on their cards. The red box then starts on page 3. Page 2 stays empty, and says so, because it can be the back of page 1. With that topic alone there is no list. When the red box would only repeat 911 and 988, it isn't printed.
- **A short plan on paper.** "Print or save as PDF", and the browser's own print menu, leave out the programs behind "Show more options", what is folded in each card, and the tips for a talk with family. With all eleven topics in Missouri that is 15 pages, was 47. "Print all details" prints everything. The rules are under `.short-print` in `src/index.css`.
- A line above "Print or save as PDF" says that the phone numbers come first. With the topic "Abuse, neglect or scams", it says that page 1 leaves those out. Keep it true: a browser test fails when the list for the ten other topics doesn't end on page 1.

### Icons

- `src/components/Icon.tsx` holds small line drawings made for this site, one path each. There is no icon font or package, and nothing extra to download.
- An icon goes next to words that say the same thing, never in place of them. Screen readers skip it. Use `WithIcon` for a heading or a link on its own line, so the icon lines up with the first line of the words.
- The size is in the style sheet, and grows with the text. `Icon` also sets a width and a height for phones too old to read the style sheet. Without them, one icon would fill the screen.
- The row of links leaves its icons out below 1024px, or below 1280px with the largest text. There they can push it onto a second line.
- Each topic has one icon (`NEED_ICONS` in `src/data/needs.ts`), the same on the home page, in the questions and in the help plan.
- No lock, shield or check mark on the trust pages or next to a line about privacy: they could read as a promise that information is secure.
- `src/test/menu.test.tsx` fails if an icon is read by screen readers, stands alone, has no width and height, or is no longer used anywhere. A browser test fails if one has no shape, sticks out of its box or doesn't grow with the text.

### What goes in a page address

The host receives the path and the query string of every page it serves, and can keep them in its visit records. It never receives the part after the `#`. So:

- A choice kept in an address goes after the `#`: the step in the screener, and the topic and state on the programs page. Use `useAddressChoices` and `choicesLink` from `src/lib/addressChoices.ts`.
- The app writes no query string. An old link that has one still works: `main.tsx` moves its choices after the `#` before the app starts.
- A **yes** to the danger question is not in the address at all. It travels in the browser's history entry.
- The skip link moves focus itself. A jump to `#main` would replace the choices in the address.
- `src/test/address.test.tsx` and a browser test fail if a choice reaches the path or the query.
- The browser tests also fail if the browser asks for anything but the site's own pages and files (`e2e/helpers.ts`). That includes a beacon, an image, an added script, a WebSocket, or a page address with something added to it. They can't see something sent at the moment a page is left. The one that walks through the site fails if the browser's storage or cookies hold anything but the answers and the display settings.
- `address.test.tsx` searches the app's code as well. It fails if it finds another package or script, a common way to send data in the background (such as `fetch`) or to set a cookie, saving outside `src/lib/storage.ts`, or a plain link (`<a href="/...">`) to one of the site's own pages, which would ask the host for that page.

### Safety behavior (from `SKILL.md`, aging-services navigation)

- A red bar on every page links to 911 and 988. The crisis numbers are never behind a question.
- The first question is "Is anyone in danger right now?" A **yes** goes straight to `/help-now`, with a way back to the screener. The button to call 911 comes first there, before the heading of its box and any explanation. On nearly every phone, that button, or 911 and 988 in the red bar, shows without scrolling. The question also names a sign of a stroke, because one that goes away is an emergency too.
- The signs of a stroke and of a dangerous hit on the head come after 988, in a card of their own that ends with the button for 911 again: on a phone, the first one is out of sight there. What the card says comes from the CDC, and `facts/ledger.json` has the source of each part.
- The state is asked once and can be skipped. Missouri programs are labelled **"Missouri only"**. Everyone else gets the national route, with a note that state rules vary.
- Programs a person may not qualify for are never hidden. They move down the list and get a "May not apply" note, because eligibility is the program's decision.

### Accessibility

- Base text is 18px, with three text sizes and a high-contrast mode, saved on the device.
- Large tap targets (at least 44px), and links are always underlined.
- One question per screen. Every question is a fieldset with a legend, and errors use `role="alert"`.
- **When the browser translates the page.** People who read neither English nor Spanish may use their browser's translation, which swaps every piece of text on the page. After that, React can only change words that are alone in an element. So words that can change while a page is open, such as an agency's name or a button's label, get an element of their own: `<span>{contact.label}</span>`. `src/test/translatePage.ts` imitates the browser for the tests. Known limit: if someone then presses this site's own language button, some words stay in the old language until the page is reloaded.
- A skip link, and focus moves to the page heading on every navigation and step change. If the heading would be below the screen or at its bottom edge, as on many phones, the page starts at the heading. So does a question that opens from another page or from the menu, when its second answer would be out of sight (from 640px wide: its first answer). No other page does, because that moves 911 and 988 in the red bar off the screen. From one question to the next, the page moves only when the new heading is out of sight. The focus moves before the page goes to its top. The other way round, the browser's Back button sometimes leaves the heading out of sight.
- A unique `<title>` per page, and `prefers-reduced-motion` is respected.
- The print stylesheet turns results into a clean "My Help Plan" with the URLs written out. Page 1 starts with a list of the phone numbers. A program's card stays on one page, unless it is longer than a page together with the topic's name above it. Then its last lines are on the next page. The red safety box can go on on the next page, because the first one would hold only the title otherwise, but a number always stays with its hours and the words before it. The same goes for the boxes about abuse and scams on "Urgent help". Every box has smaller gaps than on the screen (`--spacing` in `index.css`), so that people print fewer pages.
- `axe-core` runs WCAG 2.0, 2.1 and 2.2 A/AA rules on every page in CI. jsdom cannot measure color contrast, so `src/test/contrast.test.ts` computes the contrast of every text/background token pair in `src/index.css`. It requires 4.5:1 for text and 3:1 for focus indicators in the default theme, and 7:1 for text in high-contrast mode.
- Browser tests (`npm run e2e`, Playwright with Chromium) check what jsdom can't, against the production build:
  - axe with **color contrast on**, on 16 pages and question steps, in both languages and both themes.
  - The home page shows the start button and the number to call without scrolling: in English on a 390 by 664 screen (an iPhone 13 with the browser's bars), in Spanish on a 412 by 732 one.
  - The menu on iPhone SE, iPhone 13 and Pixel 5, in both languages: hidden until opened, targets at least 48px high, no sideways scrolling, no axe violations while open, and 911 and 988 still on screen at the normal text size. It closes on Escape, "Close menu", Back and a picked page, and takes a double tap as one tap, whatever is under the finger by the second one. On the iPhone SE, 911 and 988 stay on screen with large text too, and with the largest text the first link comes into view when it opens. With the browser's own text at 200%, nothing in it sticks out. There is no "Menu" button from 640px up.
  - The crisis bar keeps every link on screen with 44px+ tap targets on iPhone SE, iPhone 13 and Pixel 5. It stays on one row on the wider phones. On the 320px iPhone SE it may take a second row when the device font is wide, as it is on CI's Linux machines.
  - A double tap counts as one tap on a topic, on "Continue" and on a program card, and two topics ticked quickly both count. 911 in the red bar works right after a tap on the site's name below it.
  - On phones from 320px wide, in both languages: the danger question shows both answers without scrolling, and a "yes" shows 911, on the button or in the red bar. With large text on the iPhone SE, it is the button. "Urgent help", opened from the red bar, shows its button for 911 without scrolling. On a 390 by 664 screen, the first answer also shows when the page is opened by its address or loaded again. On four usual laptop and tablet settings, the question leaves 911 and 988 in sight. In a low window it moves up, so that an answer shows.
  - No sideways scrolling at 320px wide with the largest text (WCAG 1.4.10 Reflow), also with every card and list opened. None at 390px wide with the browser's own text at 200% either. A phone number stays on one line from 360px, also with the largest text.
  - The white focus ring on the crisis bar, and the skip link.
  - Every request during a walk through the programs list, the trust pages and the screener, with reloads: known pages only, never a query string.
  - Printing: site chrome hidden, the list of phone numbers on page 1, the red box about abuse and scams on page 3, the folded parts printed, each first step printed once, where the red safety box may be cut, 988 with its hours in the box for families, no heading alone at the end of a page, 911 and 988 in black, web addresses written after or under their links, and the names of the other trust pages on `/trust`.
  - "Clear my answers now": it also clears a help plan open in another tab, its message is fully on screen on a small phone, and the Back button shows no sign of a "yes" to the danger question.
  - Read aloud, with a fake speech engine: starts from the keyboard, never on its own, skips folded parts and collapsed options, has no axe violations while reading, and stops on Escape.
- **Read aloud.** A "Read aloud" button in the header reads the page with the browser's built-in speech (the Web Speech API), in English or Spanish. It never starts on its own. Press it again ("Stop reading") or press Escape to stop. It also stops on a new page, a new screener step or a language change, and goes back to "Read aloud" if the phone stops the speech (a call, the screen locking). It reads the main content, after the translation notice when that is shown. It does not read the header, crisis bar or footer, or the "Back to:" link on the trust pages. It skips anything hidden on screen: the folded parts of the program cards, collapsed "more options", and screen-reader-only text. Text marked as the other language (official English program names on Spanish pages) gets a voice for that language when the device has one. It reads 911, 988 and 211 digit by digit, a little slower than the default rate, and avoids Apple's novelty voices. If the browser is still loading its voices, it waits up to 1.5 seconds. Browsers without speech don't show the button. Code: `src/components/ReadAloud.tsx` and `src/lib/readAloud.ts`.
  - **Privacy:** it picks only voices the browser reports as built into the device (`localService: true`). Some browsers also offer online voices that send the text to a speech service, and the results page reflects a person's answers, so those are not chosen. The navigator can't verify the browser's report: on some phones (Android in particular) the phone's own speech settings may still use an online voice. With no built-in voice reported for the language, it says so and reads nothing.
  - **Hand checks before the roadmap item is done** (automated tests use a fake speech engine): with a real voice, on an iPhone (Safari, including one on iOS 16 or 17.0–17.3 if possible), an Android phone (Chrome) and a Windows or Mac computer, read the home page and the results page in both languages, and check that Stop and Escape work. On Android, note whether the phone's speech engine settings use an online voice. Then repeat with VoiceOver on the iPhone, TalkBack on Android and NVDA on Windows. The button must be reachable and say "Read aloud" or "Stop reading", and the screen reader must stay usable while the page is read. Note any device that shows the "no voice" message.
- On phones the main links sit behind the "Menu" button, the text-size and contrast controls sit behind another, and the crisis bar uses shorter labels so it fits on one row on most phones. The site's name and the language button share a row, and "Read aloud" and "Text size" share the next one. The text-size box closes when another page opens. Every row added at the top pushes the page itself down, and moves 911 and 988 off the screen more often.
- **Hand check still to do for the menu:** open it, pick a page and close it with VoiceOver on an iPhone and TalkBack on an Android phone. The button should say "Menu" and whether it is expanded or collapsed. The tests check this in Chromium only.
- **Bundle-size budget.** Many older adults use older phones and slow or metered connections. CI fails when the gzipped build goes over the limits in `size-budget.json`: JavaScript 116 kB, CSS 8 kB, and 122 kB for HTML, CSS and JavaScript together. Today it is 115.3 kB of JavaScript and 121.2 kB in total. `scripts/check-size.mjs` does the check, and `scripts/check-size.test.mjs` tests it.
  - The JavaScript limit was 110 kB until 2026-12-25. The trust pages, nearly all of them text in two languages, add about 7 kB. They can't go in a file of their own, because the host would then see who opened them (`src/test/oneFile.test.ts`).
  - Both limits went up by 1 kB on 2026-12-27. The words about strokes, falls, 211 and abuse at night add 1.4 kB in two languages, and words that people need in an emergency aren't cut to fit.
  - Both went up by 1 kB again on 2026-12-28, for the clearer top of the help plan and topics that open with a tap (0.3 kB).
  - The phone menu, the icons and the split into separate trust pages add about 4.3 kB to the whole download, 4.0 kB of it JavaScript.
  - The Missouri agency list is stored twice. People read and check `data-sources/aaa/mo-lookup.json`. The app carries a small copy that a script makes from it (`src/data/aaa/mo.json`), which takes 4 kB less. A test opens the small copy and fails if it says anything the readable list doesn't. See [`data-sources/aaa/README.md`](data-sources/aaa/README.md).
  - A small plugin in `vite.config.ts` leaves out the parts of React Router that this site never uses, and its warnings for developers. That takes 2 kB less. The browser tests run against that build. If a new version of React Router is written in another way, all or part of the plugin does nothing, and `src/test/oneFile.test.ts` fails.

### Spanish (Español)

- Every page is available in Spanish. An "Español" / "English" button sits in the header on every page.
- The site opens in Spanish when the browser's language is Spanish. A choice made with the button is saved on the device and wins over the browser setting.
- `<html lang>` follows the chosen language. Official program names stay in English (marked `lang="en"`), so people can match them to letters and websites.
- Phone numbers, hours and links are the same in both languages; only the words around them change. The Spanish 988 text link pre-fills "AYUDA".
- **The Spanish text has not yet been reviewed by a professional translator.** While `SPANISH_REVIEWED` in `src/data/content.es.ts` is `false`, every Spanish page shows a notice saying so.

## File tree

```
apps/web/
├── index.html
├── vite.config.ts            ← Vite + Tailwind v4 + Vitest config, and what the build leaves out of React Router
├── src/
│   ├── main.tsx / App.tsx    ← router and routes
│   ├── index.css             ← design tokens, high contrast, print styles (Tailwind reads src/ but not the tests)
│   ├── i18n/
│   │   ├── strings.ts        ← interface text, English and Spanish (typed: a missing key fails the build)
│   │   └── localize.ts       ← applies Spanish content by id; numbers and links never change
│   ├── data/
│   │   ├── contacts.ts       ← every phone number and hotline (tied to facts/ledger.json)
│   │   ├── content.es.ts     ← Spanish needs, contacts and programs, keyed by id
│   │   ├── programs.ts       ← program catalogue (from references/aging-services.md)
│   │   ├── needs.ts          ← screener needs in plain language, and their icons
│   │   ├── states.ts
│   │   ├── trustPages.ts     ← the pages on information and AI, in reading order
│   │   └── data-integrity.test.ts
│   ├── lib/
│   │   ├── match.ts          ← pure matching logic (+ match.test.ts)
│   │   ├── aaaLookup.ts      ← ZIP → county → Area Agency on Aging lookup (+ test)
│   │   ├── readability.ts    ← Flesch–Kincaid grade, used by the plain-language test
│   │   ├── readAloud.ts      ← what read aloud says, how it is split, which voice (+ readAloud.test.ts)
│   │   ├── secondTap.ts      ← two quick taps count as one, on the whole site
│   │   ├── storage.ts        ← sessionStorage answers, localStorage display prefs
│   │   └── NavigatorContext.tsx
│   ├── components/           ← Layout, MainMenu, HelpNowBar, DisplaySettings, ReadAloud, ProgramCard, Fold, ContactLink, Ask, AbuseNumbers, PhoneList, Choice, Icon
│   ├── pages/                ← Home, Screener, Results, Programs, HelpNow, About, Trust (all of them in TrustPages.tsx)
│   ├── test/
│       ├── app.test.tsx      ← end-to-end flows + axe scan
│       ├── cards.test.tsx    ← what a program card shows, and what is one tap away
│       ├── phoneList.test.tsx ← the phone numbers on the first printed page
│       ├── secondTap.test.tsx ← two quick taps count as one
│       ├── menu.test.tsx     ← the main menu, and the icons next to words
│       ├── readAloud.test.tsx ← the read-aloud button, with a fake speech engine
│       ├── trust.test.tsx    ← the trust pages and docs/trust.md say the same thing
│       ├── guide.test.ts     ← the paper guide for trying the site names buttons and phone lines as the site does
│       ├── userGuide.test.ts ← so does the user guide, docs/user-guide.md, with the same hours, in the same order
│       └── contrast.test.ts  ← WCAG contrast of every token pair
├── e2e/                      ← Playwright browser tests (navigator.e2e.ts, helpers.ts)
├── scripts/check-size.mjs    ← bundle-size budget check (+ check-size.test.mjs)
├── scripts/build-aaa-lookup.mjs ← builds a ZIP → county → Area Agency on Aging list (+ test)
├── scripts/pack-aaa-lookup.mjs  ← makes the app's small copy of that list (+ test)
├── scripts/print-guide.mjs   ← makes the PDFs of docs/try-it-with-older-adults.md, the guide for trying the site (+ test)
├── scripts/print-user-guide.mjs ← makes the PDFs of docs/user-guide.md, the guide to the site (+ test)
├── data-sources/aaa/         ← the readable agency lists, their sources, and how to build them
├── size-budget.json          ← gzip limits checked in CI
├── playwright.config.ts
```

## Content rules (enforced by tests)

`src/data/data-integrity.test.ts` fails the build when:

1. A toll-free number is not in `facts/ledger.json`, or its ledger entry does not list `apps/web/src/data/contacts.ts`. The repo's fact check (`node scripts/check-facts.mjs`) then fails if the number in `contacts.ts` drifts from the ledger.
2. A link is not `https`, or points to a site not listed in `references/aging-services.md`.
3. The Eldercare Locator number appears without its hours.
4. The copy uses "elderly" (except in an official program name) or diagnostic words like "lonely".
5. A need, contact or program has no Spanish text, a Spanish entry points to an id that no longer exists, or the Spanish version has a different number of steps, "have ready" items, hours or notes than the English one.
6. Spanish text contains a toll-free number not in the ledger, drops "8am–9pm ET" from the Eldercare Locator hours, or uses words like "ancianos", "viejos" or "soledad".
7. A card starts with 211, the button for 211 doesn't say "for the area you call from", or a card says "your state" or "nearby", in English or Spanish.
8. The words about when to call 911, whom to ask about abuse, or when Missouri reads its online reports change in either language. The test has them word for word, so change them there too, after checking the source.

`src/data/plain-language.test.ts` fails the build when the English text gets harder to read. It uses the Flesch–Kincaid grade (`src/lib/readability.ts`, no dependencies):

- Program cards, the needs list, the interface strings and the trust pages must each average grade 8 or lower. They currently score about 6.7, 5.7, 4.7 and 5.0. The trust pages are part of the interface strings, and are also scored on their own so that legal wording there can't hide in the average.
- Any program card with 30 or more words must be grade 9.5 or lower. Shorter cards are too noisy to score alone; they still count toward the average and the sentence limit.
- No sentence may be longer than 25 words.

Program and agency names (Medicare, Area Agency on Aging) stay as they are, because people must ask for them by name. When the test fails, shorten sentences and use shorter words; don't raise a limit without a reviewer agreeing. Spanish is not scored, because the formula is for English. Spanish sentences on the trust pages, in the privacy lines, and about danger, strokes, falls and abuse keep to the 25-word limit.

### Changing the trust pages

`/trust` and the pages under it are the short version of [`docs/trust.md`](../../docs/trust.md). Someone can open any of them from a link without seeing the others, so each has to be true on its own: a page about the platform says in its heading that it is planned and not in use. When a fact changes (a contract is signed, a live AI test is run, an open question is decided):

1. Change `docs/trust.md`.
2. Change the `trust` text in `src/i18n/strings.ts`, in English and Spanish. The privacy lines are shared with the About page (`about.privacy`).
3. Set `TRUST_LAST_UPDATED` in `src/pages/TrustPages.tsx`.
4. Update the claims in `src/test/trust.test.tsx`. There is a list for each page. Each claim quotes a fact word for word from the English page, the Spanish page and `docs/trust.md`. The test fails when a quote is no longer there, when a fact moves, or when any words in a paragraph or point on a page are in no quote.
   - From `docs/trust.md`, quote whole sentences or table rows. If one means something only under its heading, as with "Not tested yet", quote the heading first. Every fact in its short answers must be quoted too.
   - Keep each list in page order, because a sentence that moves can say something else. If a section starts with a new fact, update the list of first facts too.
   - If a sentence was only reworded, check that all three still say the same thing. Then paste in the new wording.
   - The same file also checks, word for word, the headings, the date line, the button and its message, the links and the whole footer.

To add a page:

1. Add its id and icon to `src/data/trustPages.ts`, its text to `strings.ts` and its content to `TrustPages.tsx`.
2. Add its address to `PAGES` in `src/test/trust.test.tsx`, and its headings, first facts and claims to the same file.
3. Add its address to `PAGES` in `e2e/helpers.ts`. The browser tests allow only the pages it lists.

Anywhere else in the app's texts (`src/i18n/strings.ts` and `src/data/`), a line about "this site", or one that makes a promise about people's information, must be in the `PROMISES` list in that file. Check it against `docs/trust.md` before you add it.

Never add a compliance or certification claim that isn't true today.

### Adding or changing a program

1. Verify it on the primary source (ACL, CMS, Medicare.gov, Medicaid.gov, or the state agency).
2. Add the source site to `references/aging-services.md` if it isn't there yet.
3. Add any phone number to `src/data/contacts.ts` **and** `facts/ledger.json`, with `verified_on` set to the day you checked it.
4. Add the program to `src/data/programs.ts`. Use plain language, say "usually" rather than promising eligibility, and add `usuallyRequires` where it applies. The first step and the first contact belong together: they are what the card shows before a tap.
5. Add its Spanish text to `PROGRAMS_ES` in `src/data/content.es.ts`, with the same number of steps. Ask a Spanish-speaking reviewer to check it.
6. For a new state, add its programs with `scope: "XX"` and add the code to `STATES_WITH_LOCAL_CONTENT`.
7. Run `npm test` and `node scripts/check-facts.mjs`.

## Deploying

The build is a static site with client-side routing, so any static host works if it serves `index.html` for unknown paths (the SPA fallback).

- **Vercel:** [`vercel.json`](../../vercel.json) at the repo root holds the settings: it builds with `npm run build`, serves `apps/web/dist`, sends these security headers, and serves `index.html` for app routes. The other Access To apps are hosted this way. **This is the live host:** a Vercel project imports this repository and has served the site at <https://seniors.dougdevitre.org> since 2026-12-24. Vercel publishes every merge to `main` with no approval step, and builds a preview for each pull request branch that needs a Vercel sign-in to open. `infra/test/vercel-config.test.ts` fails if its headers or its route rule stop matching the AWS stack's.
- **AWS:** [`infra/`](../../infra/README.md) has a CDK stack for this: a private S3 bucket behind CloudFront with Origin Access Control, these security headers, and a CloudFront Function that serves `index.html` for app routes. It hasn't been deployed yet.
- **Sub-path hosting:** build with `BASE_PATH=/your-path/ npm run build`.

Recommended response headers (`vercel.json` and the `infra/` stack both send these, and both add `X-Frame-Options: DENY`). The app loads no third-party scripts, fonts or styles, so a strict policy works:

```
Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
Strict-Transport-Security: max-age=63072000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

## Not yet built

- A professional review of the Spanish text (then set `SPANISH_REVIEWED = true`), and other languages.
- More state packs beyond Missouri.
- ZIP-to-AAA lookup beyond Missouri. Other states get the Eldercare Locator.
- An `apps/api` and infrastructure. They aren't needed until the logged-in caregiver dashboard.

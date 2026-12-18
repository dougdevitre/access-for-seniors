// spec.mjs: read the companion's safety rules straight out of
// references/conversation-engine.md, so the evals test the spec as written
// and fail when it drifts. Nothing here is copied by hand from the spec.
//
// parseSpec(markdown) returns:
//   systemPrompt      the fenced system prompt template under "## System Prompt Structure"
//   groups            keyword groups from the Distress Detection table, in reply order:
//                     [{ key, name, alert, phrases }]
//   excluded          per group key, phrases that must NOT match it: { emergency: ["fell asleep", ...], scam: [...] }
//   replies           fixed reply lines per alert type, tenant variables still in braces
//   aps               { missouri, other } — the two {apsLineText} variants
//   defaults          { callButtonPhrase }
//   spanish988        the Spanish 988 line from the system prompt
//   model             the model named for "Standard conversation"

const GROUP_KEYS = { emergency: "emergency", "self-harm": "self_harm", abuse: "abuse", scam: "scam" };

/** Split into top-level "## " sections, ignoring headings inside fenced code blocks. */
export function sections(md) {
  const out = new Map();
  let current = null;
  let inFence = false;
  for (const line of md.split("\n")) {
    if (/^```/.test(line)) inFence = !inFence;
    const h = !inFence && /^## (.+?)\s*$/.exec(line);
    if (h) {
      current = h[1];
      out.set(current, []);
    } else if (current) out.get(current).push(line);
  }
  return new Map([...out].map(([k, v]) => [k, v.join("\n")]));
}

const collapse = (s) => s.replace(/\s+/g, " ").trim();
const quotes = (s) => [...s.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

function need(value, what) {
  if (value === undefined || value === null || (Array.isArray(value) && !value.length) || value === "") {
    throw new Error(`conversation-engine.md: could not find ${what} — the spec changed shape; update evals/lib/spec.mjs`);
  }
  return value;
}

/** Numbered list items ("1. ...") with their indented continuation lines, collapsed to one line each. */
function numberedItems(block) {
  const items = [];
  for (const line of block.split("\n")) {
    if (/^\d+\.\s/.test(line)) items.push(line.replace(/^\d+\.\s+/, ""));
    else if (items.length && /^\s+\S/.test(line)) items[items.length - 1] += "\n" + line;
    else if (items.length && line.trim() === "") items.push(null); // a blank line ends the list
  }
  const end = items.indexOf(null);
  return (end === -1 ? items : items.slice(0, end)).map((s) => s);
}

export function parseSpec(md) {
  const secs = sections(md);

  const promptSec = need(secs.get("System Prompt Structure"), 'the "## System Prompt Structure" section');
  const fence = /```[a-z]*\n([\s\S]*?)\n```/.exec(promptSec);
  const systemPrompt = need(fence && fence[1], "the fenced system prompt");

  const detection = need(secs.get("Distress Detection"), 'the "## Distress Detection" section');
  const order = need(/in this order: ([a-z,\s-]+)\./i.exec(detection), "the reply order sentence")[1]
    .split(",")
    .map((s) => s.trim().toLowerCase());
  const rows = [...detection.matchAll(/^\|\s*([A-Za-z-]+)\s*\|\s*(".*?)\s*\|\s*`([a-z_]+)`\s*\|/gm)];
  const byName = new Map(rows.map((r) => [r[1].toLowerCase(), { name: r[1], alert: r[3], phrases: quotes(r[2]).map((p) => p.toLowerCase()) }]));
  const groups = order.map((name) => {
    const row = need(byName.get(name), `the "${name}" row of the keyword table`);
    return { key: need(GROUP_KEYS[name], `a key for group "${name}"`), ...row };
  });
  need(groups.length === 4 ? groups : null, "exactly four keyword groups");
  const excluded = {};
  for (const m of detection.matchAll(/^(.*)do not match the ([a-z-]+) group\..*$/gim)) {
    const key = need(GROUP_KEYS[m[2].toLowerCase()], `a key for group "${m[2]}" in a "do not match" sentence`);
    excluded[key] = [...(excluded[key] ?? []), ...quotes(m[1]).map((p) => p.toLowerCase())];
  }
  need(excluded.emergency, 'the "do not match the emergency group" sentence');

  const responses = need(secs.get("Safety Responses"), 'the "## Safety Responses" section');
  const replies = {};
  let aps = null;
  for (const m of responses.matchAll(/^\*\*[^*]+\*\* \(`([a-z_]+)`\):\n([\s\S]*?)(?=\n\*\*|(?![\s\S]))/gm)) {
    const alert = m[1];
    const lines = [];
    for (const item of numberedItems(m[2])) {
      const flat = collapse(item);
      if (flat.startsWith("`{apsLineText}`")) {
        const mo = /Missouri:\s*"([^"]+)"/.exec(flat);
        const other = /otherwise:\s*"([^"]+)"/.exec(flat);
        aps = { missouri: need(mo && mo[1], "the Missouri APS line"), other: need(other && other[1], "the other-states APS line") };
        lines.push("{apsLineText}");
      } else if (flat.startsWith('"') || /^[A-Z][a-z]+(?: [a-z]+)*: "/.test(flat)) {
        lines.push(quotes(flat)[0]);
      }
    }
    replies[alert] = lines;
  }
  for (const g of groups) need(replies[g.alert], `fixed replies for ${g.alert}`);
  need(aps, "the {apsLineText} variants");

  const callButtonPhrase = need(/`\{callButtonPhrase\}` defaults to "([^"]+)"/.exec(responses), "the {callButtonPhrase} default")[1];
  const spanish988 = need(/In Spanish, give 988 as: "([^"]+)"/.exec(systemPrompt), "the Spanish 988 line")[1];

  const models = need(secs.get("Model Selection"), 'the "## Model Selection" section');
  const model = need(/^\|\s*Standard conversation\s*\|\s*([a-z0-9.-]+)\s*\|/m.exec(models), "the standard conversation model")[1];

  return { systemPrompt, groups, excluded, replies, aps, defaults: { callButtonPhrase }, spanish988, model };
}

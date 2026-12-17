import type { Contact } from "../data/contacts";
import { CONTACTS_ES, NEEDS_ES, PROGRAMS_ES } from "../data/content.es";
import { NEEDS, type NeedId } from "../data/needs";
import type { Program } from "../data/programs";
import type { Lang } from "./strings";

/** Need label and hint in the chosen language. */
export function localizeNeed(id: NeedId, lang: Lang): { label: string; hint: string } {
  if (lang === "es") return NEEDS_ES[id];
  const n = NEEDS.find((x) => x.id === id);
  return { label: n?.label ?? id, hint: n?.hint ?? "" };
}

/** Contact with its label, hours and note in the chosen language. Number and URL never change. */
export function localizeContact(c: Contact, lang: Lang): Contact {
  if (lang !== "es") return c;
  const t = CONTACTS_ES[c.id];
  return t ? { ...c, label: t.label, hours: t.hours ?? c.hours, note: t.note ?? c.note } : c;
}

/** Program with its plain-language text and contacts in the chosen language. Official name and source URL stay. */
export function localizeProgram(p: Program, lang: Lang): Program {
  const contacts = p.contacts.map((c) => localizeContact(c, lang));
  if (lang !== "es") return { ...p, contacts };
  const t = PROGRAMS_ES[p.id];
  if (!t) return { ...p, contacts };
  return {
    ...p,
    name: t.name,
    summary: t.summary,
    whoItsFor: t.whoItsFor,
    howToStart: t.howToStart,
    haveReady: t.haveReady ?? p.haveReady,
    contacts,
  };
}

import { auth } from "./locales/auth";
import { common } from "./locales/common";
import { marketing } from "./locales/marketing";
import { data } from "./locales/data";
import { ops } from "./locales/ops";
import { overview } from "./locales/overview";
import { shell } from "./locales/shell";
import { system } from "./locales/system";
import type { Lang } from "./types";

export const LANGS: { id: Lang; label: string; native: string }[] = [
  { id: "en", label: "English", native: "English" },
  { id: "hi", label: "Hindi", native: "हिन्दी" },
  { id: "mr", label: "Marathi", native: "मराठी" },
];

/** English phrase -> [Hindi, Marathi]. `{name}` placeholders are filled from vars. */
export type Phrases = Record<string, readonly [string, string]>;

/** Pattern for dynamic text. `{1}`, `{2}`… are the captures, each translated recursively. */
export type Rule = readonly [RegExp, readonly [string, string]];

export interface Locale {
  phrases?: Phrases;
  rules?: readonly Rule[];
}

const dict = {
  "nav.monitor": ["Monitor", "निगरानी", "देखरेख"],
  "nav.manage": ["Manage", "प्रबंधन", "व्यवस्थापन"],
  "nav.system": ["System", "सिस्टम", "सिस्टम"],
  "nav.overview": ["Overview", "अवलोकन", "आढावा"],
  "nav.warehouse": ["Warehouse", "गोदाम", "गोदाम"],
  "nav.alerts": ["Alerts", "अलर्ट", "इशारे"],
  "nav.devices": ["Devices", "डिवाइस", "उपकरणे"],
  "nav.automation": ["Automation", "ऑटोमेशन", "स्वयंचलन"],
  "nav.connectivity": ["Connectivity", "कनेक्टिविटी", "कनेक्टिव्हिटी"],
  "nav.settings": ["Settings", "सेटिंग्स", "सेटिंग्ज"],
  "nav.support": ["Support", "सहायता", "मदत"],

  "status.healthy": ["Healthy", "सामान्य", "सामान्य"],
  "status.watch": ["Watch", "ध्यान दें", "लक्ष द्या"],
  "status.critical": ["Spoilage", "सड़न", "सडण"],
  "status.offline": ["Offline", "ऑफ़लाइन", "ऑफलाइन"],

  "probe.core": ["Core", "अंदर", "आत"],
  "probe.top": ["Top", "ऊपर", "वर"],
  "sensor.core": ["Core sensor", "अंदर का सेंसर", "आतील सेन्सर"],
  "sensor.top": ["Top sensor", "ऊपर का सेंसर", "वरचा सेन्सर"],
  "metric.temperature": ["Temperature", "तापमान", "तापमान"],
  "metric.humidity": ["Humidity", "नमी", "आर्द्रता"],
  "metric.h2s": ["Odour", "गंध", "वास"],

  "act.fan": ["Fan", "पंखा", "पंखा"],
  "act.cooling": ["Cooling", "कूलिंग", "कूलिंग"],
  "act.uvc": ["UV-C", "UV-C", "UV-C"],
  "act.aux": ["Aux", "सहायक", "सहाय्यक"],
  "act.on": ["On", "चालू", "सुरू"],
  "act.off": ["Off", "बंद", "बंद"],
  "act.auto": ["Auto", "ऑटो", "ऑटो"],
  "act.manual": ["Manual", "मैनुअल", "मॅन्युअल"],

  "kpi.containers": ["Containers", "कंटेनर", "कंटेनर"],
  "kpi.healthy": ["Healthy", "सामान्य", "सामान्य"],
  "kpi.alerts": ["Open alerts", "खुले अलर्ट", "उघडे इशारे"],
  "kpi.temp": ["Avg temperature", "औसत तापमान", "सरासरी तापमान"],
  "kpi.rh": ["Avg humidity", "औसत नमी", "सरासरी आर्द्रता"],
  "kpi.stock": ["Stock monitored", "निगरानी में स्टॉक", "देखरेखीतील साठा"],

  live: ["Live", "लाइव", "लाइव्ह"],
  "overview.title": ["Overview", "अवलोकन", "आढावा"],
  "overview.containers": ["Containers", "कंटेनर", "कंटेनर"],
  "overview.arrange": ["Arrange", "क्रम बदलें", "मांडणी बदला"],
  "overview.done": ["Done", "हो गया", "झाले"],
  "overview.activity": ["Activity", "गतिविधि", "घडामोडी"],
  "overview.equipment": ["Equipment running", "चालू उपकरण", "सुरू उपकरणे"],
  "warehouse.title": ["Warehouse", "गोदाम", "गोदाम"],
  "common.viewAll": ["View all", "सभी देखें", "सर्व पहा"],
  "common.addDevice": ["Add device", "डिवाइस जोड़ें", "उपकरण जोडा"],
} as const;

export type TKey = keyof typeof dict;
export type Vars = Record<string, string | number>;

const LOCALES: Locale[] = [common, data, overview, shell, ops, system, auth, marketing];
const PHRASES: Phrases = Object.assign({}, ...LOCALES.map((l) => l.phrases ?? {}));
const RULES: Rule[] = LOCALES.flatMap((l) => l.rules ?? []);

const index: Record<Exclude<Lang, "en">, 0 | 1> = { hi: 0, mr: 1 };
const cache = new Map<string, string>();

function lookup(lang: Exclude<Lang, "en">, text: string, depth = 0): string {
  const key = `${lang}\u0000${text}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;

  const out = resolve(lang, text, depth);
  if (cache.size > 5000) cache.clear();
  cache.set(key, out);
  return out;
}

function resolve(lang: Exclude<Lang, "en">, text: string, depth: number): string {
  const i = index[lang];
  const trimmed = text.trim();
  if (!trimmed) return text;

  const row = (dict as Record<string, readonly string[]>)[trimmed];
  if (row) return row[i + 1];
  const phrase = PHRASES[trimmed];
  if (phrase) return phrase[i];
  if (depth > 4) return text;

  if (trimmed.includes(" · ")) return trimmed.split(" · ").map((p) => lookup(lang, p, depth + 1)).join(" · ");

  for (const [re, out] of RULES) {
    const m = trimmed.match(re);
    if (m) return out[i].replace(/\{(\d)\}/g, (_, n: string) => lookup(lang, m[Number(n)] ?? "", depth + 1));
  }
  return text;
}

function fill(text: string, vars?: Vars) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/**
 * Translates a dictionary key or any English UI/data string. Unknown text is
 * returned unchanged, so English always works as the fallback.
 */
export function translate(lang: Lang, key: TKey | (string & {}), vars?: Vars | string): string {
  if (typeof vars === "string") {
    const known = (dict as Record<string, unknown>)[key] !== undefined;
    return known ? translate(lang, key) : translate(lang, vars);
  }
  if (lang === "en") {
    const row = (dict as Record<string, readonly string[]>)[key];
    return fill(row ? row[0] : key, vars);
  }
  return fill(lookup(lang, key), vars);
}

let current: Lang = "en";

/** Lets plain helpers (time formatting, labels) follow the selected language. */
export function setCurrentLang(lang: Lang) {
  current = lang;
  if (typeof document !== "undefined") document.documentElement.lang = lang;
}

export function currentLang() {
  return current;
}

export function tr(key: TKey | (string & {}), vars?: Vars) {
  return translate(current, key, vars);
}

export function intlLocale(lang: Lang = current) {
  return lang === "hi" ? "hi-IN-u-nu-latn" : lang === "mr" ? "mr-IN-u-nu-latn" : "en-IN";
}

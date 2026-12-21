import type { Lang } from "./types";

export const LANGS: { id: Lang; label: string; native: string }[] = [
  { id: "en", label: "English", native: "English" },
  { id: "hi", label: "Hindi", native: "हिन्दी" },
  { id: "mr", label: "Marathi", native: "मराठी" },
];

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

  "live": ["Live", "लाइव", "लाइव्ह"],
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

const index: Record<Lang, number> = { en: 0, hi: 1, mr: 2 };

export function translate(lang: Lang, key: TKey | (string & {}), fallback?: string): string {
  const row = (dict as Record<string, readonly string[]>)[key];
  return row ? row[index[lang]] : (fallback ?? key);
}

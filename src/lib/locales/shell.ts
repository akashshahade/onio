import type { Locale } from "../i18n";

export const shell: Locale = {
  phrases: {
    // Shell: sidebar, top bar, menus
    Navigation: ["मेनू", "मेनू"],
    "Open navigation": ["मेनू खोलें", "मेनू उघडा"],
    Breadcrumb: ["पेज का रास्ता", "पृष्ठाचा मार्ग"],
    Main: ["मुख्य", "मुख्य"],
    "Onio home": ["ओनियो होम", "ओनियो मुख्यपृष्ठ"],
    Warehouses: ["गोदाम", "गोदामे"],
    "Add warehouse": ["गोदाम जोड़ें", "गोदाम जोडा"],
    "Demo: view as": ["डेमो: इस रूप में देखें", "डेमो: या भूमिकेत पहा"],
    "Admin (developer)": ["एडमिन (डेवलपर)", "अ‍ॅडमिन (डेव्हलपर)"],
    "Operator (customer)": ["ऑपरेटर (ग्राहक)", "ऑपरेटर (ग्राहक)"],
    "Profile and team": ["प्रोफ़ाइल और टीम", "प्रोफाइल आणि टीम"],
    "Help and support": ["मदद और सहायता", "मदत आणि सहाय्य"],
    "Log out": ["लॉग आउट करें", "लॉग आउट करा"],
    "All modules online": ["सभी मॉड्यूल ऑनलाइन हैं", "सर्व मॉड्यूल ऑनलाइन आहेत"],
    "{n} module offline": ["{n} मॉड्यूल ऑफ़लाइन", "{n} मॉड्यूल ऑफलाइन"],
    "{online}/{total} reporting · MQTT connected": [
      "{online}/{total} डेटा भेज रहे हैं · MQTT जुड़ा है",
      "{online}/{total} डेटा पाठवत आहेत · MQTT जोडलेले आहे",
    ],
    "Change language": ["भाषा बदलें", "भाषा बदला"],
    Language: ["भाषा", "भाषा"],
    Notifications: ["सूचनाएँ", "सूचना"],
    "Notifications, {n} unread": ["सूचनाएँ, {n} बिना पढ़ी", "सूचना, {n} न वाचलेल्या"],
    "Mark all as read": ["सभी को पढ़ा हुआ करें", "सर्व वाचले म्हणून खूण करा"],
    Unread: ["बिना पढ़ा", "न वाचलेले"],
    "View all alerts": ["सभी अलर्ट देखें", "सर्व इशारे पहा"],

    // Warehouse map
    "A top-down view of your floor. Drag containers to match where they actually stand.": [
      "ऊपर से देखा गया आपके गोदाम का नक्शा। कंटेनरों को खींचकर वहीं रखें जहाँ वे असल में रखे हैं।",
      "वरून दिसणारा तुमच्या गोदामाचा नकाशा. कंटेनर ओढून प्रत्यक्षात जिथे ठेवले आहेत तिथेच ठेवा.",
    ],
    "Edit layout": ["लेआउट बदलें", "मांडणी बदला"],
    "Empty bays": ["खाली जगहें", "रिकाम्या जागा"],
    "{rows} × {cols} bays · {used} occupied": ["{rows} × {cols} जगहें · {used} भरी हुई", "{rows} × {cols} जागा · {used} भरलेल्या"],
    Entrance: ["प्रवेश द्वार", "प्रवेशद्वार"],
    "Drop here": ["यहाँ छोड़ें", "इथे सोडा"],
    Empty: ["खाली", "रिकामी"],
    "{name}, {status}. Open details or drag to move": [
      "{name}, {status}। विवरण खोलें या जगह बदलने के लिए खींचें",
      "{name}, {status}. तपशील उघडा किंवा जागा बदलण्यासाठी ओढा",
    ],
    "{name} placed at {bay}": ["{name} को {bay} पर रखा गया", "{name} {bay} येथे ठेवला"],
    "{name} moved to Unassigned": ["{name} को ‘असाइन नहीं’ में भेजा गया", "{name} ‘नेमलेले नाही’ मध्ये हलवला"],
    "Swapped with {name}.": ["{name} से जगह की अदला-बदली हुई।", "{name} सोबत जागेची अदलाबदल झाली."],
    "{label} on": ["{label} चालू", "{label} सुरू"],
    "{label} off": ["{label} बंद", "{label} बंद"],
    "Unassigned modules": ["असाइन न किए गए मॉड्यूल", "न नेमलेली मॉड्यूल"],
    "New modules land here. Drag one onto a bay.": [
      "नए मॉड्यूल यहाँ आते हैं। किसी एक को खींचकर खाली जगह पर रखें।",
      "नवीन मॉड्यूल इथे येतात. एखादे ओढून रिकाम्या जागेवर ठेवा.",
    ],
    "All modules are placed.": ["सभी मॉड्यूल अपनी जगह पर हैं।", "सर्व मॉड्यूल जागेवर ठेवले आहेत."],
    "Pair a new module": ["नया मॉड्यूल जोड़ें", "नवीन मॉड्यूल जोडा"],

    // Layout editor
    "Warehouse layout": ["गोदाम का लेआउट", "गोदामाची मांडणी"],
    "Match halls and bays to your floor. Each bay holds one 5 × 5 ft container.": [
      "हॉल और जगहों को अपने गोदाम के हिसाब से सेट करें। हर जगह पर 5 × 5 फ़ुट का एक कंटेनर रखा जाता है।",
      "हॉल आणि जागा तुमच्या गोदामानुसार जुळवा. प्रत्येक जागेवर 5 × 5 फूट आकाराचा एक कंटेनर ठेवला जातो.",
    ],
    "Hall {n} name": ["हॉल {n} का नाम", "हॉल {n} चे नाव"],
    "Remove {name}": ["{name} हटाएँ", "{name} काढा"],
    Rows: ["कतारें", "रांगा"],
    "Bays per row": ["हर कतार में जगहें", "प्रत्येक रांगेतील जागा"],
    "{bays} bays · about {cap} t capacity": ["{bays} जगहें · लगभग {cap} टन क्षमता", "{bays} जागा · सुमारे {cap} टन क्षमता"],
    "Add hall": ["हॉल जोड़ें", "हॉल जोडा"],
    "Untitled hall": ["बिना नाम का हॉल", "नाव नसलेला हॉल"],
    "{names} will move to Unassigned because its bay no longer exists.": [
      "{names} ‘असाइन नहीं’ में चला जाएगा, क्योंकि उसकी जगह अब मौजूद नहीं है।",
      "{names} ‘नेमलेले नाही’ मध्ये जाईल, कारण त्याची जागा आता अस्तित्वात नाही.",
    ],
    "{names} will move to Unassigned because their bays no longer exist.": [
      "{names} ‘असाइन नहीं’ में चले जाएँगे, क्योंकि उनकी जगहें अब मौजूद नहीं हैं।",
      "{names} ‘नेमलेले नाही’ मध्ये जातील, कारण त्यांच्या जागा आता अस्तित्वात नाहीत.",
    ],
    "Save layout": ["लेआउट सहेजें", "मांडणी जतन करा"],
    "Layout saved": ["लेआउट सहेजा गया", "मांडणी जतन झाली"],
    "{n} container moved to Unassigned.": ["{n} कंटेनर ‘असाइन नहीं’ में भेजे गए।", "{n} कंटेनर ‘नेमलेले नाही’ मध्ये हलवले."],
    "{n} hall, {bays} bays.": ["{n} हॉल, {bays} जगहें।", "{n} हॉल, {bays} जागा."],
    "{n} halls, {bays} bays.": ["{n} हॉल, {bays} जगहें।", "{n} हॉल, {bays} जागा."],
  },
  rules: [[/^Hall (\d+)$/, ["हॉल {1}", "हॉल {1}"]]],
};

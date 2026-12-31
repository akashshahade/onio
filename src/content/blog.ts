export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  readMinutes: number;
  region: string;
  topic: string;
  body: string[];
};

export const POSTS: BlogPost[] = [
  {
    slug: "onion-storage-humidity",
    title: "Humidity in an onion store: what to watch after a wet week",
    description: "How relative humidity moves in ambient onion stores, and why a dry surface can still hide a wet core.",
    date: "2026-10-08",
    readMinutes: 6,
    region: "Onion stores",
    topic: "Onion storage",
    body: [
      "Onion stores often look settled once a wet week has passed. The shed is dry, the top layer of onions is papery, and the floor crew stops worrying. That calm is useful, but it is not the same as a stable pile. Humidity inside a packed container can stay higher than the air in the aisle for hours after a warm afternoon.",
      "Onions keep best when the store stays cool enough and the air is dry enough to slow neck rot and sprouting. In an ambient shed, the practical band is usually a moderate temperature and humidity that does not sit wet for long. The number on a wall hygrometer is a start. It does not tell you what the middle of a two-metre pile is doing.",
      "A useful check is to compare the aisle, the top of the container, and the core. If the core stays warmer and wetter than the surface after sunset, the pile is still breathing hard. That is when condensation and soft necks start. Opening the shed doors for a short, dry evening can help. Leaving them open through a damp night usually does not.",
      "Onio is built for that comparison. A top probe, a core probe, and an odour reading sit on the same container card, so the shift can see a quiet surface and a restless core without walking every stack with a spear thermometer. The point is not to chase a perfect number. It is to notice the pile that has stopped matching the rest of the store.",
    ],
  },
  {
    slug: "sensors-on-every-container",
    title: "Putting a sensor on every container: what the first week should show",
    description: "A store does not need a wall of devices. Start with the readings that change a decision, then add the rest.",
    date: "2026-10-16",
    readMinutes: 6,
    region: "Warehouse operations",
    topic: "Smart storage",
    body: [
      "A warehouse often starts with one digital thermometer and a notebook. That is a fair beginning. The next useful step is a core reading, a top reading, and humidity on the containers that hold the most valuable lots.",
      "Install on the stacks that turn over slowly or that already gave trouble last season. Put the module where the cable can stay seated during loading. Name the container on the day it is paired. A sensor with no name becomes a mystery the first time it alerts.",
      "The first week is for trust. Compare the sensor card with a walk through the store. If the core is warmer than the top, open that container and check. If the module goes quiet, fix the pairing before you add more devices.",
      "Onio is built for that order. Pair a module, see the container, set the thresholds, then decide whether the night phone should ring. A store stays manageable when the first screen answers one question: which pile needs a look today.",
    ],
  },
  {
    slug: "why-core-temperature-matters",
    title: "Why the core of an onion pile matters more than the surface",
    description: "Surface readings can look healthy while the centre of a container is already warming. How to place a core probe and read the gap.",
    date: "2026-10-24",
    readMinutes: 5,
    region: "Onion stores",
    topic: "Smart storage",
    body: [
      "Rot in stored onions often starts where nobody looks: the centre of the pile, near a damaged bulb, after a warm night. The surface can stay firm and pale. A hand on the top layer will not find the heat. That is why a single reading at the lid is a weak habit in a serious store.",
      "A core probe belongs deep enough to sit in the mass of the pile, not in a pocket of air near the wall. In a typical container, that is well below the surface, toward the middle. The top probe stays nearer the upper layer. The useful number is the gap between them. A small gap is ordinary. A gap that grows through the night is a reason to open the container in the morning.",
      "Crews sometimes pull the core probe out because it is in the way during loading. Put it back before the container is closed. A missing core reading is not a healthy reading. It is a blind spot, and blind spots are where a warm pocket sits until the smell reaches the aisle.",
      "Onio shows core and top on the same card for this reason. The dashboard is not trying to replace a walk through the store. It is trying to tell the walk where to start.",
    ],
  },
  {
    slug: "odour-as-early-spoilage-signal",
    title: "Odour as an early spoilage signal in onion stores",
    description: "A change in smell often arrives before a container looks wet. How to treat odour as a store signal, not a laboratory curiosity.",
    date: "2026-11-02",
    readMinutes: 5,
    region: "Onion stores",
    topic: "Spoilage",
    body: [
      "Experienced storekeepers already trust their nose. A sour or sulphurous note in one aisle is enough to start a search. The trouble is that smell is local, and a closed container can hold a problem for a day before the aisle notices. By then the soft bulbs are no longer a few. They are a pocket.",
      "Odour sensing does not replace that judgement. It gives the same signal a clock. A slow rise through the night, while temperature and humidity also drift, is more useful than a single high number after the doors have been open all morning. The reading should be read with the other two, not alone.",
      "False alarms happen. A sensor that has just powered up can read high until it settles. A newly opened container can smell stronger for a short time. The practical rule is to look for a rise that stays, especially if the core is also warming. One spike after a power cut is a reason to wait. A climb that lasts the shift is a reason to open the pile.",
      "Onio keeps odour on the container card and in the alert list so the person on the floor does not have to remember which stack smelled odd at dawn. The aim is a quieter store: most containers stay unmarked, and the one that changed is named.",
    ],
  },
  {
    slug: "rabi-onion-storage",
    title: "Storing rabi onions: from harvest calm to the first hot weeks",
    description: "Rabi onions carry the store through the dry season. What changes between intake, the cool months, and the first heat.",
    date: "2026-11-11",
    readMinutes: 7,
    region: "Onion stores",
    topic: "Onion storage",
    body: [
      "Rabi onions are the lot many stores live on. They arrive firmer, they keep longer, and they also sit through the months when the market waits. The first weeks after intake are about drying and sorting. The later weeks are about not letting a quiet shed become a warm one.",
      "At intake, reject bulbs with thick necks, cuts, or a soft base. Those few bulbs set the tone for the container. Grade for size if the buyer cares, but grade for soundness first. A well-cured rabi lot can look uniform and still hide field damage that only shows after two weeks in a stack.",
      "Through the cooler months, ventilation on dry days is usually enough. The risk rises when afternoons warm and nights stay still. That is when a container that was fine in December starts to sweat later in the season. Watch the core temperature more closely as the weather turns. Sprouting and neck rot both like a pile that never quite cools.",
      "A store that sells through the hot weeks needs a record, not a memory. Which container was opened, which one ran warm, which one was resorted. Onio keeps that history on the container so the next decision is based on the last fortnight, not on whoever happened to walk the shed yesterday.",
    ],
  },
  {
    slug: "ambient-vs-cold-onion-storage",
    title: "Ambient sheds and cold rooms: choosing the right store for the lot",
    description: "Cold storage is not automatically better for every onion lot. How ambient sheds and cold rooms ask for different checks.",
    date: "2026-11-19",
    readMinutes: 6,
    region: "Onion stores",
    topic: "Onion storage",
    body: [
      "Cold rooms buy time. They also cost power, and they punish a lot that was not dried and sorted before it went in. Ambient sheds are cheaper to run and more common. They ask for more attention to weather, because the building follows the day.",
      "In an ambient shed, the daily swing is the story. Afternoons warm the roof and the top of the stack. Nights should give some of that heat back. If the core temperature does not fall overnight, the pile is holding heat. That is the moment to improve airflow, reduce stack height, or move the lot.",
      "In a cold room, the risk is different. A door left open, a failed fan, or a wet lot can raise humidity even while the temperature looks correct. Condensation on the skins is a warning. So is a room that recovers slowly after loading. Cold storage hides problems until the lot comes out, unless someone is watching the room while the onions are inside.",
      "Onio can sit on either kind of store. The thresholds change. The habit does not: know the temperature, the humidity, and whether the container has started to smell unlike the rest of the room.",
    ],
  },
  {
    slug: "mapping-containers-in-a-warehouse",
    title: "Mapping containers in a warehouse so alerts point to a real stack",
    description: "An alert is only useful if the crew can walk to the right container. Why a simple floor map beats a list of device IDs.",
    date: "2026-11-27",
    readMinutes: 5,
    region: "Warehouse operations",
    topic: "Smart storage",
    body: [
      "A warehouse with twenty containers does not fail because nobody measured the temperature. It fails because the alert said module 14, and module 14 was moved last Tuesday. The crew walks the wrong aisle. The warm pile waits another hour.",
      "A useful map is plain. Name the hall, name the bay, and put each container where it actually stands. When a stack is restacked, move it on the map the same day. The map does not need to be a drawing of every pallet. It needs to match the floor closely enough that a night supervisor can find the container without calling the person who installed the sensors.",
      "Keep the names short and spoken. A1, B3, left bay. Avoid codes that only the installer understands. The people who answer alerts are often not the people who paired the modules.",
      "Onio builds the warehouse view around that map. Each container card opens from the place it occupies, with history and equipment on the same screen. The sensor is the instrument. The map is how the instrument becomes a walk.",
    ],
  },
  {
    slug: "night-shift-alerts-for-storage",
    title: "Night-shift alerts: what a storage team should be woken for",
    description: "Not every drift needs a phone call at 2 a.m. How to separate a watch from a spoilage alert during the night shift.",
    date: "2026-12-04",
    readMinutes: 5,
    region: "Warehouse operations",
    topic: "Alerts",
    body: [
      "A store that alerts on every small change will train the night shift to ignore the phone. A store that never alerts will find the damage at breakfast. The useful middle is a short list of events that deserve a walk before morning.",
      "Wake someone for a container that has crossed into spoilage, for a core temperature that keeps climbing, or for a module that has gone silent on a lot you already distrust. Do not wake the whole team because humidity moved for twenty minutes after the doors were opened. That is a watch. It belongs on the morning list.",
      "Write the rule down. Who is on the night phone, how long they have to acknowledge, and what they should check first: the named container, then the neighbouring stacks, then the fan. A rule that lives only in one supervisor's head disappears on the night that supervisor is off.",
      "Onio separates watch from spoilage so the alert list can stay short. The night shift should see the containers that need a look now. The rest of the store can wait for the morning round.",
    ],
  },
  {
    slug: "onion-storage-calendar",
    title: "A storage calendar for onion stores",
    description: "A simple year for stores that handle kharif and rabi onions: intake, quiet months, and the weeks that need closer watching.",
    date: "2026-12-12",
    readMinutes: 7,
    region: "Onion stores",
    topic: "Onion storage",
    body: [
      "Crop care does not stop at harvest. For onion stores, the expensive months are the ones after the bags are in. A calendar will not replace a sensor or a careful grader. It does stop a store from treating February like October.",
      "After kharif intake, the work is drying, sorting, and not stacking wet bulbs. Humidity is the first enemy. After rabi intake, the lot is usually firmer, and the risk shifts toward heat as the dry season advances.",
      "The monsoon exit and the first hot weeks are the two turns worth marking on the wall. Those are the weeks when a quiet shed can change overnight, and when a live reading is more useful than a memory of last year's lot.",
      "Onio is meant to sit under that calendar. The dashboard does not know the market price. It does know which container drifted last night, which is the fact a store actually needs before the day's first sale.",
    ],
  },
  {
    slug: "sensors-for-small-onion-warehouses",
    title: "Sensors for a small onion warehouse: what to install first",
    description: "A small store does not need a wall of devices. Start with the readings that change a decision, then add the rest.",
    date: "2026-12-20",
    readMinutes: 6,
    region: "Small and mid-size stores",
    topic: "Smart storage",
    body: [
      "A small warehouse often starts with one digital thermometer and a notebook. That is a fair beginning. The next useful step is not twenty gadgets. It is a core reading, a top reading, and humidity on the containers that hold the most valuable lots.",
      "Install on the stacks that turn over slowly or that already gave trouble last season. Put the module where the cable can stay seated during loading. Name the container on the day it is paired. A sensor with no name becomes a mystery the first time it alerts.",
      "Odour is worth adding once temperature and humidity are trusted. Fans and other equipment can come later, when the crew already believes the readings. Automation on a store that does not yet look at the dashboard will only create a second system nobody owns.",
      "Onio is built for that order. Pair a module, see the container, set the thresholds, then decide whether the night phone should ring. A small store stays manageable when the first screen answers one question: which pile needs a look today.",
    ],
  },
];

export function getPost(slug: string) {
  return POSTS.find((post) => post.slug === slug);
}

export function formatPostDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${date}T00:00:00`));
}

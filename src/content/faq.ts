export const FAQS = [
  {
    q: "What does Onio measure?",
    a: "Temperature and humidity at the core and the top of the stack, and hydrogen sulphide, a gas that rotting onions give off.",
  },
  {
    q: "Do we need a module on every stack?",
    a: "Start with the stacks that hold your most valuable lots, or the ones that gave trouble last season. You can add more modules at any time.",
  },
  {
    q: "Do we need a cold room?",
    a: "No. Onio works in naturally ventilated sheds and in cold rooms. You set the alert limits in the app to match the store.",
  },
  {
    q: "What does a module need to run?",
    a: "A power socket and Wi-Fi. It runs on a 5 V, 2 A adapter, and you connect it from a phone.",
  },
  {
    q: "What happens if the internet drops?",
    a: "The module keeps reading its sensors and running your fan, cooling and UV-C rules. The app shows it as offline until the connection returns, then live readings continue.",
  },
  {
    q: "How do we find out something is wrong?",
    a: "The app marks the container and lists the alert with the reading that moved and what to check. For a gas rise, the module’s own display shows an alarm too.",
  },
  {
    q: "Can we download the readings?",
    a: "Yes. Export a day, a week or your own date range as a CSV file.",
  },
  {
    q: "Can the team use Hindi or Marathi?",
    a: "Yes. The app is available in English, Hindi and Marathi.",
  },
] as const;

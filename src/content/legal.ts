export type LegalDoc = {
  slug: "privacy" | "terms" | "cookies";
  title: string;
  description: string;
  updated: string;
  sections: { heading: string; body: string[] }[];
};

export const LEGAL: LegalDoc[] = [
  {
    slug: "privacy",
    title: "Privacy policy",
    description: "How Onio collects, uses and keeps account and warehouse information.",
    updated: "1 January 2027",
    sections: [
      {
        heading: "Who we are",
        body: [
          "Onio provides software for watching onion storage: temperature, humidity, odour, alerts and warehouse records. This policy explains what we collect when you visit the site or use an account.",
          "Questions about this policy can be sent to help@onio.in.",
        ],
      },
      {
        heading: "Information we collect",
        body: [
          "Account details you give us, such as name, email address, phone number and warehouse information during sign-up and onboarding.",
          "Sign-in records needed to keep the session secure, including authentication events handled by our sign-in provider.",
          "Warehouse and device information you or your team enter, and sensor readings sent by modules connected to your store.",
          "Basic technical data such as browser type and pages visited, used to keep the site working and to understand faults.",
        ],
      },
      {
        heading: "How we use information",
        body: [
          "To create and secure your account, show your warehouse, and send alerts or sign-in emails you ask for.",
          "To operate the product, fix faults, and improve storage monitoring.",
          "To meet legal duties and to respond to support requests.",
          "We do not sell personal information.",
        ],
      },
      {
        heading: "Where information is kept",
        body: [
          "Account and application data are stored with our hosting and authentication providers. Access is limited to people who need it to run the service.",
          "We keep account data while the account is open, and for a reasonable period after closure if we must keep records for security, dispute or legal reasons.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "You can update profile details from the account pages. You can ask us to correct or delete personal information, subject to records we must keep.",
          "You can sign out of a session at any time. Team members added to a warehouse can be removed by a warehouse owner.",
        ],
      },
      {
        heading: "Contact",
        body: ["For privacy requests, write to help@onio.in and include the email address on the account."],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms of use",
    description: "The terms that apply when you use the Onio website and warehouse software.",
    updated: "1 January 2027",
    sections: [
      {
        heading: "The service",
        body: [
          "Onio provides a website and warehouse tools for monitoring stored crops. Some dashboard readings may be simulated while a warehouse is being set up or while live modules are not connected.",
          "By creating an account or using the site, you agree to these terms.",
        ],
      },
      {
        heading: "Accounts",
        body: [
          "You must give accurate account details and keep your sign-in credentials private.",
          "You are responsible for activity on your account and for the people you invite to a warehouse.",
          "We may suspend an account that is used to break these terms or to interfere with the service.",
        ],
      },
      {
        heading: "Acceptable use",
        body: [
          "Use Onio to monitor and manage storage you are allowed to manage.",
          "Do not attempt to access another customer's warehouse, disrupt the service, or reverse engineer the software except where the law allows it.",
          "Do not upload unlawful content or use the alert tools to harass anyone.",
        ],
      },
      {
        heading: "Storage decisions",
        body: [
          "Onio helps a team see temperature, humidity, odour and alerts. It does not replace a physical inspection, food-safety duty, or a buyer's grading decision.",
          "You remain responsible for the crop, the warehouse, and any action taken after an alert.",
        ],
      },
      {
        heading: "Availability",
        body: [
          "We aim to keep the service available, but we do not promise uninterrupted access. Modules may store readings locally and upload later if a connection drops.",
          "We may change or withdraw features as the product develops.",
        ],
      },
      {
        heading: "Liability",
        body: [
          "To the extent the law allows, Onio is not liable for crop loss, lost profit, or indirect damages arising from use of the service.",
          "Nothing in these terms limits liability that cannot be limited under applicable law.",
        ],
      },
      {
        heading: "Contact",
        body: ["Questions about these terms can be sent to help@onio.in."],
      },
    ],
  },
  {
    slug: "cookies",
    title: "Cookie policy",
    description: "How Onio uses cookies and similar storage on this website.",
    updated: "1 January 2027",
    sections: [
      {
        heading: "What cookies are",
        body: [
          "Cookies are small files stored by your browser. We also use similar browser storage for language preference and session state.",
        ],
      },
      {
        heading: "Cookies we use",
        body: [
          "Essential cookies keep you signed in and protect the session. The site cannot provide an account without them.",
          "Preference storage remembers the language you chose: English, Hindi or Marathi.",
          "We do not use advertising cookies.",
        ],
      },
      {
        heading: "Managing cookies",
        body: [
          "You can clear cookies in your browser. If you clear essential cookies, you will need to sign in again.",
          "Blocking all cookies may stop sign-in and language preference from working.",
        ],
      },
      {
        heading: "Contact",
        body: ["Questions about cookies can be sent to help@onio.in."],
      },
    ],
  },
];

export function getLegal(slug: string) {
  return LEGAL.find((doc) => doc.slug === slug);
}

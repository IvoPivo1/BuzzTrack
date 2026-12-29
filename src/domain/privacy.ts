/**
 * The privacy policy. The app shows it, and `npm run site` makes the web page the app stores
 * ask for from the same text. Update it together with anything that changes what is stored or sent.
 */
export const PRIVACY_UPDATED = '29 December 2026';

/** Where people reach the developer. The support page and the stores use it too. */
export const SUPPORT_EMAIL = 'support@buzzotek.app';

/** `app` is the app's name. It is passed in because the script that makes the web page can't use the app's imports. */
export const privacyPolicy = (app: string): readonly { title: string; text: readonly string[] }[] => [
  {
    title: 'In short',
    text: [
      `${app} stores what you log so it can show it to you. There are no ads, no tracking and no analytics, and nothing is sold.`,
      'You can use the app without an account. Then your drinks stay on your phone.',
    ],
  },
  {
    title: 'What is stored',
    text: [
      'On your phone: the drinks you log with their time, size, caffeine, price and notes, the drinks you add yourself, your ratings, your collection, and your settings, name and picture if you enter them.',
      'With an account: the same information, plus your email address and an encrypted form of your password. It keeps your phones in step and brings your log back if you lose one. If you use friends, also your friend code, your friends, the requests between you, the people you blocked and your reactions to drinks of friends.',
      'If you tell us about a missing drink: what you wrote and your account, so the developer can add it.',
      'If you report someone: what you chose, your account, and their name and picture at that moment. The developer reads it to decide what to do.',
      `With the scanner: what the AI recognised and which drink you then logged, so its accuracy can be checked, and how many scans you made that day, to limit costs. The photo itself is not stored by ${app}.`,
    ],
  },
  {
    title: 'What friends see',
    text: [
      'Nobody, until you add friends. You need an account for that. Whoever has your friend code can see your name and send you a request, and you can replace the code at any time. If you send someone a request, they see your name.',
      "Once one of you has accepted, you see each other's name, picture and which drinks from the catalogue the other has found. If you picked a favourite drink from the catalogue, friends see it too.",
      "Two things are only shared if you say yes, when the app asks you once or later under Friends: the drinks from the catalogue that you had today, and your star ratings. Friends see today's drinks without the time, for 24 hours at most, and can react with an emoji. You see who reacted. Your other friends see the reactions without names. You can switch both off again, and then friends stop seeing them.",
      "Friends never see your caffeine, what you spend, your notes, the time of a drink, the drinks you added yourself or your email address. As long as you don't share today's drinks, they don't see when or how often you drink either.",
      "You can remove a friend at any time. Then neither of you sees the other any more. If you block someone, they also can't send you a request again. They are not told that you blocked or reported them.",
    ],
  },
  {
    title: 'Who handles it',
    text: [
      'Supabase runs the database and sign-in. The database is in Stockholm, in the EU.',
      'OpenAI receives a photo when you scan a drink, and nothing about who you are. It is asked not to store the photo, but may keep it for up to 30 days to detect abuse. This can happen outside the EU.',
      'Vercel delivers the web version. Like any website host, it sees your internet address when you open it. It does not receive your drinks.',
      'Resend delivers the emails with codes for confirming your address and resetting your password, so it sees your email address.',
      `If you write to ${SUPPORT_EMAIL}, ImprovMX forwards your email to the developer.`,
      'If you put a widget on your Home Screen or Lock Screen, anyone who sees your phone can read it. The widget gets its numbers from the app on your phone.',
      'When you share your Wrapped or an export, you choose the app that receives it.',
    ],
  },
  {
    title: 'Why it is allowed',
    text: [
      'Your drinks, account and scans are handled to give you the service you asked for. The limit on scans protects the service from misuse. You decide about the camera, photos and notifications, and can change your mind in the phone settings.',
    ],
  },
  {
    title: 'How long',
    text: [
      'Until you delete it. "Delete all my data" in the profile erases your log but keeps your friends. "Delete my account" erases the account and everything in it at once. Any backups of the database disappear on their own schedule.',
      'A report is kept until it has been dealt with, or until the reported account is deleted. If you delete your own account, your reports stay without your name.',
      'Reactions older than two days are removed the next time someone reacts. What you wrote about a missing drink is kept until the developer has handled it, or until you delete your account.',
      'The daily scan count is removed when someone scans on a later day. A drink you delete leaves an empty marker without content, so that your other phones delete it too.',
    ],
  },
  {
    title: 'Your rights',
    text: [
      `You can see, correct, export and delete your data in the app. You can also write to ${SUPPORT_EMAIL} for help with any of this, or to object to how your data is used.`,
      'If you live in the EU you can complain to your data protection authority. In Sweden that is Integritetsskyddsmyndigheten, imy.se.',
    ],
  },
  {
    title: 'Age',
    text: [`${app} is made for people aged 16 and over. Energy drinks are not suitable for children.`],
  },
];

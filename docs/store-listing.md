# Store listing

Texts and answers for App Store Connect and Google Play Console. Limits are in brackets.
Pictures are made from the app with example drinks. Take new ones when screens change.

## Texts

**Name** (30): Buzzotek: Energy Drink Tracker

**Subtitle, App Store** (30): Track, collect and look back

**Short description, Google Play** (80): Log energy drinks, follow your caffeine and spending, and collect every can.

**Keywords, App Store** (100): caffeine,log,can,collection,scanner,wrapped,diary,habit,widget,ratings,statistics,friends

**Description** (4000):

> What did you drink this week, how much caffeine was in it, and what did it cost? Buzzotek knows, and makes a game out of trying something new.
>
> LOG IN SECONDS
> Photograph a can and confirm what the scanner recognised, or pick it from the list. Size, caffeine and price are filled in, and you can change them.
>
> SEE WHERE YOU STAND
> Today's caffeine fills a can on the Home screen, next to a level you choose yourself. Charts show your drinks, caffeine and spending by week, month and year.
>
> ON YOUR LOCK SCREEN
> Widgets for the Home Screen and Lock Screen show today's drinks and caffeine, and one opens the scanner.
>
> FILL THE ALBUM
> More than 180 drinks are waiting in your collection, and every one you try for the first time takes its place. Achievements reward variety, never drinking more.
>
> COMPARE WITH FRIENDS
> Add friends with a code and see which cans they have found that you haven't. If you like, share what you had today and your star ratings, and react with an emoji. Both are off until you switch them on.
>
> YOUR YEAR, WRAPPED
> A recap of every month and year with your top brand, favourite drink, busiest month and more. Share it as a picture if you like.
>
> YOURS
> No ads and no tracking. Use it without an account, or create one to keep your log on several phones. Export or delete everything whenever you want.
>
> The scanner and friends need a free account. The scanner has a daily limit. It can be wrong, so you always confirm.
>
> Buzzotek is not medical advice. Caffeine values can differ between countries, so check the can. Energy drinks are not suitable for children or during pregnancy, and people sensitive to caffeine should be careful.
>
> Buzzotek is independent and not affiliated with any drink brand. Brand names only identify products.

**What's New, version 1.1** (4000):

> - Widgets for your Home Screen and Lock Screen
> - See what friends had today and react, if they share it
> - Rate drinks with stars and see what friends think
> - A small Wrapped for every month
> - Prices in eight currencies
> - Your favourite drink on your profile
> - A note when you log caffeine close to bedtime
> - Missing a drink? Tell us in the app

**Category**: Food & Drink (second choice on the App Store: Lifestyle). Not Medical or Health & Fitness, because the app gives no health advice.

## Web addresses

The website serves them. `npm run site` makes the pages.

- Privacy policy: https://buzzotek.app/privacy.html
- Account deletion: https://buzzotek.app/delete-account.html
- Support, App Store: https://buzzotek.app/support.html
- Marketing, optional: https://buzzotek.app
- Contact email: support@buzzotek.app

## Privacy questions

Tracking: no. Data sold or used for advertising: no. Sent encrypted: yes. People can ask for deletion: yes.

| Data | App Store | Google Play | Why | Linked to the person |
| --- | --- | --- | --- | --- |
| Email address | Contact Info | Personal info | Account | Yes |
| Name, optional | Contact Info | Personal info | App functionality | Yes |
| Drinks, notes, caffeine, prices, ratings | User Content, Other | App activity, other user-generated content | App functionality | Yes |
| Profile picture, optional | Photos or Videos | Photos | App functionality | Yes |
| Photo for the scanner | Photos or Videos | Photos, processed for a moment, shared with a service provider | App functionality | No |
| Account id and friend code | Identifiers, User ID | Personal info, user IDs | App functionality | Yes |
| Friends, requests and blocked people, optional | Contacts (it includes a social graph) | Contacts | App functionality | Yes |
| Reactions, and tips about missing drinks | User Content, Other | App activity, other user-generated content | App functionality | Yes |
| What the scanner recognised and what was logged | User Content, Other | App activity, other user-generated content | App functionality | Yes |

## Age

- Google Play target audience: 16 to 17, and 18 and over. Not designed for children.
- App Store: answer the questions as below, then choose "Override to Higher Age Rating" and 16+, because the privacy policy says 16.

| App Store question | Answer |
| --- | --- |
| User-generated content | Yes. Friends see each other's name and picture, and can choose to share ratings and today's drinks. Reactions are six fixed emoji, there is no text |
| Social media | No. Apple means a feed that spreads content to many people. Here only accepted friends see each other's drinks |
| Messaging and chat, advertising, unrestricted web access | No |
| Shared location, dating and relationships (new, every app must answer by 12 January 2027) | No |
| Parental controls, age assurance | No |
| Health or wellness topics | Yes. The app counts caffeine |
| Medical or treatment information | No |
| Alcohol, tobacco or drug use or references | None. Energy drinks are ordinary groceries |
| Contests, gambling, loot boxes | None. Friends are listed by name and not ranked. Nobody sees a friend's totals |
| Everything else | None |

## Names and pictures from other people

[Guideline 1.2](https://developer.apple.com/app-store/review/guidelines/) asks for four things when people see content from each other:

| Asked for | In the app |
| --- | --- |
| A filter | Offensive names are hidden. Pictures are only shown after both people said yes |
| A way to report | Friends > a person > Report or block |
| A way to block | The same place. Blocked people can be unblocked at the bottom of Friends |
| Contact details | support@buzzotek.app, on the support page and in the privacy policy |

Someone has to read the reports, see "Reports" in the README.

## For the reviewers

> Buzzotek works without an account: open it and choose "Start fresh", then the round button or the list. The scanner and friends need an account. Before the first photo the app says that it goes to OpenAI. To report or block someone: Friends > the person > Report or block. Test account: (email and password of an account made for review). Every result is confirmed by the user. To delete the account: Profile > Delete my account.

Make the review account in the app shortly before submitting. Don't write its password here, because this repository is public.

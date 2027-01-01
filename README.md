<p align="center"><img src=".github/icon.png" width="96" alt="WiseSnack"></p>

# WiseSnack

**Answer lies within, the cookie that is.**

Sharing knowledge is illegal, because only the AI is allowed to be right. You are the warrior monk, last of the wise ones, and you smuggle what you know about a good life in fortune cookies.

WiseSnack is an endless bowl of fortune cookies. Crack one, read it, bake one of your own and pass it on.

## Crumbs

| Action | Crumbs |
|---|---|
| Read a cookie | 5 |
| Write a cookie | 50 |
| Pass a cookie on | 100 |
| Live by one, once a day | 25 |
| Burn a fake | 50 |
| Crack a golden cookie, 1 in 20 | 250 |

- **The Circle:** read one, then write one for twice the pay, then pass one on for three times the pay, all on one day.
- About 1 cookie in 15 is a fake from the Ministry of Correct Knowledge, such as "Happiness is compliance." Burn it. Keeping one costs 100 crumbs, and the Ministry congratulates you. Burning a real one only takes back what reading it paid.
- Golden cookies carry the ten Forbidden Truths. All ten open the monastery library.
- After 20 cookies read without writing one, the golden ones stop until you bake.

## Your own cookies

- A line has 6 to 88 letters. It goes into the bowl and comes back two to five weeks later, when you have forgotten it.
- **Pass on** shows a code that another WiseSnack scans, or copies the line with a link. The link holds the cookie itself, so no server ever sees it. On the PC, paste such a link where you write your own.
- The shelf keeps the slips you like, the ones you wrote and the Truths you found.

## The Warrior Monk

The Warrior Monk stands beside the bowl. Tap the small one at the top for the streak, the year, the wardrobe and the achievements.

- **Daily goal:** read or write one cookie. Every day you reach it, your streak grows by one.
- **Vow of Silence:** a freeze for 400 crumbs. It covers a missed day by itself, or you set it ahead for a holiday. You start with one, every tenth streak day adds one, and you can hold three.
- **Streak rewards:** 10 days bring the Floury Apron, 100 the Jade Beads, 365 the Thundercloud and 1,000 Levitation. Nothing buys them.
- **Wardrobe:** robes, beards, beads and bowls.
- **Achievements:** five, each with crumbs and one thing to wear.

This app calms people down. It sends no reminders, and a lost streak ends without a scene.

## Windows app

- A small tab in a corner of the screen shows how many cookies you read today and unfolds into the page.
- **Big window** and **Start with Windows** are in the settings. The icon beside the clock can quit the app.

## Android app

- A bubble over your other apps opens the bowl in a sheet. Its ring fills in the three steps of The Circle.
- **Pair with PC** scans a pairing code. The same scanner also takes a smuggled cookie, and a link to one opens the app.
- It uses the internet only to reach a connected PC.

## Connect the PC and the phone

Choose **Pair a phone** in the settings on the PC, under **Phone app**. Then choose **Pair with PC** in the settings on the phone, under **PC**, and point the phone at the code.

- Both then share the same bowl, shelf and crumbs. Changes made offline are merged once both are online at the same time.
- Messages are encrypted with keys made from the code. The relay between them cannot read them and stores nothing.
- The relay is the one LaunchWick uses. Without LaunchWick, enter an address under **Relay**.

## Build

| App | Needs | Command |
|---|---|---|
| Windows | .NET SDK 9 or newer | `dotnet publish -c Release -o bin/out` in `windows` |
| Android | Android Studio | `build.bat` in `android` |

`Controls\Run WiseSnack.bat` starts the Windows app. Without it, the page opens in the browser. The page also works by itself: open `index.html`. **Test lab** in the settings shows the rare moments and never touches your real data.

| File | What it holds |
|---|---|
| `logic.js` | Cookies, fakes, The Circle, smuggling, crumbs and merging, without any screen code |
| `fortunes.js` | The lines in the cookies, the Forbidden Truths and the fakes |
| `game.js`, `play.js`, `doll.js` | What all VitaGrade apps share: streak, freezes, heat map, wallet and achievements, the window that shows them, and the 3D character |
| `hero.js` | The Warrior Monk, the wardrobe and the achievements |
| `kit.js` | Storage, Undo, settings, test lab and pairing |
| `app.js` | The bowl, the slip, the writing, the smuggling and the shelf |
| `gl.js`, `fx.js`, `audio.js` | The 3D renderer, the frame loop with its particles, and the sound |
| `sync.js`, `sync.html`, `qr.js` | The encrypted link between the PC and the phone, and its pairing code |
| `windows/`, `android/` | The Windows and the Android app around the page |

`node --test` runs the tests.

## In the hub

[VitaGrade](https://github.com/AntreasKouloumis/VitaGrade) puts the bubbles or tabs of all its apps into one. While it is on, WiseSnack's own bubble or tab stays away and opens from the hub instead. On Windows its page then opens inside the hub's window. Turn the hub off and it comes back.

## License

MIT. Made by [Antreas Kouloumis](https://www.antreaskouloumis.com).

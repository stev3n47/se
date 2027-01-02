# The online room

Two phones, one rope. One of you opens the game, picks **Two phones** and shares the link or the five letters. The other opens it. No sign-up for either of you.

## Put it online

You need two accounts, both free: GitHub, where this repo already is, and [Cloudflare](https://dash.cloudflare.com/sign-up). Only the person who sets it up needs them.

1. In Cloudflare, open **Workers & Pages**, choose **Create application**, and connect this GitHub repo.
2. Name the project `sea-stack-climb`. It has to be the same name as in `wrangler.jsonc`, or the build fails.
3. Leave the build command empty and the deploy command as `npx wrangler deploy`. Turn **Enable Preview builds** off, and leave **Protect with Cloudflare Access** off, or your partner may have to sign in.
4. Press **Deploy**. Cloudflare builds the `main` branch, which is the live version of the game.
5. Open the address it gives you on both phones. From then on, every push to `main` updates the game.

With a terminal instead: run `npx wrangler deploy` in the main folder of the repo.

**What it can take for free:** 100,000 requests a day. Two phones send about 10 small messages a second, so if every message counts as a request that is close to 3 hours of play a day. Cloudflare's price list counts 20 messages as one request, but doesn't say if that is also true for the free plan. Opening the page counts as one request too. Over the limit, the game stops until midnight UTC. It doesn't send a bill. There is also a limit on how long rooms are awake. A page that nobody looks at is therefore let go after ten minutes without a word, so its room can sleep, and it connects again as soon as somebody looks.

## How it works

| File | What it does |
|---|---|
| `match.mjs` | One step of the whole game: the physics, campfires, water, both dying, the end, and the count of falls and rescues. The bottles too. The room and both phones run this same function |
| `room.mjs` | The referee. Seats, pausing, and the clock. Knows nothing about Cloudflare |
| `push.mjs` | Seals and signs an alert for a phone, the way browsers want it |
| `link.mjs` | The phone's side: guesses ahead, and corrects itself when the room answers |
| `worker.mjs` | Connects the room to Cloudflare: one Durable Object per room. It also hands out the page, and fills in the site's own address for the picture under a shared link |
| `site` | That picture, the icons and the home screen settings. `node tools/share-pictures.mjs` makes the pictures from the game's art. `version.txt` is written by `build.py`, and tells an open page that there is a newer one. `sw.js` shows the alerts and calls, and keeps one copy of the page for when there is no internet. The site always comes first |
| `voice.mjs` | The small sound file for a voice in a bottle: made on one phone, checked by the room, played on the other |

- **Your own buttons work at once.** Your phone runs the same step a little ahead of the room and assumes your partner keeps pressing what they pressed last. When the room answers, it starts again from there. Small mistakes glide away instead of jumping.
- **Presses carry the step they belong to,** and your phone runs just far enough ahead for them to arrive in time. On a very slow line your buttons start to feel late instead. The room says a few times when a climb starts, and the phone goes by the earliest word, so a phone that was busy drawing the level doesn't start late.
- **Gone for a second stops the game for both.** A phone that locks says so right away. If you were gone longer than a moment, you both get a 3, 2, 1 to press Hold again.
- **The room remembers.** Your level, the last campfire and the exact spot stay in the room when both phones close. A room nobody opens for 60 days is deleted, or after 400 days if it holds notes or finished climbs. It remembers the last 200 finished climbs, and never drops one your camp still needs.
- **Notes in bottles** are kept in the room, not in this repo. At most 12 can wait, and the last 1,000 you opened can be read again. A phone hears the newest 40, and asks for older ones when you want to see them. Your partner's phone hears how many are waiting, but not what they say until a bottle is open. They belong to your two phones: someone new in the room never sees them. They aren't encrypted, so whoever owns the Cloudflare account could read them.
- **Photos in bottles** go in and out on a separate line, so they never hold up your buttons. The phone makes a photo small first (at most 300 kB) and leaves out what hides in it, like where it was taken. Your partner's phone can only fetch it after the bottle was opened. Take it back or delete it, and the room's copy is gone. Nothing else removes a photo: a room holds 900 photos and voices, and when it is full it says so instead of dropping an old one. Like notes, photos aren't encrypted in the room.
- **Voices in bottles** work the same way as photos. Phones record in different formats and can't always play each other's, so the game makes its own: 24,000 numbers a second, half a byte each, about 120 kB for ten seconds. The quiet before and after is cut off, and a whisper is made louder. The microphone is only on while the red button says Stop, and when a climb starts it goes off by itself. Taking a photo or a voice back out of a bottle first brings it to your phone, and only then does the room delete its copy.
- **A hug takes both of you.** The room passes on that one of you wants one, and says so to both phones when the other does too, within eight seconds. In a climb it first checks that you stand close together. It only changes the picture.
- **Alerts** tell a phone that a note, photo or voice is waiting, when its player isn't in the room. They say who and which room, not what the note says. One alert, then quiet until that player has been back or six hours have passed. The key that signs them is made by the site itself the first time, and stays in Cloudflare's storage: there is nothing to set up. On an iPhone they only work from the home screen icon, on iOS 16.4 or newer.
- **Call your partner.** If you are waiting in the room and your partner has alerts on, one tap rings their phone. At most once every 45 seconds, and a call that can't be delivered within a quarter of an hour is dropped. You hear when it didn't get through.
- **Which bottles are open** is part of the climb, so both phones and the room work it out in the same step.
- **Who you play as** is kept by the room, for each seat, so both phones show the same two. The room never lets you both be the same one. Your phone remembers your choice and takes it along to a new room. The list is `CLIMBERS` in `match.mjs`.
- **Quick signals** go straight to the other phone, at most four a second. They never touch the climb.
- **The ghost is only drawn.** A dead climber's phone sends where its ghost is, at most nine times a second and only while it moves. The room passes that on and never looks at it, so it can't change the climb.
- **Skipping a hard spot takes both of you.** The room counts the falls since the last campfire. From five on, or after four minutes on one stretch, each phone can ask. Once both have, you stand at the next campfire.
- **Your seat is yours.** A room holds two. Your phone keeps a secret for its seat, so you come back as the same climber, also from an icon on your home screen. Once it holds notes, alerts or finished climbs, nobody can just take it. An empty seat without any goes to someone new after a minute.
- **A new phone has to be let in.** It finds the room full, and says which climber it was. The other phone then asks its player, "Is this Otter?". A yes gives the new phone the seat with all its notes, photos, voices and postcards, and the old phone is out. The question waits in the room until it is answered. If you both lose your phones at once, nobody is left to say yes, and you start a new room.
- **Today's climb follows one clock.** Each phone says how far its clock is from UTC, and in a room both go by the later of the two. So a new day starts when it is midnight for both of you. The room also tells each phone the other one's clock, so you can see how late it is there.
- **The play report stays on the phone.** It only counts how a climb went: pictures a second, how long the line takes, falls. You copy it yourself. It holds no names, notes, room letters or addresses.

## Test it

```
node tools/test-physics.mjs           # the physics
node tools/test-online.mjs            # the room and two pretend phones, over good and bad connections
npx wrangler dev --port 8787 --var PUSH_TEST:127.0.0.1:8799     # the real room, on your own computer. The last part lets the alerts be tested
node tools/play-online.mjs            # plays it in two phone-sized browsers. Needs Playwright
node tools/play-safari.mjs            # and in Safari's own engine, the one iPhones use. The file says what it needs
```

# How close are we to Bread & Fred?

Checked 23 December 2026. Eight researchers looked at guides, reviews, patch notes, speedruns and real gameplay footage, and one tested our physics without knowing how it was built. This page is what they found and what changed because of it.

**Short answer:** the climbing itself now matches closely. Before this check it didn't: our rope was too long, and swinging a partner from a plain ledge, their main move, barely worked. What's left is mostly about playing apart, saving, and variety in World 1.

Borrow the way it plays. Keep our own characters, art, names, music and maps.

## The feel, side by side

Sizes are in body heights, so the two games can be compared. Theirs come from stepping through footage: [clips on the Steam page](https://store.steampowered.com/app/1607680/Bread__Fred/) and two Twitch recordings ([one](https://www.twitch.tv/videos/2960386141), [two](https://www.twitch.tv/videos/2961282906)). Most rest on one to three samples, so treat them as good estimates.

| | Theirs | Ours before | Ours now |
|---|---|---|---|
| Rope length | 2.0 | 3.0 | 2.0 |
| Jump height | 2.3 to 2.4 | 1.7 | 2.2 |
| Time to the top of a jump | 0.42 s | 0.39 s | 0.44 s |
| Gravity, per second squared | 22 to 28, or 30 to 38 in a long fall | 23 up, 30 down | 23 up, 24 down |
| One full swing, there and back | about 1.9 s | 2.3 s | about 1.9 s |
| Full circles round the anchor | yes, 0.85 to 1.1 s each | not possible | yes, about 0.9 s each |
| Launch from a plain cliff | both fly | no farther than a jump | both fly |
| Holding a wall | at least 7 s: calm, then straining at 3, slipping at 6 | 2.5 s | 7 s: calm, straining at 3.2, slipping at 5.8 |
| Swinging from someone on a wall | yes | yes | yes |
| Pulling your partner up | about 1.1 per second | 1.9 per second | 1.25 per second |
| Walking back to haul them up | about 1.4 s to the ledge | 1.8 s | 1.2 s |
| Rope and rock | passes behind it | cut through, then bent around it | passes behind it |
| View height | about 12 | 8 | 8, see below |

**Why the rope length matters most.** Their rope is shorter than their jump. You can't use your full jump unless your partner jumps too, so you have to talk. With our old long rope you could each climb alone.

## What changed

- **The launch.** One of you holds, the other hangs and builds up a swing. Jump while holding lets go and jumps at once, and the swing carries you both. From a cliff it crosses 5 tiles with about 750 ms to get the timing right. Press a little early and you crouch until the swing is right. From a tiny foothold it can cross 10.
- **Kicking off walls.** A swing beside a cliff used to stop dead. Now you kick off and keep nearly all your speed, off the underside of a ledge too. I couldn't tell what theirs does here, so this one is our choice.
- **Jumping together.** Four tiles up, or three across, now needs both of you.
- **Dragging.** If you just stand there, a falling partner used to pull you off in about half a second. After playing on real phones that felt like being thrown. Now no swing moves you while you stand still, and only a real drop drags you, slowly enough to press Hold.
- **Two bugs.** A player lifted by the rope could anchor in mid-air. A hanging player could store up speed and then shoot downward. Both are fixed.
- **Levels.** Level 1 now teaches the launch first, as theirs does. The Arch has a tiny foothold for a full-circle launch. Every seeded level is built with at least three gaps that need a launch, a ring, a swing rope or a hanging rock. The test pair finished all 1,500 I tried.

## What already matched

Their early levels use the same ideas ours do: hanging rocks to grab while your partner swings underneath, tiny posts to anchor on, planks that hang and swing, platforms to ride, and short falls at the start.

## What we do differently on purpose

| Theirs | Ours | Why |
|---|---|---|
| Falls can cost over 100 m | About a screen | Lost progress is the critics' most common complaint |
| Wind in gusts you wait for | Steady wind that changes your swing | One reviewer said the gusts slow it to a crawl |
| Checkpoints and Pull are options you turn on | Always on | Reviewers name checkpoints as what helped weaker partners most |
| No grip meter seen | A small bar | You can see a slip coming |
| Falling only costs height, as far as I could find | A fall of more than 11 tiles kills. If only one of you dies, the other drags the body to the end | Your idea. It makes the rope matter even more |
| Single mountain | Many short levels, plus worlds from a word | Easier to fit into an evening |

## What's still missing, most important first

1. **Playing apart has to be solid.** Eight of the ten top negative Steam reviews are about multiplayer failing or crashing. *Built, and tested over pretend bad connections.* Real phones on mobile data are the test that counts. Do that before adding more levels.
2. **Saving.** *Built.* The online room keeps your level, the last campfire and the exact spot, so you can both come back another day.
3. **A way past a spot you're stuck on.** *Built:* after five falls or four minutes on one stretch, the game offers to skip to the next campfire. Still to come: a longer rope or a longer grip for one player. One critic's friend and wife gave up on the first gap after about 20 minutes combined.
4. **Quick signals.** *Built:* "3, 2, 1, go", "you anchor", "I'll anchor", "sorry", and a cheer. All of them work while you're holding on. A dead climber's ghost can use them too, and point at a spot.
5. **Variety in World 1.** Their mines bring carts and moving platforms by the first quarter. Ours save sliding, moving and turning ground for later worlds. Bring one slippery surface and one always-moving platform forward.
6. **How much you can see.** They show about 12 body heights, we show 8. On most new phones, drawing each art pixel as 2 screen pixels instead of 3 gives about 12, but everything gets smaller. Try both.

Smaller things they have: solo play with a rock on the rope, outfits you unlock by finding them, errands for villagers, false walls, a timed finale, and colour-blind settings.

## Seven tests for your first real session

1. The less experienced player clears the first jump and launch within five minutes.
2. Let go at the same point ten times. You land within a body width each time.
3. Fall on purpose five times. You're back within a minute each time.
4. One of you misses a jump ten times. The other saves and pulls them up at least eight times. Then swap.
5. You can both tell when a wall grab is about to fail, five times in a row.
6. On two different networks, you join within a minute and swing for five. Lock one phone for ten seconds, and play carries on.
7. Ten jumps together using only the countdown. At least eight leave together.

## What nobody could find out

- Whether you can jump from a wall in Bread & Fred, or grab again without landing. Ours lets you do both.
- Whether every wall there can be held. Ice seems to be the exception.
- The exact grip time. One hold lasted 7.3 s and may have been let go on purpose.
- Anything about their code or settings. The developers haven't published numbers.

Ten minutes with the [free demo](https://store.steampowered.com/app/1607680/Bread__Fred/) would settle most of these.

## Sources

[Punished Backlog](https://punishedbacklog.com/bread-and-fred-review/), [Shacknews](https://www.shacknews.com/article/135585/bread-and-fred-review-score), [COGconnected](https://cogconnected.com/review/bread-fred-review/), [Checkpoint Gaming](https://checkpointgaming.net/reviews/2023/05/bread-fred-review-co-op-climbing-chaos/), [GameCritix](https://gamecritix.co.uk/bread-fred-review/), [LadiesGamers](https://ladiesgamers.com/bread-and-fred-review/), [Steam's top negative reviews](https://steamcommunity.com/app/1607680/negativereviews/?browsefilter=toprated&filterLanguage=english), [Steam achievements](https://steamcommunity.com/stats/1607680/achievements), a [Steam thread on the first gap](https://steamcommunity.com/app/1607680/discussions/0/3807281795253225204/), [TouchTapPlay](https://www.touchtapplay.com/how-to-swing-and-use-rope-in-bread-and-fred/), the [developer's page](https://www.sandcastlesst.com/games/bread-fred/), their [post on building online play](https://www.sandcastlesst.com/blog/challenges-developing-online-coop-game-bread-and-fred/), and [speedrun.com](https://www.speedrun.com/bread_and_fred).

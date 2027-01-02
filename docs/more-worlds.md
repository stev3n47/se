# More levels, more variety

There are two kinds of world, and they work together.

- **The story world** is made by hand: the seven levels in [`levels.md`](levels.md), with an ending.
- **Seeded worlds** are made from a word. Type anything and you get six levels. There is no end to them.

[`premium.md`](premium.md) is the standard for both.

## Seeded worlds

Open [`preview/seed.html`](../preview/seed.html) and type a word. The same word gives the same world on every phone, so in the game you only need to share the word.

| What changes | Choices |
|---|---|
| Land | Sea stack, wreck, harbour town, glasshouse. Each has its own ground, sky, distance and objects |
| Shape | Climb, crossing, dive, switchback. Never the same shape twice in a row |
| Light | Dawn, day, gold, dusk, night, in that order through a world |
| Moves | Jumps together, launches, tiny footholds, wall climbs, swing ropes, rings, hanging rocks, nets, planks and pull-ups, in a mix that depends on the land. Every level has at least three real swings |
| Difficulty | Rises from level 1 to level 6 |

**How it stays playable.** The generator builds a level one move at a time and keeps the air each move needs clear. If it reaches a dead end it steps back. Then it runs the same check as the hand-made maps. Last, two test climbers have to get from start to finish by pressing buttons, with the game's own [physics](physics.md). If they can't, it starts again. In a test of 1,500 levels, the pair finished all 1,500 and no two were the same. Each is built with at least three gaps that need a launch, a ring, a swing rope or a hanging rock. A level usually takes a fraction of a second to make, and now and then several, so make the next one while you're still climbing.

**What it can't do.** It can't tell if a level is fun, and it doesn't know surprises, jokes or stories. The test climbers never miss and never laugh. No person has played one yet. When it makes a level you love, keep it and polish it by hand:

    node tools/levels.mjs seed "midnight ramen"
    node tools/levels.mjs keep "midnight ramen" 3 copper-rise

If you change the generator, the physics or the distances, every word makes a new world. Once you have a favourite, keep its levels as files.

## What Bread & Fred does

A second look at the game, 23 December 2026. Its variety comes from layers on top of the climb, not from more climbing.

| Layer | In Bread & Fred | In ours |
|---|---|---|
| **Areas** | Four named areas, each with its own look and trouble: snowy foothills, mines with fish carts, a windy stretch, and the last climb ([The Click](https://www.theclick.gg/?p=135503)). The mines also have a lift ([a player's photo guide](https://steamcommunity.com/sharedfiles/filedetails/?id=3030908860)). Ice, mud and moving platforms turn up along the way ([GameTyrant](https://gametyrant.com/news/bread-amp-fred-review-fun-strating-mountain-climbing)) | Every level has its own shape and its own main part |
| **Jobs for characters** | Carry a ball from the village to a hoop in the mines, a lost seal to its owner, a canvas from 231 m up to a painter at 309 m, and a rock from the summit back to the start (same guide) | Three carrying jobs in World 1 |
| **Secrets** | Twelve photos. Some are behind false walls, and one can only be reached by falling ([Kosgames](https://kosgames.com/bread-fred-memories-achievement-guide-44724/)) | Bottles, including some found only by falling |
| **Short races** | Time trials added in May 2024 ([update list](https://steampeaks.com/app/1607680/bread-fred/patches)). A player's [screenshot](https://steamcommunity.com/app/1607680/screenshots/?browsefilter=toprated) shows at least ten of them, with times of about a minute | One short run per level |
| **A second map** | The free Laboratory update, March 2025: a new 666-metre map that opens after you finish the first. It adds switch-powered, launching and turning platforms, five secret puzzle areas, and a last room with four timed puzzles ([Gematsu](https://www.gematsu.com/2025/03/bread-ps5-and-xbox-series-versions-coming-soon)) | New worlds, each with its own parts and colours |

Two things not to borrow. One reviewer said the gusting wind turns the second half into waiting ([Punished Backlog](https://punishedbacklog.com/bread-and-fred-review/)), so our wind is steady and changes your swing instead. Another called losing whole stretches to one missed jump extremely frustrating ([COGconnected](https://cogconnected.com/review/bread-fred-review/)), so ours costs about a screen.

Borrow these ideas, not the characters, art, names or maps.

## Eight level shapes

| Shape | What it feels like | World 1 |
|---|---|---|
| Climb | Tall. Start at the bottom, finish at the top | Tide Line, Gull Ledges, The Light |
| Crossing | Wide. Travel sideways, often over water | The Arch |
| Open | A big space with three jobs you can do in any order | The Nets |
| Dive | Go down first, then find another way up | The Hollow |
| Rooms | A chain of one-screen puzzles. Each door stays open behind you | The Windlass |
| Loop | Change something at the far end, then come back through the same place, now different | Later worlds |
| Ride | The ground moves and you keep up with it | Later worlds |
| Switchback | Floors stacked up. Cross one, climb through the gap at its end, and come back the other way | Seeded worlds |

## The parts box

Each obstacle is a part that works in any level. Build it once, and every later level can use it. Twenty-two parts plus the rope make 253 possible pairs, so new levels come mostly from new combinations.

| Part | What it does | Why it takes two | Art |
|---|---|---|---|
| The rope | Anchor, swing, pull in | One is the anchor, the other is the swing | Drawn in code |
| Rock wall | Cling to it for up to 7 seconds before your hands give out | One clings, the other swings from them. Or one gets over the top and pulls the other up | Drawn in code |
| Swing rope | Hangs from a beam, with two knots to hold | You both ride it, push together, and leap together | Drawn in code |
| Net | Hold on to a wall for a short time | Take turns resting | Ready |
| Lift | Comes when you stand beside it | One rides up and reels in the other | Ready |
| Crumbling plank | Breaks a moment after you step on it | The first one breaks the path for the second | Ready |
| Ring | Hold it in mid-air for as long as you like | One hangs, the other swings from them | Ready |
| Your ring | Only the player with that ribbon can hold it. 1 has one long ribbon, 2 has two short ones | You must take turns leading | Ready |
| Something to carry | A lantern, a chick, a soup pot. The carrier can jump but can't hold | One has the thing, so the other has to be the anchor | To draw |
| Linked lifts | Two lifts on one pulley | Your weight lifts your partner | To draw |
| Crate | Push it, stand on it, or use it as a weight | Do together what one can't | Ready |
| Kelp | You slide unless someone anchors | One anchors, the other crosses | To draw |
| Pull cord | Opens a gate or a ledge while someone holds it | One holds, the other goes, then you find a way to swap | To draw |
| Water wheel | Turns to raise or lower the water | One turns it, the other rides what floats | To draw |
| Turning wheel | Ledges on a slow wheel | Anchor on it and it carries your partner | To draw |
| Steady wind | Always blows the same way. Never gusts | It changes who should swing | To draw |
| Stretched sail | Throws you higher if you jump as it springs back | One lands, the other flies | To draw |
| Washing line | Sags where you stand | Your weight moves your partner's ground | To draw |
| Moving cart | Follows a track and never stops | Get the slower one back on board | To draw |
| Bell | A heavy swing that keeps going | Time it together and it reaches the next one | To draw |
| Lily pad | Sinks slowly, faster with two on it | Don't stand together for long | To draw |
| Knot post | Makes the rope shorter or longer until the next post | Short means close and careful. Long means huge swings | To draw |
| Thirsty plant | Grows into a ledge when watered | One waters, the other climbs as it grows | To draw |

The letters for each part are in [`../levels/parts.json`](../levels/parts.json).

## Extras that need no new maps

**Jobs.** They open once you can carry things, after The Hollow, and give you a reason to go back.

- **The cook's pot** washed up on the beach in Tide Line. Carry it up to the cook at The Nets.
- **The lost chick** is in the yard at The Nets. Carry it up to the roost at the top of Gull Ledges.
- **The lamp glass** is at the bottom of The Hollow. The lighthouse needs it for the ending, so this one is part of the story.

If you fall, whatever you're carrying waits at the last campfire.

**Runs.** One stretch of each level, about a minute long, against your own best time. A faint copy of your best run climbs beside you.

**Twists.** Play a finished level again with one setting changed. Same map, very different climb.

- Short rope, or long rope
- Swapped rings: all of yours become your partner's
- Carry the lantern the whole way, in the dark
- Only the last campfire counts, for when you want it to hurt

## Ideas for three more worlds

The ground, skies and first objects for all three are drawn, in [`../assets/lands`](../assets/lands). The levels below are ideas for hand-made ones. Change the names, the order, or all of it.

### World 2: The Wreck

Colours: deep teal, wet wood, brass.

| Level | Shape | Leans on | The idea |
|---|---|---|---|
| Broken Bow | Crossing | Kelp | A tilted deck where only an anchor stops the slide |
| Cargo Hold | Switchback | Trolley | Trolleys that come and go, three decks up and out into the morning. [The map is there](levels.md#the-wreck-cargo-hold) |
| The Flooded Deck | Open | Water wheel | Raise and lower the water to float things into place |
| The Engine Room | Loop | Turning wheel | Start the engine, then climb back out while it all moves |
| The Masts | Climb | Steady wind | Steady wind that makes swings longer one way and shorter the other |

### World 3: Harbour Town

Colours: warm roofs, washing, paper lanterns.

| Level | Shape | Leans on | The idea |
|---|---|---|---|
| Washing Lines | Crossing | Washing line | Lines sag where you stand, so your partner's ground moves too |
| The Night Market | Open | Something to carry | Three soup ingredients, one cook, and no free hands |
| The Tram | Ride | Moving cart | Climb over a moving tram as the town goes by |
| The Bell Tower | Climb | Bell | Swing on a bell and it swings the next one |
| The Fireworks Barge | Rooms | Stretched sail | Launch each other, then light the finale together |

### World 4: The Glasshouse

Colours: bright green, white iron, warm fog.

| Level | Shape | Leans on | The idea |
|---|---|---|---|
| The Lily Pond | Crossing | Lily pad | Pads sink slowly, and faster with two on them |
| The Roots | Dive | Knot post | Posts that make your rope shorter or longer |
| Sprinkler Works | Rooms | Water wheel | Water a plant and it becomes your next ledge |
| The Hive | Open | Thirsty plant | Carry pollen to wake up three giant flowers |
| The Crown | Climb | The rope | Everything together, up through the glass roof |

That is 22 levels in all. The full list the game reads is [`../levels/world.json`](../levels/world.json).

## What order to build in

1. World 1, Level 1, with a simple ending.
2. **Seeds next.** They only need jumps, launches, wall climbs, swing ropes, rings, nets, planks and pools, so they give you many levels early. Turn on one move at a time as you build it.
3. The rest of World 1, in order.
4. After Level 5: jobs. After Level 7: runs and twists.
5. Hand-made levels for the other lands, only if you both still want more. Start from a seeded level you kept.

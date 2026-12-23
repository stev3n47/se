# What makes it feel premium

Premium doesn't come from having more. It comes from every moment being finished. This page is the standard each level has to meet, whether you made it by hand or grew it from a seed.

You can see most of the look already in [`preview/seed.html`](../preview/seed.html). Its drawing code is a working reference for the game.

## Nine words, and what each one means here

| Word | What you see or feel | Where it lives |
|---|---|---|
| Alive | Birds fly off when you come close, crabs hurry away, smoke rises, fish jump | `life.js` |
| Tactile | Everything answers a touch. Tap a lantern and it swings, tap water and it splashes | `life.js`, `touch()` |
| Kinetic | Real swings with real weight. Nothing follows a drawn line | [`physics.md`](physics.md) |
| Lush | Plants on the ledges, vines underneath, garlands between, all moving in one wind | `bake.js` |
| Artisanal | Planks on threads, a wooden box, a brass plate, clouds on strings | `bake.js`, `template.html` |
| Crisp | Whole pixels only. Sharp jumps. A tight rope is a straight line | `draw.js`, `climb.js` |
| Visceral | A landing has a thump. The rope snaps tight with a creak and a small shake | `climb.js` |
| Juicy | Squash on landing, sparks at a grab, a half-breath of slow motion on a ring | `climb.js` |
| Living diorama | A model in a glass-fronted box, with paper shadows. It pulls back at the end to show the whole thing | `draw.js`, `page.js` |

The files are in [`../preview/seed`](../preview/seed). **Use each effect once per moment.** If everything shakes, nothing does.

## The look

1. **One colour story per land.** Slate and grass, teal and wet wood, terracotta and plaster, white iron and green. The menus take the same colours.
2. **The light moves with you.** A world starts at dawn and ends at night. The last level is lit by campfires and lanterns.
3. **Five layers of depth.** Sky, clouds, far shapes, near shapes, ground. Far ones are paler and move at 6 to 40% of the camera's speed. A climb also has one tall structure standing behind it.
4. **Every flame gives light.** Start from the colour of the hour, add each campfire, lantern and window, then multiply that over the picture. Caves are darker, but you can always see where you can stand.
5. **Nothing floats without a reason.** Rings and swing ropes hang from rock or from a beam. Beams hang on threads, like everything in a toy theatre. Nobody ever swings from thin air.

## The feel

6. **The world notices you.** Grass bends as you pass, lanterns sway, a bell rings if you brush it, planks shed dust, water ripples. Start with grass, dust and lanterns.
7. **The rope always tells the truth.** It sags when slack, lies on ledges, passes behind rock and goes straight when tight. When you pull, it runs through your hands and piles up in a coil at your feet. What you see is what the physics is doing.
8. **You can see trouble coming.** A small bar shrinks and turns orange, sweat flies, your hands shake, and then they slip. In a fall that will kill, white streaks rush past before you land.
9. **Movement never jumps.** When the physics snaps someone onto a ledge or a rope, the drawing eases them there. In the seed page nobody moves more than about 15 pixels in one frame, and that is at the bottom of a full-speed swing.
10. **Sound belongs to the place.** Footsteps on stone, wood, tile and glass. Three layers of music per land: one always plays, one joins as you climb, one is soft by the fire. Layers fade, never cut.

## The moments

11. **Arriving.** The level's name appears once, for about three seconds, at the top where it never covers you.
12. **Resting.** A campfire lights, the music softens, and you can both sit. Nothing asks you to hurry.
13. **Dying.** Funny, never gory. A beat of slow motion, a bonk, stars, crosses for eyes, and a small ghost floats up. Then a second of stillness before the survivor has to pick up the rope. With Reduce Motion on, skip the slow motion.
14. **Finishing.** You both cheer, the camera pulls back, and you see how far you climbed.
15. **No loading screens.** Build the next level in a background worker while you're still climbing. On a computer slowed to a quarter of its speed, the first level took about 3 seconds and all six took 7.

## Before a level counts as finished

| Check | How |
|---|---|
| It can be finished | `node tools/levels.mjs check`, where the test pair has to reach the end |
| One player can finish it with the body | `node tools/levels.mjs alone <level>` |
| It stays smooth on both phones | Play it on both, with 60 frames a second as the target |
| Nothing is cut off, and no text covers a climber | Take a screenshot at every campfire |
| It still works with sound off | Play one run muted |
| It respects Reduce Motion | Turn the setting on and play one run |
| It has one moment you'd tell someone about | If you can't name it, the level isn't done |

The last row matters most. Ten levels you remember beat fifty you don't.

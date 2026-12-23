# What makes it feel premium

Premium doesn't come from having more. It comes from every moment being finished. This page is the standard each level has to meet, whether you made it by hand or grew it from a seed.

You can see most of the look already in [`preview/seed.html`](../preview/seed.html). Its drawing code is a working reference for the game.

## The look

1. **One colour story per land.** Slate and grass, teal and wet wood, terracotta and plaster, white iron and green. The menus take the same colours.
2. **The light moves with you.** A world starts at dawn and ends at night. The last level is lit by campfires and lanterns.
3. **Five layers of depth.** Sky, clouds, far shapes, near shapes, ground. Far ones are paler and move at 6 to 40% of the camera's speed. A climb also has one tall structure standing behind it.
4. **Every flame gives light.** Start from the colour of the hour, add each campfire, lantern and window, then multiply that over the picture. Caves are darker, but you can always see where you can stand.
5. **Nothing floats without a reason.** Rings hang from ropes, ropes hang from rock, stumps stand in the water.

## The feel

6. **The world notices you.** Grass bends as you pass, lanterns sway, a bell rings if you brush it, planks shed dust, water ripples. Start with grass, dust and lanterns.
7. **The rope always tells the truth.** It sags when slack and goes straight when tight. [`plan.md`](plan.md) has the numbers.
8. **Movement never jumps.** No character moves more than about 10 pixels in one frame, except when you go back to a campfire.
9. **Sound belongs to the place.** Footsteps on stone, wood, tile and glass. Three layers of music per land: one always plays, one joins as you climb, one is soft by the fire. Layers fade, never cut.

## The moments

10. **Arriving.** The level's name appears once, for about three seconds, at the top where it never covers you.
11. **Resting.** A campfire lights, the music softens, and you can both sit. Nothing asks you to hurry.
12. **Finishing.** You both cheer, the camera pulls back, and you see how far you climbed.
13. **No loading screens.** Build the next level while you're at the last campfire. A seeded level takes well under a second.

## Before a level counts as finished

| Check | How |
|---|---|
| It can be finished | `node tools/levels.mjs check` |
| It stays smooth on both phones | Play it on both, with 60 frames a second as the target |
| Nothing is cut off, and no text covers a climber | Take a screenshot at every campfire |
| It still works with sound off | Play one run muted |
| It respects Reduce Motion | Turn the setting on and play one run |
| It has one moment you'd tell someone about | If you can't name it, the level isn't done |

The last row matters most. Ten levels you remember beat fifty you don't.

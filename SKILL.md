---
name: explainer-gif
description: Turns a plain English description into a polished looping GIF and MP4 for LinkedIn, in which one picture explains one technical idea through motion. Use this skill whenever the user asks for an animated GIF, an animated explainer, a motion graphic, an animation for a LinkedIn post, or a looping demo of a product, a workflow, an architecture or an AI inference concept, even if they never say the word skill. Also use it to revise a GIF made this way. Do not use it for photographic or AI generated video, for charts that stay still, or for editing existing footage.
---

# Explainer GIF

The user describes an idea. You return a GIF of about 15 to 18 seconds that a stranger can understand on a phone with the sound off. You write one small story file, and the bundled renderer does everything else.

## Workflow

1. Write the storyboard for yourself in three lines, one per beat. Each line names the headline and what physically moves.
2. Read the one example whose motion is closest to the idea, and skip the others. Do not copy its layout for an unrelated idea.

   | File | Pattern | Use it when |
   |---|---|---|
   | `examples/batching.js` | A race between two methods on one scale | One method finishes sooner |
   | `examples/memory.js` | A cursor changes a setting and an object responds | A choice has a visible effect |
   | `examples/speculative.js` | Items move through stations and get checked | Several parts hand work to each other |
   | `examples/kv_cache.js` | A wave changes the state of a grid | Waste or repetition disappears |
   | `examples/latency.js` | An app window with a stopwatch under it | The user's experience needs a time breakdown |

3. Write `story.js` in the working folder.
4. Run `python <skill>/scripts/render.py story.js --out out --check`. It takes a few seconds and produces a contact sheet of 12 frames plus warnings.
5. Open the contact sheet and look at it. Fix what is wrong and run the check again. Use `--check --at 3.0,3.1,3.2` to inspect a fast moment.
6. Run the same command without `--check` to produce the GIF and the MP4.
7. Send the user both files with one sentence about them. Apply their notes to the same story file.

If the request already names the idea, start building. Ask a question only when a wrong guess about the subject would waste the whole render.

## What makes these work

1. **One idea.** The viewer should finish with one sentence in their head. If the description holds two ideas, build the stronger one and offer the other as a second GIF.
2. **Three beats.** Show the problem or the input, then the change, then the result. The headline changes with each beat and states what the viewer is seeing at that moment.
3. **One persistent picture.** Objects travel, fill, shrink and open. They do not get replaced by a new slide. The eye keeps its place, and the motion itself carries the explanation.
4. **A physical metaphor.** Give the idea a body: bricks in a bin, tokens in slots, packets on a belt. Boxes joined by arrows explain very little when they move.
5. **Real numbers.** Compute every number on screen in the story file from stated inputs, as the examples do. A reader will check the arithmetic. Invented data keeps the "Illustrative example" note in the top right corner. Replace that note only when the data is real or when a more precise caveat applies.
6. **A complete first frame.** Feeds often show frame 0 as a still, so it needs the headline and a picture that already makes sense.
7. **Time to read.** A viewer needs about three seconds for each headline before the picture moves on. If the timing feels rushed, raise `pace` in place of editing every time value.
8. **A hold at the end.** Leave the result still for at least three seconds before the loop. The renderer melts the last 0.4 seconds into frame 0.

## Story file

A story file is plain JavaScript with two parts.

```js
const STORY = {
  eyebrow: 'LLM memory sizing',           // small label, top left
  duration: 10,                           // seconds
  beats: [                                // *stars* color the words that matter
    { at: 0,   headline: '70B at FP16 *spills* off one GPU' },
    { at: 3.1, headline: 'INT8 fits, but only *just*' },
  ],
  // optional: note, theme ('graphite' or 'paper'), loopFade, pace (1.5 plays everything 1.5 times slower)
};
function scene(t) { return rect(...) + text(...); }   // returns SVG for time t
```

`scene(t)` must depend on `t` alone. Do not use `Math.random`, `Date`, CSS animation or variables that change between frames, because the renderer jumps to arbitrary times.

The canvas is 1080 by 1350. The picture belongs inside `STAGE`, which spans x 56 to 1024 and y 176 to 1210. The kit draws the headline, the note and the footer.

## Kit

Read `assets/kit.js` when you need a detail. It is short.

| Purpose | Helpers |
|---|---|
| Progress from 0 to 1 between two times | `seg(t, start, end, ease)` with `E.out` for arrivals, `E.in` for drops, `E.io` for moves, `E.back` for pops |
| Values over time | `keys(t, [[time, value], ...])`, `count(t, a, b, from, to)`, `pulse(t, at)`, `lerp`, `clamp` |
| Shapes | `rect`, `circle`, `line`, `path`, `clip(id, x, y, w, h, r, inner)`, `hatch(id, color)` |
| Moving a group | `g(inner, { x, y, rot, s, ox, oy, o })`, where `ox` and `oy` set the pivot |
| Type | `text(x, y, string, { size, w, fill, a, mono, max })`, `rich` for starred words, `width` to measure |
| Ready parts | `chip` for a labelled token, `win` for an app window, `cursor` for clicks, `check` for a tick |
| Colors | `C.bg stage panel deep line ink mute accent blue violet green red onColor` |

Give each color one meaning and keep it for the whole loop. Use `accent` for the thing the headline is about.

## Copy

1. Keep headlines under 36 characters. The check warns when one is too long.
2. Write headlines as plain claims with a verb. "Continuous batching refills slots" works. "Batching optimization" does not.
3. Keep every label at 24 pixels or more. The canvas shrinks to about a third of its size on a phone.
4. Use no emojis and no dashes in on screen text.

## Checking the contact sheet

Look for these faults, because they are the common ones:

1. Text sits on top of other text, or the cursor hides a label.
2. Large areas of the stage stay empty for a whole beat.
3. A headline and the picture beneath it disagree about what is happening.
4. The last three frames differ from each other, which means the result has no hold.
5. Two things move at once and compete for attention.

## Output limits

The renderer keeps the GIF at 400 frames or fewer and 5 MB or less by choosing the frame rate and then the width. LinkedIn caps GIFs in image ads at 250 frames, and some scheduling tools apply the same cap to posts. Use `--max-frames 250` for those. Upload the GIF through the photo button, because the video button does not accept it as a GIF. The MP4 is the fallback when a GIF looks soft or exceeds the limit.

## Brand

`assets/brand.json` holds the footer text, the default theme and the default note. Change it there once for a permanent change. Use the `--theme` flag or the `theme` field for a single GIF.

## Setup on a new machine

`pip install playwright imageio-ffmpeg`, then `playwright install chromium`. Skip the second command if Chrome is installed. The fonts are bundled under the SIL Open Font License.

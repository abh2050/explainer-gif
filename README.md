# explainer-gif

A technical idea such as continuous batching is easy to show in motion and slow to explain in text. Making that motion by hand usually takes an afternoon in an animation tool.

This Claude skill turns a plain English description into a looping GIF and an MP4 that are sized for a LinkedIn feed. Claude writes one short story file. The bundled renderer draws every frame, checks the text for size and fit, and encodes both files.

## Samples

| Continuous batching | Memory for a 70B model |
|---|---|
| ![Static batching takes 27 steps and continuous batching takes 19 steps for the same 12 requests](docs/batching.gif) | ![Weights of a 70B model shrink from 140 GB at FP16 to 35 GB at INT4 on an 80 GB GPU](docs/memory.gif) |

| Speculative decoding | KV cache |
|---|---|
| ![A small model drafts tokens and a large model checks them, producing 12 tokens in 3 large passes](docs/speculative.gif) | ![A KV cache reduces the tokens processed over 8 steps from 60 to 11](docs/kv_cache.gif) |

| Time to first token |
|---|
| <img src="docs/latency.gif" width="420" alt="A chat reply waits 800 ms for its first token and then streams one token every 50 ms"> |

The inputs are illustrative, and each story file computes its results from them. The memory figures count model weights only. The speculative decoding sample assumes which drafted tokens the large model accepts, so its ratio is not a benchmark.

## Install

1. Clone the repository into your Claude Code skills folder.

   ```bash
   git clone https://github.com/abh2050/explainer-gif ~/.claude/skills/explainer-gif
   ```

2. Install the renderer's dependencies.

   ```bash
   pip install playwright imageio-ffmpeg
   playwright install chromium
   ```

3. Ask Claude for a GIF. For example, write "Make an explainer GIF that shows how speculative decoding works."

## Render without Claude

```bash
python scripts/render.py examples/batching.js --out out            # GIF, MP4 and contact sheet
python scripts/render.py examples/batching.js --out out --check    # contact sheet and warnings only
python scripts/render.py examples/batching.js --out out --theme paper
```

## How it works

1. A story file defines the headlines and a function `scene(t)` that returns the picture at time `t`.
2. The renderer opens the story in a headless browser and captures one image for each frame.
3. It warns about small text, long headlines and labels that run off the canvas.
4. It encodes the GIF within 250 frames and 5 MB, and it lowers the frame rate or the width when a story needs more room.

## Make it yours

Edit `assets/brand.json` to change the footer, the default theme and the note in the top right corner. The colors live at the top of `assets/kit.js`.

The bundled fonts, Schibsted Grotesk and Spline Sans Mono, use the SIL Open Font License. The license text is in `assets/fonts/OFL.txt`.

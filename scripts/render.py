#!/usr/bin/env python3
"""Render a story file to a looping GIF, an MP4 and a contact sheet.

  python render.py story.js --out out/            full render
  python render.py story.js --out out/ --check    contact sheet and warnings only (fast)
  python render.py story.js --out out/ --check --at 2.1,2.3,2.5    look closely at chosen times

Needs: playwright with Chromium (or an installed Chrome) and ffmpeg (or pip install imageio-ffmpeg).
"""
import argparse, base64, json, math, os, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "assets"

def ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe: return exe
    try:
        import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        sys.exit("ffmpeg is missing. Run: pip install imageio-ffmpeg")

def page_html(story, theme):
    b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
    face = lambda n, f: f"@font-face{{font-family:{n};font-weight:100 900;src:url(data:font/woff2;base64,{b64(A/'fonts'/f)})}}"
    brand = json.loads((A / "brand.json").read_text())
    pick = f"C = THEMES[{json.dumps(theme)} || STORY.theme || BRAND.theme];"
    return (f"<!doctype html><meta charset=utf-8><style>{face('KitSans','sans.woff2')}{face('KitMono','mono.woff2')}"
            "body{margin:0}svg{display:block}</style><svg id=root width=1080 height=1350 viewBox='0 0 1080 1350'></svg>"
            f"<script>const BRAND={json.dumps(brand)};\n{(A/'kit.js').read_text()}\n</script><script>{story}\n{pick}</script>")

def launch(p):
    for kw in ({}, {"channel": "chrome"}, {"executable_path": shutil.which("google-chrome") or shutil.which("chromium") or "/none"}):
        try: return p.chromium.launch(**kw)
        except Exception as e: err = e
    sys.exit(f"No browser found. Run: playwright install chromium\n{err}")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("story"); ap.add_argument("--out", default="out"); ap.add_argument("--name")
    ap.add_argument("--check", action="store_true"); ap.add_argument("--at"); ap.add_argument("--theme", default="")
    ap.add_argument("--max-mb", type=float, default=5); ap.add_argument("--max-frames", type=int, default=400)
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); name = a.name or Path(a.story).stem; ff = ffmpeg()
    tmp = Path(tempfile.mkdtemp())
    run = lambda *c: subprocess.run([ff, "-v", "error", "-y", *map(str, c)], check=True)
    try:
        with sync_playwright() as p:
            br = launch(p); pg = br.new_page(viewport={"width": 1080, "height": 1350})
            errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.set_content(page_html(Path(a.story).read_text(), a.theme))
            if errs: sys.exit("Story failed to load: " + errs[0])
            pg.evaluate("Promise.all(['500 20px KitSans','700 20px KitSans','500 20px KitMono'].map(f=>document.fonts.load(f)))")
            pace = pg.evaluate("STORY.pace || 1"); dur = pg.evaluate("STORY.duration")   # pace 1.5 plays the story 1.5 times slower
            def shot(t, f):
                pg.evaluate("t=>renderAt(t)", t); pg.screenshot(path=str(f))
            # contact sheet: 12 evenly spaced moments, or the times asked for
            ts = [float(x) for x in a.at.split(",")] if a.at else [dur * (i + .5) / 12 for i in range(12)]
            if not a.at: ts[0] = 0
            for i, t in enumerate(ts): shot(t, tmp / f"c{i:03d}.png")
            cols = min(4, len(ts)); rows = math.ceil(len(ts) / cols)
            run("-i", tmp / "c%03d.png", "-vf", f"scale=480:-1,tile={cols}x{rows}:padding=8", "-frames:v", 1, out / f"{name}_sheet.png")
            for i in range(int(dur * 5)): pg.evaluate("t=>{renderAt(t);lint(t)}", i / 5)
            warn = pg.evaluate("[...WARN]")
            print("sheet:", out / f"{name}_sheet.png", " times:", ", ".join(f"{t:.1f}" for t in ts))
            print("\n".join("WARNING " + w for w in warn) or "no warnings")
            if a.check: return
            # GIF delays are whole hundredths of a second, so only these rates play at true speed
            total = dur * pace
            delay = next((d for d in (5, 6, 8, 10, 12, 15, 20) if round(total * 100 / d) <= a.max_frames), 20)
            n = round(total * 100 / delay)
            for i in range(n): shot(i * delay / 100 / pace, tmp / f"f{i:04d}.png")
            br.close()
        rate = f"100/{delay}"; src = ("-framerate", rate, "-i", tmp / "f%04d.png"); gif = out / f"{name}.gif"
        for w in (1080, 960, 864, 720, 600):
            run(*src, "-vf", f"scale={w}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", "-loop", 0, gif)
            mb = gif.stat().st_size / 1e6
            if mb <= a.max_mb: break
        run(*src, "-c:v", "libx264", "-crf", 16, "-pix_fmt", "yuv420p", "-movflags", "+faststart", out / f"{name}.mp4")
        print(f"gif: {gif}  {w}px wide, {n} frames, {100/delay:.1f} fps, {total:.1f}s, {mb:.2f} MB" + ("" if mb <= a.max_mb else "  OVER THE SIZE LIMIT"))
        print(f"mp4: {out / (name + '.mp4')}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
main()

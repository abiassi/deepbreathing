"""Offline Studio auditions and receipt-gated blind comparisons."""
import argparse
import base64
import hashlib
import html
import json
import secrets
import subprocess
import tempfile
from pathlib import Path

import numpy as np

from analyze import db, decode, loudness


def run(*args, data=None):
    return subprocess.run(args, input=data, stdout=subprocess.PIPE, check=True).stdout


def ffmpeg(*args, data=None):
    return run("ffmpeg", "-v", "error", "-xerror", *args, data=data)


def measure(path):
    if not path.is_file():
        raise ValueError(f"missing audio: {path.name}")
    samples, _ = decode(path)
    if not samples.size or not np.isfinite(samples).all():
        raise ValueError(f"empty or invalid audio: {path.name}")
    rms = db(np.sqrt(np.mean(samples ** 2)))
    if rms < -60:
        raise ValueError(f"silent audio: {path.name} ({rms:.1f} dBFS RMS)")
    levels = loudness(path)
    stats = dict(rms_dbfs=rms, peak_dbfs=db(np.abs(samples).max()),
                 dc=float(np.abs(samples.mean(axis=0)).max()),
                 clipped=int((np.abs(samples) >= 1).sum()),
                 lufs_i=levels["lufs"], true_peak_dbtp=levels["true_peak_db"])
    if (not np.isfinite(list(stats.values())).all() or stats["clipped"]
            or stats["true_peak_dbtp"] >= 0 or stats["dc"] > .01):
        raise ValueError(f"unsafe signal: {path.name} {stats}")
    return stats


def render(folder, assets, soundscape):
    from playwright.sync_api import sync_playwright

    folder.mkdir(parents=True)
    bundle = run("node", "--input-type=module", "-e", """
        import { createRequire } from 'node:module';        const require = createRequire(import.meta.url);        const { build } = await import(require.resolve('vite', {paths:[require.resolve('vitest')]}));
        const [result] = await build({configFile:false, logLevel:'error', publicDir:false,
          build:{write:false, lib:{entry:'scripts/audio-lab/studio-render.ts',
            name:'Studio', formats:['iife']}}});
        process.stdout.write(result.output[0].code);
    """).decode()
    report = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page()

        def respond(route):
            stem = route.request.url.split("/")[-1]
            if not stem:
                route.fulfill(content_type="text/html", body="<title>Studio</title>")
            else:
                if stem not in stems:
                    route.fulfill(status=404, body="Missing stem")
                    return
                route.fulfill(content_type="audio/wav", body=stems[stem])

        stems = {}
        for path in assets.glob("ambient-*.m4a" if soundscape == "ambient" else "v2-*.m4a"):
            measure(path)
            stems[path.stem] = ffmpeg("-i", path, "-c:a", "pcm_f32le", "-f", "wav", "-")
        page.route("https://studio.invalid/**", respond)
        page.goto("https://studio.invalid/")
        page.add_script_tag(content=bundle)
        for mode, label in [("Box", "Box"), ("Sigh", "Sigh"), ("Relax", "4-7-8")]:
            for pace in [.5, 1, 2]:
                encoded = page.evaluate("opts => Studio.render(opts)", dict(mode=mode, pace=pace, soundscape=soundscape))
                for variant, effect in [("Full", "anull"), ("Phone", "highpass=f=280")]:
                    path = folder / f"{label}-{pace}x-{variant}.wav"
                    ffmpeg("-f", "f32le", "-ar", "44100", "-ac", "2", "-i", "-",
                           "-af", effect, "-c:a", "pcm_f32le", path, data=base64.b64decode(encoded))
                    report[path.name] = measure(path)
                    print(path.name, report[path.name], flush=True)
        browser.close()
    (folder / "qa.json").write_text(json.dumps(report, indent=2))


def digest(path):
    if not path.is_file():
        raise ValueError(f"missing audio: {path.name}")
    return hashlib.sha256(path.read_bytes()).hexdigest()


def speech(digits):
    words = "zero one two three four five six seven eight nine".split()
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "probe.aiff"
        run("say", "-v", "Samantha", "-r", "145", "-o", path,
            " ".join(words[int(d)] for d in digits))
        measure(path)
        return mono(path)


def mono(path):
    return ffmpeg("-i", path, "-ac", "1", "-ar", "24000", "-f", "s16le", "-")


def blind(folder, clips):
    if len(clips) < 2 or len(set(p.name for p in clips)) != len(clips):
        raise ValueError("use at least two distinct clip names")
    for clip in clips:
        measure(clip)
    folder.mkdir(mode=0o700, parents=True)
    public = folder / "listen"
    public.mkdir()
    key = {}
    secrets.SystemRandom().shuffle(clips)
    for index, clip in enumerate(clips, 1):
        label = f"{index:02}"
        clean = folder / f"{label}.wav"
        ffmpeg("-i", clip, "-map_metadata", "-1", "-c:a", "pcm_f32le", clean)
        code = f"{secrets.randbelow(1000000):06}"
        # Check the actual downmix separately so speech cannot mask a silent candidate.
        body = mono(clean)
        if not body or db(np.sqrt(np.mean((np.frombuffer(body, '<i2') / 32768.) ** 2))) < -60:
            raise ValueError(f"silent listening downmix: {label}")
        audio = public / clean.name
        packet = bytes(24000).join([speech(code[:3]), body, speech(code[3:])])
        ffmpeg("-f", "s16le", "-ar", "24000", "-ac", "1", "-i", "-", audio, data=packet)
        key[label] = dict(name=clip.name, code=code, packet=digest(audio), clean=digest(clean))
    (folder / ".key.json").write_text(json.dumps(key))
    print("Send only listen/*.wav as audio. Return each label and its six spoken digits.")


def verify(folder, answers=None):
    key = json.loads((folder / ".key.json").read_text())
    receipt = folder / "receipt.json"
    if (folder / "rejected").exists():
        raise ValueError("round closed, start a fresh blind round")
    try:
        if answers is None:
            if not receipt.exists():
                raise ValueError("missing receipt, no grade accepted")
            answers = json.loads(receipt.read_text())
        if not key or answers != {k: v["code"] for k, v in key.items()}:
            raise ValueError("missing or incorrect spoken codes, discard all grades")
        for label, item in key.items():
            clean = folder / f"{label}.wav"
            audio = folder / "listen" / clean.name
            measure(audio)
            if digest(audio) != item["packet"] or digest(clean) != item["clean"]:
                raise ValueError(f"changed audio: {label}")
    except (ValueError, subprocess.CalledProcessError):
        (folder / "rejected").touch()
        raise
    receipt.write_text(json.dumps(answers))
    return key


def board(folder, key, matrix):
    def card(path, name):
        # A seekable output lets FFmpeg write the duration into the FLAC header.
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "clip.flac"
            ffmpeg("-i", path, "-map_metadata", "-1", "-sample_fmt", "s16", target)
            data = base64.b64encode(target.read_bytes()).decode()
        return (f'<article>{html.escape(name)}<audio controls preload="metadata" '
                f'src="data:audio/flac;base64,{data}"></audio></article>')

    parts = ["""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Studio listening room</title>
<style>
body{max-width:880px;margin:6vh auto;padding:0 20px;background:#f4f3ec;color:#193e37;font:16px system-ui}
h1{font:normal clamp(32px,6vw,54px) Georgia;margin-bottom:0}p{line-height:1.55}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}
article{background:white;border-radius:16px;padding:18px;font-weight:550;overflow-wrap:anywhere}
audio{display:block;width:100%;margin-top:12px}h2{margin-top:2em}h3{font-weight:500}
</style><h1>Studio listening room</h1><p>Play one clip at a time. Starting another pauses the last.</p>
<h2>Blind round · revealed</h2><section>"""]
    for label, item in key.items():
        parts.append(card(folder / f"{label}.wav", f"{label} · {item['name']}"))
    parts.append("</section>")
    if matrix:
        parts.append("<p>Rates are relative to normal breathing. Phone approximates an iPhone speaker "
                     "with a 280 Hz high-pass filter.</p>")
        for mode in ["Box", "Sigh", "4-7-8"]:
            parts.append(f"<h2>{mode}</h2>")
            for pace in [.5, 1, 2]:
                parts.append(f"<h3>{pace}×</h3><section>")
                for variant in ["Full", "Phone"]:
                    parts.append(card(matrix / f"{mode}-{pace}x-{variant}.wav", variant))
                parts.append("</section>")
    parts.append("""<script>document.addEventListener('play', e => {
      for (const a of document.querySelectorAll('audio')) if (a !== e.target) a.pause();
    }, true)</script></html>""")
    (folder / "board.html").write_text("".join(parts))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(required=True, dest="command")
    for name in ["render", "blind", "receipt", "grade"]:
        sub = commands.add_parser(name)
        sub.add_argument("folder", type=Path)
        if name == "render":
            sub.add_argument("--soundscape", choices=["melodic", "ambient"], default="melodic")
            sub.add_argument("--assets", type=Path, default=Path("public/audio/studio"))
        elif name == "blind":
            sub.add_argument("clips", nargs="+", type=Path)
        elif name == "receipt":
            sub.add_argument("codes", help='JSON by clip, e.g. {"01":"123456","02":"456789"}')
        else:
            sub.add_argument("verdict", type=Path, help="JSON with one listening note per label")
            sub.add_argument("--matrix", type=Path)
    args = parser.parse_args()
    folder = args.folder
    if args.command == "render":
        render(folder, args.assets, args.soundscape)
    elif args.command == "blind":
        blind(folder, args.clips)
    elif args.command == "receipt":
        verify(folder, json.loads(args.codes))
        print("PASS receipt. Submit blind notes before reveal.")
    else:
        key = verify(folder)
        notes = json.loads(args.verdict.read_text())
        if (not isinstance(notes, dict) or notes.keys() != key.keys()
                or not all(isinstance(v, str) and v.strip() for v in notes.values())):
            raise ValueError("need a blind verdict for every label")
        verdict = folder / "verdict.json"
        if verdict.exists():
            if json.loads(verdict.read_text()) != notes:
                raise ValueError("blind verdict already locked")
        else:
            with verdict.open("x") as out:
                json.dump(notes, out)
        board(folder, key, args.matrix)
        reveal = {label: item["name"] for label, item in key.items()}
        (folder / "reveal.json").write_text(json.dumps(reveal))
        print("PASS", reveal, folder / "board.html")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"REJECT: {error}")

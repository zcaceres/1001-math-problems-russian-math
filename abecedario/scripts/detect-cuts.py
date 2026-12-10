"""Detect word utterance boundaries in a human recording and update recording.json.

Usage:
  # Preview detected cuts for a full 75-word D48 recording:
  python3 scripts/detect-cuts.py /path/to/words.m4a --source words

  # Preview detected cuts for a single letter's new words (e.g. letter A = 9 words):
  python3 scripts/detect-cuts.py /path/to/letter-a.m4a --source words-a --letter a

  # Write cuts into recording.json AND export normalized MP3s + checksums:
  python3 scripts/detect-cuts.py /path/to/words.m4a --source words --apply --export

Requires Python 3 and ffmpeg. Source M4A files stay outside the repository.
"""

import argparse
from array import array
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
AUDIO_SOURCES = ROOT / "scripts" / "audio-sources"
D48_WORDS = AUDIO_SOURCES / "d48-words.json"
RECIPE = AUDIO_SOURCES / "recording.json"
SPLITTER = ROOT / "scripts" / "split-recording.py"
SAMPLE_RATE = 48000


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def decode_pcm(path: Path, sample_rate: int) -> array:
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(path),
        "-map", "0:a:0", "-ac", "1", "-ar", str(sample_rate),
        "-f", "f32le", "pipe:1",
    ])
    samples = array("f", raw)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def rms_db(samples: array, start: int, end: int) -> float:
    n = max(end - start, 1)
    energy = sum(samples[i] * samples[i] for i in range(start, end)) / n
    return 10.0 * math.log10(max(energy, 1e-12))


def detect_utterances(
    samples: array,
    rate: int,
    threshold_db: float,
    min_silence_s: float,
    min_speech_s: float,
    pad_s: float,
) -> list[tuple[float, float]]:
    win = round(0.01 * rate)  # 10ms frames
    total_frames = len(samples) // win
    active = [rms_db(samples, f * win, (f + 1) * win) > threshold_db for f in range(total_frames)]

    # Bridge brief internal drops (like stop consonants /p/, /t/, /k/) shorter than min_silence_s.
    min_gap_frames = round(min_silence_s / 0.01)
    bridged = active[:]
    i = 0
    while i < len(bridged):
        if not bridged[i]:
            j = i
            while j < len(bridged) and not bridged[j]:
                j += 1
            if i > 0 and j < len(bridged) and (j - i) < min_gap_frames:
                for k in range(i, j):
                    bridged[k] = True
            i = j
        else:
            i += 1

    # Extract contiguous speech spans above min_speech_s.
    min_speech_frames = round(min_speech_s / 0.01)
    duration = len(samples) / rate
    spans: list[tuple[float, float]] = []
    i = 0
    while i < len(bridged):
        if bridged[i]:
            j = i
            while j < len(bridged) and bridged[j]:
                j += 1
            if (j - i) >= min_speech_frames:
                start = max(0.0, i * 0.01 - pad_s)
                end = min(duration, j * 0.01 + pad_s)
                if spans and start < spans[-1][1]:
                    midpoint = round((spans[-1][1] + start) / 2, 3)
                    spans[-1] = (spans[-1][0], midpoint)
                    start = midpoint
                spans.append((round(start, 3), round(end, 3)))
            i = j
        else:
            i += 1
    return spans


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("recording", type=Path, help="Path to source M4A/WAV recording")
    parser.add_argument("--source", required=True, help="Source key to register in recording.json (e.g. words or words-a)")
    parser.add_argument("--letter", help="Optional single letter (a,e,i,o,u,m,p,s,l) to match only that letter's new words")
    parser.add_argument("--threshold-db", type=float, default=-34.0, help="Frame RMS threshold in dBFS (default: -34)")
    parser.add_argument("--min-silence", type=float, default=0.35, help="Minimum pause between words in seconds (default: 0.35)")
    parser.add_argument("--min-speech", type=float, default=0.14, help="Minimum utterance duration in seconds (default: 0.14)")
    parser.add_argument("--pad", type=float, default=0.06, help="Pause padding on each side in seconds (default: 0.06)")
    parser.add_argument("--apply", action="store_true", help="Write detected source & clips into recording.json")
    parser.add_argument("--export", action="store_true", help="Run split-recording.py immediately after --apply")
    args = parser.parse_args()

    word_manifest = json.loads(D48_WORDS.read_text())
    expected = word_manifest["newWords"]
    if args.letter:
        expected = [item for item in expected if item["letter"] == args.letter]
        if not expected:
            raise SystemExit(f"No D48 words found for letter {args.letter!r}")

    rec_path = args.recording.expanduser().resolve(strict=True)
    samples = decode_pcm(rec_path, SAMPLE_RATE)
    duration = len(samples) / SAMPLE_RATE
    digest = sha256(rec_path)

    spans = detect_utterances(
        samples,
        SAMPLE_RATE,
        threshold_db=args.threshold_db,
        min_silence_s=args.min_silence,
        min_speech_s=args.min_speech,
        pad_s=args.pad,
    )

    print(f"Source: {rec_path.name} ({duration:.3f}s, sha256={digest[:12]}...)")
    print(f"Detected {len(spans)} utterances (expected {len(expected)}):")
    for idx, (start, end) in enumerate(spans):
        label = expected[idx]["id"] if idx < len(expected) else "???"
        print(f"  {idx + 1:2d}. {label:12s} {start:7.3f}–{end:7.3f}s ({end - start:.2f}s)")

    if len(spans) != len(expected):
        raise SystemExit(
            f"Count mismatch: detected {len(spans)} utterances, expected {len(expected)}. "
            "Adjust --threshold-db or --min-silence and re-run."
        )

    if not args.apply:
        print("\nDry run complete. Re-run with --apply (and optionally --export) to update recording.json.")
        return

    recipe = json.loads(RECIPE.read_text())
    recipe["sources"][args.source] = {
        "filename": rec_path.name,
        "sha256": digest,
        "kind": "human-recording",
        "decodedSampleRate": SAMPLE_RATE,
        "decodedDurationSeconds": round(duration, 6),
    }

    new_ids = {item["id"] for item in expected}
    recipe["clips"] = [clip for clip in recipe["clips"] if clip["id"] not in new_ids]
    for item, (start, end) in zip(expected, spans):
        recipe["clips"].append({
            "id": item["id"],
            "source": args.source,
            "kind": "word",
            "text": item["text"],
            "start": start,
            "end": end,
        })

    RECIPE.write_text(json.dumps(recipe, indent=2, ensure_ascii=False) + "\n")
    print(f"Updated {RECIPE.relative_to(ROOT)} with {len(expected)} clips under source {args.source!r}.")

    if args.export:
        subprocess.run([sys.executable, str(SPLITTER), str(rec_path)], check=True)


if __name__ == "__main__":
    main()

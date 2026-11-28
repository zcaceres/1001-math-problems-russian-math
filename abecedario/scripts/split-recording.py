"""Export human-recorded clips from one or more source M4A files. Requires Python 3 and ffmpeg.

Usage: python3 scripts/split-recording.py /path/to/source.m4a [more-sources.m4a ...]

Original recordings are read-only and stay outside the repository. Cut times refer
to decoded PCM seconds, not the M4A container's encoder-delay timestamps. Each
supplied file is matched by SHA-256 against `recording.json`'s `sources` map; only
clips from the supplied source(s) are re-exported, while clips from other sources
are verified unchanged against `recording-checksums.json`.
"""

import argparse
from array import array
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RECIPE = ROOT / "scripts" / "audio-sources" / "recording.json"
CHECKSUMS = RECIPE.with_name("recording-checksums.json")
OUTPUT = ROOT / "public" / "audio"


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def decode(path, sample_rate):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-xerror", "-i", str(path),
        "-map", "0:a:0", "-ac", "1", "-ar", str(sample_rate),
        "-f", "f32le", "pipe:1",
    ])
    samples = array("f", raw)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def peak_db(samples):
    peak = max(map(abs, samples), default=0)
    return 20 * math.log10(max(peak, 1e-12))


def prepare_source_clips(source_id, source_spec, clips, processing, samples):
    rate = source_spec["decodedSampleRate"]
    duration = len(samples) / rate
    if abs(duration - source_spec["decodedDurationSeconds"]) > 0.01:
        raise ValueError(f"{source_id}: decoded duration changed; recheck the cut boundaries.")
    if processing["targetPeakDbfs"] > -6:
        raise ValueError("Keep at least 6 dB of headroom before MP3 encoding.")
    prepared = []
    previous_end = 0
    for clip in clips:
        name, start, end = clip["id"], clip["start"], clip["end"]
        if not all(math.isfinite(value) for value in [start, end]):
            raise ValueError(f"{name}: cut times must be finite")
        if not 0 <= previous_end <= start < end <= duration:
            raise ValueError(f"{name}: overlapping or out-of-range cut")
        if end - start < 0.1 or end - start > 3:
            raise ValueError(f"{name}: unexpected utterance duration")
        previous_end = end
        segment = samples[round(start * rate):round(end * rate)]
        gain = processing["targetPeakDbfs"] - peak_db(segment)
        if gain > processing["maxGainDb"]:
            raise ValueError(f"{name}: clip is too quiet; check the source/cut")
        # Cuts should land in pauses, not on speech.
        edge = round(0.02 * rate)
        if max(peak_db(segment[:edge]), peak_db(segment[-edge:])) > peak_db(segment) - 26:
            raise ValueError(f"{name}: speech may touch a cut boundary")
        prepared.append((clip, rate, segment, gain))
    return prepared


def encode(segment, source_rate, gain, settings, destination):
    duration = len(segment) / source_rate
    fade = settings["fadeSeconds"]
    if sys.byteorder != "little":
        segment = segment[:]
        segment.byteswap()
    # Raw PCM has no source-device metadata. Only gain and tiny fades in the
    # surrounding pauses are applied; the spoken content is not synthesized.
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-xerror",
        "-f", "f32le", "-ar", str(source_rate), "-ac", "1", "-i", "pipe:0",
        "-af", (
            f"volume={gain:.8f}dB,afade=t=in:d={fade},"
            f"afade=t=out:st={duration - fade}:d={fade},"
            f"aresample={settings['outputSampleRate']},asetpts=N/SR/TB"
        ),
        "-map_metadata", "-1", "-codec:a", "libmp3lame",
        "-b:a", f"{settings['bitrateKbps']}k", str(destination),
    ], input=segment.tobytes(), check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "sources",
        type=Path,
        nargs="+",
        help="One or more original M4A recordings (not copied into the repo)",
    )
    args = parser.parse_args()
    recipe = json.loads(RECIPE.read_text())
    existing_checksums = json.loads(CHECKSUMS.read_text()) if CHECKSUMS.exists() else {"clips": {}}

    ids = set()
    for clip in recipe["clips"]:
        name = clip["id"]
        if not re.fullmatch(r"[a-z][a-z0-9-]*", name) or name in ids:
            raise ValueError(f"Invalid or duplicate clip ID: {name}")
        if clip["source"] not in recipe["sources"]:
            raise ValueError(f"{name}: unknown source {clip['source']!r}")
        ids.add(name)

    by_sha = {spec["sha256"]: source_id for source_id, spec in recipe["sources"].items()}
    matched_sources = {}
    for raw_path in args.sources:
        path = raw_path.expanduser().resolve(strict=True)
        digest = sha256(path)
        source_id = by_sha.get(digest)
        if source_id is None:
            raise ValueError(
                f"{path.name}: source checksum {digest} does not match any source in recording.json."
            )
        matched_sources[source_id] = (path, digest)

    prepared = []
    for source_id, (path, _) in matched_sources.items():
        source_spec = recipe["sources"][source_id]
        source_clips = [clip for clip in recipe["clips"] if clip["source"] == source_id]
        samples = decode(path, source_spec["decodedSampleRate"])
        prepared.extend(prepare_source_clips(source_id, source_spec, source_clips, recipe["processing"], samples))

    checksums = {
        "sourcesSha256": {source_id: spec["sha256"] for source_id, spec in recipe["sources"].items()},
        "recipeSha256": sha256(RECIPE),
        "clips": {},
    }

    # Verify untouched clips from sources not passed on this run still exist and match.
    for clip in recipe["clips"]:
        if clip["source"] in matched_sources:
            continue
        name = clip["id"]
        prior = existing_checksums.get("clips", {}).get(name)
        existing_file = OUTPUT / f"{name}.mp3"
        if prior is None or not existing_file.exists():
            raise ValueError(
                f"{name}: missing existing clip/checksum from source {clip['source']!r}; pass that source file too."
            )
        if sha256(existing_file) != prior["sha256"]:
            raise ValueError(f"{name}: existing MP3 does not match recorded checksum.")
        checksums["clips"][name] = prior

    # Render and validate all new clips before replacing any app audio.
    with tempfile.TemporaryDirectory(prefix=".recording-", dir=OUTPUT.parent) as temporary:
        temporary = Path(temporary)
        for clip, source_rate, segment, gain in prepared:
            name = clip["id"]
            output = temporary / f"{name}.mp3"
            encode(segment, source_rate, gain, recipe["processing"], output)
            decoded = decode(output, recipe["processing"]["outputSampleRate"])
            duration = len(decoded) / recipe["processing"]["outputSampleRate"]
            peak = peak_db(decoded)
            if abs(duration - (clip["end"] - clip["start"])) > 0.005:
                raise ValueError(f"{name}: encoded duration does not match the cut")
            if not -10 <= peak <= -3:
                raise ValueError(f"{name}: unexpected encoded peak ({peak:.2f} dBFS)")
            checksums["clips"][name] = {
                "sha256": sha256(output),
                "durationSeconds": round(duration, 6),
                "peakDbfs": round(peak, 2),
                "gainDb": round(gain, 2),
            }
            print(f"{name:9} [{clip['source']}] {clip['start']:5.2f}–{clip['end']:5.2f}s  {duration:.2f}s  peak {peak:.1f} dBFS")

        if sha256(RECIPE) != checksums["recipeSha256"]:
            raise ValueError("The recipe changed during export; no app audio was replaced.")
        for source_id, (path, digest) in matched_sources.items():
            if sha256(path) != digest:
                raise ValueError(f"{source_id}: source changed during export; no app audio was replaced.")

        # Preserve recipe clip order in recording-checksums.json.
        checksums["clips"] = {clip["id"]: checksums["clips"][clip["id"]] for clip in recipe["clips"]}

        OUTPUT.mkdir(parents=True, exist_ok=True)
        for clip, _, _, _ in prepared:
            (temporary / f"{clip['id']}.mp3").replace(OUTPUT / f"{clip['id']}.mp3")
        CHECKSUMS.write_text(json.dumps(checksums, indent=2) + "\n")

    print(f"Exported {len(prepared)} human-recorded clips ({len(checksums['clips'])} total verified). Original recordings unchanged.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))

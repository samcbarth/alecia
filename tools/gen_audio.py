"""Generate MP3s for every Spanish string in tools/audio_jobs.json with Microsoft neural voices (edge-tts, free).
Skips files that already exist, so re-running after content edits only makes the new ones.
Run: node tools/build_content.js && python tools/gen_audio.py
"""
import asyncio, json, os, sys
import aiohttp.resolver as _r, aiohttp.connector as _c
_r.DefaultResolver = _c.DefaultResolver = _r.ThreadedResolver  # aiodns cannot reach DNS on this Windows box
import edge_tts  # needs edge-tts >= 7.4 (older versions get HTTP 403)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio")
os.makedirs(OUT, exist_ok=True)
jobs = json.load(open(os.path.join(ROOT, "tools", "audio_jobs.json"), encoding="utf-8"))
todo = [j for j in jobs if not os.path.exists(os.path.join(OUT, j["hash"] + ".mp3"))]
print(f"{len(jobs)} jobs, {len(todo)} to generate", flush=True)
failed = []


async def one(sem, j, i):
    async with sem:
        path = os.path.join(OUT, j["hash"] + ".mp3")
        # single words read a touch slower so learners hear every sound
        rate = "-10%" if len(j["text"].split()) <= 2 else "-5%"
        for attempt in range(4):
            try:
                await edge_tts.Communicate(j["text"], j["voice"], rate=rate).save(path + ".tmp")
                os.replace(path + ".tmp", path)
                if i % 100 == 0:
                    print(f"{i}/{len(todo)}", flush=True)
                return
            except Exception as e:
                err = e
                await asyncio.sleep(1.5 * (attempt + 1))
        failed.append((j["text"], str(err)))


async def main():
    sem = asyncio.Semaphore(8)
    await asyncio.gather(*(one(sem, j, i) for i, j in enumerate(todo)))


asyncio.run(main())
for f in os.listdir(OUT):
    if f.endswith(".tmp"):
        os.remove(os.path.join(OUT, f))
print(f"done, {len(failed)} failed")
for t, e in failed[:20]:
    print("FAILED:", t, e)
sys.exit(1 if failed else 0)

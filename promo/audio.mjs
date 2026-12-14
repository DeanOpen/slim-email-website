// Makes the promo's soundtrack with ElevenLabs and puts it on the video:
//   node promo/audio.mjs [video.mp4] [out.mp4]
// It speaks each voiceover line, makes the sound effects and a music bed from promo/script.json, then mixes them with
// ffmpeg: music under the voice (ducked while it speaks), effects on their cues, loudness at -14 LUFS for the web.
// Generated audio is cached in promo/audio/ by request, so changing one line only pays for that line.
// Needs ELEVENLABS_API_KEY in the environment or in .env at the repo root, and ffmpeg.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const root = fileURLToPath(new URL("..", import.meta.url));
const script = JSON.parse(readFileSync(`${here}script.json`, "utf8"));
const video = process.argv[2] ?? `${here}slim-email-promo-video.mp4`;
const out = process.argv[3] ?? `${here}slim-email-promo.mp4`;
const cache = `${here}audio/`;
mkdirSync(cache, { recursive: true });

function apiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  const env = existsSync(`${root}.env`) ? readFileSync(`${root}.env`, "utf8") : "";
  const match = /^ELEVENLABS_API_KEY=(.*)$/m.exec(env);
  if (!match) throw new Error("Set ELEVENLABS_API_KEY in .env at the repo root.");
  return match[1].trim().replace(/^["']|["']$/g, "");
}
const KEY = apiKey();

/** POSTs to ElevenLabs and saves the audio, unless the same request was made before. */
async function generate(kind, path, body) {
  const file = `${cache}${kind}-${createHash("sha256").update(path + JSON.stringify(body)).digest("hex").slice(0, 16)}.mp3`;
  if (existsSync(file)) return file;
  const response = await fetch(`https://api.elevenlabs.io${path}`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${kind}: HTTP ${response.status} ${(await response.text()).slice(0, 300)}`);
  writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  console.log(`made ${kind}: ${file.split("/").pop()}`);
  return file;
}
const seconds = file => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());

// Voice, one request per line, each told what comes before and after it so the delivery flows.
const { voice } = script;
const lines = [];
for (const [i, line] of script.lines.entries()) {
  const file = await generate("voice", `/v1/text-to-speech/${voice.id}?output_format=mp3_44100_128`, {
    text: line.text,
    model_id: voice.model,
    voice_settings: { stability: voice.stability, similarity_boost: voice.similarity_boost },
    previous_text: script.lines[i - 1]?.text,
    next_text: script.lines[i + 1]?.text,
  });
  lines.push({ ...line, file, length: seconds(file) });
}
// A line that runs into the next one needs a later start or fewer words; say so rather than overlap.
for (const [i, line] of lines.entries()) {
  const next = lines[i + 1]?.at ?? script.duration;
  const end = line.at + line.length;
  console.log(`${line.at.toFixed(1).padStart(5)}s  ${line.length.toFixed(2)}s  ${end > next - .15 ? "OVERLAPS  " : ""}${line.text}`);
}

// Effects, one sound per kind.
// A key without the Sound Effects permission still gets voice and music; the effects are left out.
const sfx = {};
let cues = script.cues;
try {
  for (const [name, def] of Object.entries(script.sfx)) {
    sfx[name] = await generate(`sfx-${name}`, "/v1/sound-generation?output_format=mp3_44100_128", {
      text: def.prompt, duration_seconds: def.seconds, prompt_influence: .6, model_id: "eleven_text_to_sound_v2",
    });
  }
} catch (error) {
  if (!/missing the permission/.test(error.message)) throw error;
  console.warn("No sound effects: the API key needs the Sound Effects permission. Mixing voice and music only.");
  cues = [];
}

// Music bed, as long as the film.
// Without the Music permission the film gets silence under the voice.
let music;
try {
  music = await generate("music", "/v1/music?output_format=mp3_44100_128", {
    prompt: script.music.prompt, music_length_ms: Math.round(script.duration * 1000), model_id: "music_v2_5", force_instrumental: true,
  });
} catch (error) {
  if (!/missing the permission/.test(error.message)) throw error;
  console.warn("No music: the API key needs the Music permission. Mixing without it.");
  music = `${cache}silence.mp3`;
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `anullsrc=r=44100:cl=stereo`, "-t", String(script.duration), music]);
}

// Mix: voice lines and effects placed on the timeline; music ducks under the voice and fades at both ends.
const inputs = [music, ...lines.map(line => line.file), ...cues.map(cue => sfx[cue.sfx])];
const parts = [];
const ms = s => Math.max(0, Math.round(s * 1000));
lines.forEach((line, i) => parts.push(`[${i + 1}:a]adelay=${ms(line.at)}:all=1,volume=1.0[v${i}]`));
cues.forEach((cue, i) => parts.push(`[${i + 1 + lines.length}:a]adelay=${ms(cue.at)}:all=1,volume=${script.sfx[cue.sfx].volume}[s${i}]`));
parts.push(`${lines.map((_, i) => `[v${i}]`).join("")}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${script.duration},asplit=2[voice][key]`);
parts.push(`[0:a]volume=${script.music.volume},afade=t=in:d=1.5,afade=t=out:st=${script.duration - 3}:d=3,apad=whole_dur=${script.duration}[bed]`);
parts.push(`[bed][key]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=400[ducked]`);
if (cues.length) {
  parts.push(`${cues.map((_, i) => `[s${i}]`).join("")}amix=inputs=${cues.length}:normalize=0,apad=whole_dur=${script.duration}[fx]`);
  parts.push(`[ducked][voice][fx]amix=inputs=3:normalize=0,atrim=0:${script.duration},loudnorm=I=-14:TP=-1.5:LRA=11[mix]`);
} else {
  parts.push(`[ducked][voice]amix=inputs=2:normalize=0,atrim=0:${script.duration},loudnorm=I=-14:TP=-1.5:LRA=11[mix]`);
}
const soundtrack = `${cache}soundtrack.m4a`;
execFileSync("ffmpeg", ["-y", "-v", "error", ...inputs.flatMap(file => ["-i", file]), "-filter_complex", parts.join(";"), "-map", "[mix]", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", soundtrack], { stdio: "inherit" });

if (existsSync(video)) {
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", video, "-i", soundtrack, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "copy", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
  console.log(`wrote ${out}`);
} else {
  console.log(`wrote ${soundtrack} (no video at ${video} to put it on)`);
}

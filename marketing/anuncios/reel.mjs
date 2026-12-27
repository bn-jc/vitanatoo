// Makes a reel's video (1080x1920, 30 fps, with its message sounds) and its cover
// from its own page (reel-helio.html) or its entry in reels.js (reel-pdf). Needs ffmpeg.
//   node marketing/anuncios/reel.mjs reel-helio
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const here = fileURLToPath(new URL(".", import.meta.url));
const name = process.argv[2] ?? "reel-helio";
const FPS = 30, RATE = 48000;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
const own = existsSync(`${here}${name}.html`);
await page.goto(own ? `file://${here}${name}.html#still` : `file://${here}reels.html?r=${name.replace("reel-", "")}#still`);
await page.waitForFunction(() => window.REEL);
await page.evaluate(() => document.fonts.ready);
const { total, cover, sounds } = await page.evaluate(() => window.REEL);

// The sounds, made here from sine waves: nobody else's audio, so nothing to license.
const samples = new Float32Array(Math.ceil(total * RATE));
function tone(at, from, to, length, volume) {
  let phase = 0;
  const n = Math.floor(length * RATE), start = Math.floor(at * RATE);
  for (let i = 0; i < n && start + i < samples.length; i++) {
    const k = i / n;
    phase += (2 * Math.PI * (from + (to - from) * k)) / RATE;
    samples[start + i] += Math.sin(phase) * volume * Math.min(1, i / 200) * (1 - k) ** 2;
  }
}
const SOUNDS = {
  tap: (at) => tone(at, 1400, 1100, 0.05, 0.25),
  sent: (at) => tone(at, 420, 880, 0.13, 0.35),
  received: (at) => { tone(at, 880, 880, 0.16, 0.3); tone(at + 0.09, 1175, 1175, 0.28, 0.3); },
  slide: (at) => tone(at, 180, 520, 0.4, 0.22),
  note: (at, semitones) => { const f = 440 * 2 ** (semitones / 12); tone(at, f, f, 0.3, 0.26); },
  yes: (at) => tone(at, 1319, 1319, 0.22, 0.16),
  end: (at) => [262, 330, 392, 523].forEach((f, i) => tone(at + i * 0.07, f, f, 1.9, 0.17)),
};
for (const [kind, ...args] of sounds) SOUNDS[kind](...args);
const wav = Buffer.alloc(44 + samples.length * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + samples.length * 2, 4); wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write("data", 36); wav.writeUInt32LE(samples.length * 2, 40);
samples.forEach((s, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
const sound = `${here}${name}.wav`;
writeFileSync(sound, wav);

const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", `${FPS}`, "-i", "-", "-i", sound,
  "-vf", "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
  "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-movflags", "+faststart", `${here}${name}.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
for (let i = 0; i < Math.round(total * FPS); i++) {
  await page.evaluate((t) => window.draw(t), i / FPS);
  if (!ffmpeg.stdin.write(await page.screenshot({ type: "jpeg", quality: 96 }))) await once(ffmpeg.stdin, "drain");
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, "close");
rmSync(sound);
await page.evaluate((t) => window.draw(t), cover);
await page.screenshot({ path: `${here}${name}-capa.jpg`, type: "jpeg", quality: 92 });
await browser.close();
process.exitCode = code ?? 1;

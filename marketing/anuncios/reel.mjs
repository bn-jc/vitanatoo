// Makes reel-helio.mp4 (1080x1920, 30 fps, with its message sounds) and its cover
// from reel-helio.html. Needs ffmpeg.
//   node marketing/anuncios/reel.mjs
import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const here = fileURLToPath(new URL(".", import.meta.url));
const FPS = 30, RATE = 48000;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`file://${here}reel-helio.html#still`);
await page.evaluate(() => document.fonts.ready);
const { T, OK } = await page.evaluate(() => window.REEL);

// The sounds, made here from sine waves: nobody else's audio, so nothing to license.
const samples = new Float32Array(Math.ceil(T.total * RATE));
function tone(at, from, to, length, volume) {
  let phase = 0;
  const n = Math.floor(length * RATE), start = Math.floor(at * RATE);
  for (let i = 0; i < n && start + i < samples.length; i++) {
    const k = i / n;
    phase += (2 * Math.PI * (from + (to - from) * k)) / RATE;
    samples[start + i] += Math.sin(phase) * volume * Math.min(1, i / 200) * (1 - k) ** 2;
  }
}
const sent = (at) => tone(at, 420, 880, 0.13, 0.35);
const received = (at) => { tone(at, 880, 880, 0.16, 0.3); tone(at + 0.09, 1175, 1175, 0.28, 0.3); };
tone(T.paste, 1400, 1100, 0.04, 0.2);
sent(T.send); received(T.r1); received(T.r2); sent(T.sorry);
tone(T.cut, 180, 520, 0.4, 0.22);
tone(T.tap, 1400, 1100, 0.05, 0.25);
for (let i = 0; i < 6; i++) tone(T.rows + i * 0.17, 440 * 2 ** ([0, 2, 4, 7, 9, 12][i] / 12), 440 * 2 ** ([0, 2, 4, 7, 9, 12][i] / 12), 0.3, 0.26);
for (const at of Object.values(OK)) tone(at, 1319, 1319, 0.22, 0.16);
for (const [i, f] of [262, 330, 392, 523].entries()) tone(T.end + 0.35 + i * 0.07, f, f, 1.9, 0.17);
const wav = Buffer.alloc(44 + samples.length * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + samples.length * 2, 4); wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write("data", 36); wav.writeUInt32LE(samples.length * 2, 40);
samples.forEach((s, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
const sound = `${here}reel-helio.wav`;
writeFileSync(sound, wav);

const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", `${FPS}`, "-i", "-", "-i", sound,
  "-vf", "scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "17",
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
  "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-movflags", "+faststart", `${here}reel-helio.mp4`], { stdio: ["pipe", "inherit", "inherit"] });
for (let i = 0; i < Math.round(T.total * FPS); i++) {
  await page.evaluate((t) => window.draw(t), i / FPS);
  if (!ffmpeg.stdin.write(await page.screenshot({ type: "jpeg", quality: 96 }))) await once(ffmpeg.stdin, "drain");
}
ffmpeg.stdin.end();
const [code] = await once(ffmpeg, "close");
rmSync(sound);
await page.evaluate((t) => window.draw(t), T.sorry - 0.3);
await page.screenshot({ path: `${here}reel-helio-capa.jpg`, type: "jpeg", quality: 92 });
await browser.close();
process.exitCode = code ?? 1;

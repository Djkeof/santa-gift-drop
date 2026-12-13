import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const targetPath = resolve('public/assets/audio/bgm.mp3');
const BGM_URL =
  'https://upload.wikimedia.org/wikipedia/commons/4/4d/Jingle_Bells_%28ISRC_USUAN1100187%29.mp3';

async function main() {
  if (existsSync(targetPath)) {
    console.log('[ensure-bgm] Local bgm.mp3 already present.');
    return;
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  console.log('[ensure-bgm] Fetching CC-BY 3.0 Jingle Bells BGM for production bundle...');

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(BGM_URL, {
      headers: { 'User-Agent': 'SantaGiftDropGame/1.0 (https://vercel.com)' },
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(targetPath, buf);
    console.log(`[ensure-bgm] Bundled bgm.mp3 (${buf.length} bytes).`);
  } catch (err) {
    console.warn(
      `[ensure-bgm] Could not pre-bundle bgm.mp3 (${String(err)}); runtime CDN fallback will be used.`
    );
  }
}

void main();

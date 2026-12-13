'use strict';
// node build/make-icon.js: build/icon.svg 원본을 여러 크기로 렌더링해
// 모든 프레임이 투명 알파를 가진 PNG-압축 build/icon.ico 를 생성한다.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SVG = path.join(__dirname, 'icon.svg');
const ICO = path.join(__dirname, 'icon.ico');
const SIZES = [16, 24, 32, 48, 64, 128, 256];

async function main() {
  const src = fs.readFileSync(SVG);
  const frames = [];
  for (const s of SIZES) {
    // 256px 기준 SVG를 고해상도로 래스터화한 뒤 각 크기로 축소해 작은 프레임도 선명하게 유지.
    frames.push(await sharp(src, { density: 288 })
      .resize(s, s, { kernel: 'lanczos3' })
      .ensureAlpha()
      .png()
      .toBuffer());
  }
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let off = header.length;
  frames.forEach((buf, i) => {
    const e = 6 + 16 * i;
    header[e] = SIZES[i] % 256;
    header[e + 1] = SIZES[i] % 256;
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(buf.length, e + 8);
    header.writeUInt32LE(off, e + 12);
    off += buf.length;
  });
  fs.writeFileSync(ICO, Buffer.concat([header, ...frames]));
  console.log(`${ICO}: ${SIZES.join('/')}px`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});


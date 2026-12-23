// Renders the four phone screens shown in Products (自分たちでも、つくっています。) on the top page:
//   assets/products/hoikunowa-line.webp   ほいくのわ: the facility's LINE talk room, with the real rich menu
//                                         (assets/works/raykids/richmenu-parent.webp) docked at the bottom
//   assets/products/hoikunowa-techo.webp  ほいくのわ: the real 保育手帳 screen (assets/works/raykids/parent-techo.webp)
//   assets/products/aidiet-chat.webp      AIダイエットコーチ: the screen cut out of the store picture
//   assets/products/aidiet-home.webp        (lp/ai-diet-coach/images/shots/jp_02_chat.jpg, jp_01_home.jpg)
// Each is one whole iPhone screen (390 x 844 points), with the status bar, the Dynamic Island and the home
// indicator drawn in, so the page only has to put a frame round it.
// Not part of the site. Run from anywhere, with the preview server up (python3 -m http.server 8765 in the site):
//   NODE_PATH=<a node_modules with playwright> node tools/products/screens.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const SITE = path.resolve(__dirname, '..', '..');
const BASE = 'http://127.0.0.1:8765/';
const OUT = path.join(SITE, 'assets', 'products');

const statusIcons = (ink) => `
  <svg width="18" height="12" viewBox="0 0 18 12" fill="${ink}"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
  <svg width="16" height="12" viewBox="0 0 16 12" fill="${ink}"><path d="M8 2.2c2.4 0 4.6.9 6.3 2.5l1.2-1.3A10.6 10.6 0 0 0 8 .4 10.6 10.6 0 0 0 .5 3.4l1.2 1.3A9 9 0 0 1 8 2.2zm0 3.6c1.4 0 2.8.5 3.8 1.4L13 5.9A7.5 7.5 0 0 0 8 4 7.5 7.5 0 0 0 3 5.9l1.2 1.3c1-.9 2.4-1.4 3.8-1.4zM8 9.4a2 2 0 0 0-1.4.6L8 11.6 9.4 10A2 2 0 0 0 8 9.4z"/></svg>
  <svg width="27" height="12" viewBox="0 0 27 12" fill="${ink}"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="${ink}" opacity=".4"/><rect x="2" y="2" width="17" height="8" rx="2"/><path d="M24.5 4v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" opacity=".5"/></svg>`;

// the status bar (time left, icons right), the island over it, the home indicator at the foot
const chrome = (ink, home, bar = true) => `
  ${bar ? `<div class="sb"><b style="color:${ink}">9:41</b><span>${statusIcons(ink)}</span></div>` : ''}
  <i class="island"></i><i class="home" style="background:${home}"></i>`;

const WA = `<svg viewBox="0 0 48 48"><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M24 6 A18 18 0 0 1 39.6 33" stroke="#ef8c8c"/><path d="M36 37.4 A18 18 0 0 1 10 35.6" stroke="#3fa7a3"/><path d="M7.4 31 A18 18 0 0 1 18.4 6.9" stroke="#f2b632"/></g></svg>`;
const ico = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="#1d2129" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

const screens = [
  {
    file: 'hoikunowa-line.webp', scale: 2,
    body: `
      <div class="line">
        ${chrome('#111', '#111')}
        <header class="lh">
          <span class="lh__back">${ico('<path d="M15 4 7 12l8 8"/>')}</span>
          <b>ほいくのわ保育園</b>
          <span class="lh__icons">${ico('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>')}${ico('<path d="M6.6 3.8h2.8l1.6 4-2 1.3a11 11 0 0 0 5.9 5.9l1.3-2 4 1.6v2.8a2 2 0 0 1-2.2 2A16.6 16.6 0 0 1 4.6 6a2 2 0 0 1 2-2.2z"/>')}${ico('<path d="M4 6.5h16M4 12h16M4 17.5h16"/>')}</span>
        </header>
        <div class="talk">
          <span class="day">今日</span>
          <div class="msg"><span class="av">${WA}</span><p class="b">ご予約が確定しました ✅<br>11/4（水）9:00〜14:00<br>当日お待ちしています。</p><small>8:05</small></div>
          <div class="msg msg--me"><small>既読<br>8:06</small><p class="b">ありがとうございます！</p></div>
          <div class="msg"><span class="av">${WA}</span><p class="b">今日の連絡帳が届きました 📒<br>給食：完食　午睡：12:30〜14:00</p><small>15:10</small></div>
        </div>
        <img class="rich" src="${BASE}assets/works/raykids/richmenu-parent.webp" alt="">
        <div class="bar">${ico('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>')}<span>メニュー ▼</span></div>
      </div>`,
  },
  {
    file: 'hoikunowa-techo.webp', scale: 2,
    body: `
      <div class="techo">
        ${chrome('#111', '#111')}
        <img src="${BASE}assets/works/raykids/parent-techo.webp" alt="">
      </div>`,
  },
  // the store pictures: the screen is x 68–531, y 260–1262 of 600 x 1298; drawn at its own resolution (464 px wide)
  ...[['aidiet-chat.webp', 'jp_02_chat.jpg'], ['aidiet-home.webp', 'jp_01_home.jpg']].map(([file, src]) => ({
    file, scale: 464 / 390,
    body: `
      <div class="store">
        <img src="${BASE}lp/ai-diet-coach/images/shots/${src}" alt="">
        ${chrome('#fff', 'rgb(255 255 255 / 0.82)', false)}
      </div>`,
  })),
];

const CSS = `
  * { box-sizing: border-box; margin: 0; }
  body { background: #fff; }
  .scr { position: relative; width: 390px; height: 844px; overflow: hidden; font-family: "Noto Sans JP", sans-serif; }
  .scr > div { position: absolute; inset: 0; }
  .sb { position: absolute; z-index: 3; inset: 0 0 auto; height: 47px; display: flex; align-items: center; justify-content: space-between; padding: 4px 28px 0 50px; }
  .sb b { font: 600 16.5px/1 -apple-system, "SF Pro Text", "Montserrat", sans-serif; letter-spacing: -0.01em; }
  .sb span { display: flex; gap: 6px; align-items: center; }
  .island { position: absolute; z-index: 4; left: 50%; top: 11px; width: 124px; height: 36px; margin-left: -62px; border-radius: 18px; background: #000; }
  .home { position: absolute; z-index: 4; left: 50%; bottom: 8px; width: 134px; height: 5px; margin-left: -67px; border-radius: 3px; }

  .line { display: flex; flex-direction: column; background: #fff; }
  .line .sb { background: #fff; }
  .lh { display: flex; align-items: center; gap: 8px; height: 52px; margin-top: 47px; padding: 0 12px 0 8px; border-bottom: 1px solid #e6e8eb; }
  .lh svg { width: 22px; height: 22px; display: block; }
  .lh b { flex: 1; font-size: 17px; font-weight: 700; color: #111; letter-spacing: 0.01em; }
  .lh__icons { display: flex; gap: 16px; }
  .talk { flex: 1; display: flex; flex-direction: column; justify-content: flex-end; gap: 14px; padding: 12px 12px 16px; background: #8fb0d9; }
  .day { align-self: center; padding: 3px 11px; border-radius: 99px; background: rgb(0 0 0 / 0.16); color: #fff; font-size: 12px; font-weight: 500; }
  .msg { display: flex; align-items: flex-end; gap: 6px; }
  .msg--me { justify-content: flex-end; }
  .av { flex: none; align-self: flex-start; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: #fff; }
  .av svg { width: 24px; height: 24px; }
  .b { max-width: 252px; padding: 9px 13px; border-radius: 18px; background: #fff; color: #111; font-size: 14px; line-height: 1.55; font-weight: 400; }
  .msg:not(.msg--me) .b { border-top-left-radius: 5px; }
  .msg--me .b { background: #8de05b; border-top-right-radius: 5px; }
  .msg small { color: #3f5675; font-size: 10.5px; line-height: 1.3; text-align: right; }
  .rich { display: block; width: 390px; height: 263px; }
  .bar { display: flex; align-items: center; height: 81px; padding: 0 0 34px 14px; border-top: 1px solid #e6e8eb; background: #fff; }
  .bar svg { width: 24px; height: 24px; }
  .bar span { flex: 1; margin-right: 38px; text-align: center; font-size: 14px; font-weight: 500; color: #333; }

  .techo { background: #fbf9ec; }
  .techo .sb { background: #fff; }
  .techo img { position: absolute; top: 47px; left: 0; width: 390px; height: auto; }

  .store { background: #111; }
  .store img { position: absolute; left: ${-68 * 390 / 464}px; top: ${-260 * 390 / 464}px; width: ${600 * 390 / 464}px; height: auto; }
`;

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const s of screens) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: s.scale });
    await p.setContent(`<!doctype html><html lang="ja"><head><meta charset="utf-8">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Montserrat:wght@600&display=swap">
      <style>${CSS}</style></head><body><div class="scr">${s.body}</div></body></html>`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    const png = await p.locator('.scr').screenshot({ type: 'png' });
    // PNG -> WebP in the page (canvas), quality 0.86
    const webp = await p.evaluate(async (b64) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + b64;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.86).split(',')[1];
    }, png.toString('base64'));
    const out = path.join(OUT, s.file);
    fs.writeFileSync(out, Buffer.from(webp, 'base64'));
    console.log('wrote', path.relative(SITE, out), Math.round(fs.statSync(out).size / 1024) + ' KB');
    await p.close();
  }
  await b.close();
})();

const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://localhost:5173';
const OUT = process.argv[2] || 'demo-out';
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  // Tutor room + two other pretend learners, made through the tutor server's API
  const api = (p, o = {}) => fetch('http://localhost:3001/api' + p, { ...o, headers: { 'Content-Type': 'application/json', ...(o.headers || {}) } }).then(r => r.json());
  const room = await api('/rooms', { method: 'POST' });
  const others = [['signup', 'code', 'scamText', 'recover', 'scamCall'], ['signup', 'code']];
  for (const [i, done] of others.entries()) await api(`/rooms/${room.code}/learners/demo00000000000000000${i}`, { method: 'PUT', body: JSON.stringify({ done }) });

  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } });
  const events = [];
  let t0 = null;
  await context.exposeBinding('__log', (_s, e) => events.push({ ...e, t: (Date.now() - t0) / 1000 }));
  await context.addInitScript(({ tutor }) => {
    // Settings for the recording: normal voice speed, and the tutor room saved
    try {
      if (!localStorage.getItem('practice-street-demo')) {
        localStorage.setItem('practice-street-demo', '1');
        localStorage.setItem('practice-street', JSON.stringify({ done: [], settings: { textSize: 'm', theme: 'paper', font: 'clear', spacing: 'normal', autoRead: true, voiceSpeed: 'normal', calm: false, voice: true }, workshop: null }));
        localStorage.setItem('practice-street-tutor', JSON.stringify(tutor));
      }
    } catch {}
    // Log every recording the app plays, so the real audio can be laid on the video
    const play = HTMLMediaElement.prototype.play;
    window.__playing = 0;
    HTMLMediaElement.prototype.play = function () {
      const a = this, src = a.src;
      window.__playing++;
      window.__log({ type: 'play', src, rate: a.playbackRate });
      let over = false;
      const end = (type) => () => { if (over) return; over = true; window.__playing--; window.__log({ type, src }); };
      a.addEventListener('ended', end('ended'), { once: true });
      a.addEventListener('pause', end('stop'), { once: true });
      a.addEventListener('error', end('error'), { once: true });
      return play.call(this);
    };
    // Learner speech is simulated for the recording (headless browsers have no microphone)
    Object.defineProperty(navigator, 'mediaDevices', { get: () => undefined });
    window.__heard = [];
    class FakeRec {
      start() {
        const said = window.__heard.shift();
        this._t = setTimeout(() => {
          if (!said) return this.onerror?.({ error: 'no-speech' });
          const words = said.split(' ');
          let i = 0;
          const step = () => {
            i++;
            const r = [{ transcript: words.slice(0, i).join(' ') }];
            r.isFinal = i === words.length;
            this.onresult?.({ results: [r] });
            if (!r.isFinal) this._t = setTimeout(step, 220); else this.onend?.();
          };
          step();
        }, 1400);
      }
      stop() { clearTimeout(this._t); this.onend?.(); }
      abort() { clearTimeout(this._t); this.onerror?.({ error: 'aborted' }); }
    }
    window.SpeechRecognition = FakeRec;
    window.webkitSpeechRecognition = FakeRec;
    // Caption bar for the video
    window.__caption = (text, sub) => {
      let el = document.getElementById('demo-cap');
      if (!el) {
        el = document.createElement('div');
        el.id = 'demo-cap';
        el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:99999;background:rgba(17,24,39,.92);color:#fff;font:600 22px/1.3 system-ui,sans-serif;padding:12px 22px;border-radius:14px;max-width:80%;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none;transition:opacity .3s';
        document.body.appendChild(el);
      }
      if (!text) { el.style.opacity = 0; return; }
      el.style.opacity = 1;
      el.innerHTML = text + (sub ? `<div style="font-weight:400;font-size:16px;opacity:.85;margin-top:3px">${sub}</div>` : '');
    };
  }, { tutor: room });

  const page = await context.newPage();
  t0 = Date.now();
  const wait = (ms) => page.waitForTimeout(ms);
  const cap = (t, s) => page.evaluate(([t, s]) => window.__caption(t, s), [t, s]).catch(() => {});
  const quiet = async (max = 15000, after = 400) => {
    await wait(300);
    const end = Date.now() + max;
    while (Date.now() < end && await page.evaluate(() => window.__playing > 0)) await wait(150);
    await wait(after);
  };
  const click = async (loc) => { await loc.scrollIntoViewIfNeeded(); await loc.hover(); await wait(250); await loc.click(); };
  const btn = (name) => page.getByRole('button', { name, exact: false }).first();
  const nav = (path) => page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);

  const flash = async (name) => {
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'demo-flash'; d.style.cssText = 'position:fixed;inset:0;background:#000;z-index:999999'; document.body.appendChild(d); });
    await wait(700);
    await page.evaluate(() => document.getElementById('demo-flash').remove());
    marks[name] = (Date.now() - t0) / 1000;
    await wait(300);
  };
  const marks = {};
  const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });

  try {
    // 1. Welcome
    await page.goto(BASE + '/');
    await flash('start');
    await cap('Meet Margaret, 74', 'Penny the coin welcomes her to Practice Street');
    await quiet(14000, 300);
    await click(btn("Let's start"));
    // 2. Street + join the workshop
    await cap('A pretend high street', 'Every shop is practice. You can’t lose any money');
    await wait(3500);
    await click(page.getByRole('button', { name: /Join a workshop/ }));
    await page.locator('#room').pressSequentially(room.code, { delay: 90 });
    await cap('Joining her tutor’s workshop', `Room code ${room.code}. No names, just a code`);
    await click(page.getByRole('button', { name: 'Join', exact: true }));
    await wait(1500);
    await shot('street');
    await click(page.locator('button.shop-bank'));
    // 3. Penny Bank
    await cap('Penny Bank: open an account');
    await wait(2500);
    await click(page.locator('.bank-welcome button, button:has-text("Open an account")').first());
    await wait(800);
    await page.locator('#user').pressSequentially('Margaret G', { delay: 70 });
    await wait(400);
    await click(btn('Next'));
    await cap('A strong password, with live coaching');
    await wait(900);
    const pw = page.locator('input[type=password], input[placeholder*="Teapot"]').first();
    await pw.pressSequentially('margaret1951', { delay: 90 });
    await cap('“margaret1951”? Penny spots her name and birth year');
    await wait(2600);
    await shot('pw-weak');
    await pw.fill('');
    await pw.pressSequentially('TeapotHarbourTulip', { delay: 70 });
    await cap('Three random words: strong');
    await wait(1600);
    await click(btn('Save password'));
    // code on practice phone
    await cap('A security code arrives on her practice phone');
    await wait(1500);
    await quiet(9000, 200);
    const phoneBtn = page.getByRole('button', { name: /practice phone|Open/i }).first();
    const body = await page.locator('body').innerText();
    let m = body.match(/code is (\d{3} \d{3})/);
    await click(btn('phone'));
    await wait(1800);
    await shot('phone');
    if (!m) m = (await page.locator('body').innerText()).match(/code is (\d{3} \d{3})/);
    await page.keyboard.press('Escape');
    await wait(400);
    await page.locator('input[placeholder="6 numbers"]').pressSequentially(m[1].replace(' ', ''), { delay: 70 });
    await click(btn('Check code'));
    await cap('She’s in!');
    await quiet(9000, 200);
    await click(btn('Next: real or scam'));
    // scam text
    await cap('Real or scam?', 'A “parcel” text lands on her phone');
    await wait(1500);
    await quiet(8000, 300);
    await shot('scamtext');
    await click(page.locator('.choice-row .btn-scam'));
    await cap('Correct: it’s a scam', 'Penny explains why');
    await quiet(12000, 300);
    await click(page.locator('.decide .btn-primary'));
    // real one: skip quickly
    await wait(1200);
    await click(page.locator('.choice-row .btn-real'));
    await cap('And this one is real', 'Learners see both, so they don’t fear everything');
    await wait(3500);
    await click(page.locator('.decide .btn-primary'));
    // forgot password
    await cap('Practise password recovery');
    await wait(2500);
    await click(page.getByRole('button', { name: 'Forgot password?' }));
    await wait(1500);
    let b2 = (await page.locator('body').innerText()).match(/reset code is (\d{3} \d{3})/);
    await page.locator('input[placeholder="6 numbers"]').pressSequentially(b2[1].replace(' ', ''), { delay: 100 });
    await click(btn('Check code'));
    await wait(800);
    await page.locator('input[type=password], input[placeholder*="Teapot"]').first().pressSequentially('MarmaladeLighthouseFern', { delay: 50 });
    await wait(500);
    await click(btn('Save new password'));
    await cap('Back in safely');
    await wait(2500);
    // 4. Scam call
    await click(btn('spot the scam call'));
    await cap('The Phone Box: spot the scam call');
    await wait(2500);
    await click(btn("I'm ready"));
    await wait(1800);
    await click(page.locator('.round-btn.answer'));
    await cap('“Lily from Penny Bank Security” calls', 'Voiced by ElevenLabs');
    await wait(1000);
    await quiet(30000, 300);
    await shot('call');
    await cap('Margaret hangs up');
    await click(page.locator('.btn-scam').first());
    await quiet(9000, 300);
    // 5. Ivy Lane Lettings with Percy
    await nav('/ivy-lane-lettings');
    await cap('Ivy Lane Lettings: spot rental fraud');
    await wait(4200);
    page.evaluate(() => window.__heard.push("I'm not sure", 'that looks like a scam'));
    await cap('Or answer out loud, by talking to Percy', 'Percy’s voice is ElevenLabs. Margaret’s replies are simulated for this recording');
    await click(page.locator('.talk-btn'));
    await quiet(30000, 300);
    await wait(2000);
    await quiet(30000, 300);
    await shot('percy');
    await wait(1500);
    await quiet(15000, 300);
    // 6. Make it easier
    await cap('“Make it easier”', 'Bigger text, high contrast, dyslexia-friendly lettering, slower voice');
    await click(btn('Make it easier'));
    await wait(900);
    await click(page.locator('label.seg-textSize-xl'));
    await wait(800);
    await click(page.locator('label.seg-font-dyslexic'));
    await wait(800);
    await click(page.locator('label.seg-theme-contrast'));
    await wait(800);
    await click(btn('Done'));
    await wait(1600);
    await click(btn('Make it easier'));
    await wait(300);
    for (const k of ['textSize-m', 'theme-paper', 'font-clear']) await page.locator('label.seg-' + k).click();
    await wait(200);
    await click(btn('Done'));
    // 7. Progress
    await nav('/progress');
    await cap('Her progress code and certificate', 'No account, no email. Just a word code like blue-otter-42');
    await wait(3200);
    await page.locator('#cert-name').fill('').catch(() => {});
    await page.locator('#cert-name').pressSequentially('Margaret', { delay: 90 }).catch(() => {});
    await wait(1500);
    await wait(800);
    await cap('');
    await page.addStyleTag({ content: '@media print { .app, .main { padding: 0 !important; margin: 0 !important; max-width: none !important; width: 100% !important; display: block !important; } .certificate { margin: 28px 60px !important; } }' });
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await wait(3000);
    await shot('progress');
    await page.emulateMedia({ media: 'screen' });
    // 8. Tutor
    await nav('/tutor');
    await cap('Tutor mode', 'One room code for the class, and anonymous totals only');
    await wait(4000);
    await shot('tutor');
    await page.mouse.wheel(0, 300);
    await wait(2500);
    await cap('Practice Street', 'Make your mistakes here, not on your real bank');
    await wait(3000);
    await flash('end');
  } catch (e) {
    console.error('FAILED', e.message);
    await shot('fail');
  }
  fs.writeFileSync(`${OUT}/audio.json`, JSON.stringify({ events, marks }, null, 1));
  const video = page.video();
  await context.close();
  fs.writeFileSync(`${OUT}/video-path.txt`, await video.path());
  await browser.close();
  console.log('done', (Date.now() - t0) / 1000);
})();

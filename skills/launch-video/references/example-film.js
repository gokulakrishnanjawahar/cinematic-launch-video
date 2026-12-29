// A complete working film (Supabase), kept here to show SYNTAX. Do not reuse its story, scene order or lines for another company.
// Idea: an app started on Friday at 6 PM is live by Sunday night. Claim source: supabase.com/blog/supabase-series-f

import { ease, icon, alpha } from '/engine/index.js';
const lg = n => `assets/logos/${n}.svg`;

export default {
  bpm: 120, duration: 36,
  music: { arc: [[0, 'quiet'], [12, 'break'], [20, 'full'], [48, 'build'], [54, 'peak'], [67, 'end']] }, // holds back before the logo drop and before the big number
  scenes: ({ beat: B }) => [
    // 1. Hook: a time everyone recognises
    { id: 'friday', from: 0, to: B(5), out: { type: 'blur' }, build: s => {
      s.dotMatrix();
      const t = s.text('Friday, 6:04 PM', { by: 'char', size: 190, weight: 600, tracking: -.04 }).settle(0, { from: 1.35, blur: 0, dur: 1.4 }).type({ at: .12, cps: 15, recentre: true, hide: 1.9 });
      s.select(t, { handles: 'ticks', color: alpha(s.ink, .5), size: 12, pad: 70, at: 0 });
    } },
    // 2. The spark
    { id: 'idea', from: B(5), to: B(10), in: { type: 'blur' }, out: { type: 'zoom' }, build: s => {
      const t = s.text('You have an ^idea^', { size: 150, y: 520 }).grow({ at: 0, beats: [0, .25, .5, 1] }).wave({ at: 1.2, dur: .7 });
      const box = s.select(t, { at: 1, pad: 56, fill: alpha(s.accent, .1) }); box.el.style.zIndex = -1;
      s.cursor({ path: [[.35, 1750, 1180], [1.25, 1440, 640], [2.4, 1452, 628]], clicks: [1.35] }); s.ripple(1.35, 1440, 640);
    } },
    // 3. Prompt, typed for real
    { id: 'prompt', from: B(10), to: B(16), theme: 'dark', in: { type: 'zoom' }, out: { type: 'pull', dur: .22 }, build: s => {
      s.glow({ opacity: .3 }); s.lines({ opacity: .05 });
      s.camera([[0, { s: 1.5, x: 620, y: 540 }], [2, { s: 1, x: 960, y: 540 }, 'inOut'], [3, { s: 1.04, x: 990, y: 540 }]]);
      s.prompt('A todo app my friends can share', { at: 0, cps: 23, size: 62, w: 1360, h: 170, send: 2.45 });
    } },
    // 4. The turn
    { id: 'backend', from: B(16), to: B(20), in: { type: 'pull' }, build: s => {
      s.text('Now it needs a', { size: 96, y: 330, color: s.muted }).in('rise', { stagger: .05 });
      s.text('backend', { by: 'char', size: 400, weight: 700, tracking: -.06, y: 580 }).in('drop', { at: .25, stagger: .045 }).sweep({ at: .5, dur: 1.2 });
      s.cue(.8, 'riser', { len: 1.2 });
    } },
    // 5. The drop: the mark lands, every product plugs in
    { id: 'platform', from: B(20), to: B(28), theme: 'dark', in: { type: 'flash', dur: .3 }, out: { type: 'whip' }, build: async s => {
      s.glow({ opacity: .32 }); s.shake(.02, 14, .45); s.cue(0, 'impact'); s.cue(0, 'sub');
      s.camera([[0, { s: 1.35 }], [1.1, { s: 1 }, 'outExpo'], [4, { s: 1.05 }, 'linear']]);
      const hub = await s.logo3d({ at: 0, y: 540, w: 620, h: 620, turns: .75, sound: false });
      const P = [['Database', 380, 250, 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3'], ['Auth', 300, 545, 'lock'], ['Storage', 400, 840, 'M4 7a2 2 0 012-2h4l2 2.5h6a2 2 0 012 2V17a2 2 0 01-2 2H6a2 2 0 01-2-2z'], ['Realtime', 1540, 250, 'bolt'], ['Functions', 1620, 545, 'terminal'], ['Vector', 1520, 840, 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5']];
      const chips = P.map(([n, x, y, ic], i) => s.chip(n, { x, y, ico: ic, size: 52, bg: '#1f2226', color: '#f4f5f5', radius: 24, css: { border: `1.5px solid ${alpha(s.accent, .5)}`, boxShadow: `0 0 50px ${alpha(s.accent, .18)}` } }).pop(.5 + i * .25, { from: .3 }));
      s.wires(hub, chips, { color: alpha('#ffffff', .4), at: .35, stagger: .25 }); chips.forEach((c, i) => { s.cue(.5 + i * .25, 'pop', { pan: i < 3 ? -.4 : .4, pitch: 1 + i * .05 }); c.el.style.zIndex = 3; c.drift({ seed: i, x: 4, y: 7, r: 0 }); }); hub.el.style.zIndex = 4;
      s.text('One platform', { size: 84, y: 955 }).in('mask', { at: 2 });
    } },
    // 6. Real code from the docs, on a real tilted panel
    { id: 'code', from: B(28), to: B(35), theme: 'dark', in: { type: 'whip' }, out: { type: 'blur' }, build: s => {
      s.dotGrid({ opacity: .1 }); s.glow({ opacity: .18 });
      const g = s.tilt3d({ x: 1240, y: 545, rx: 10, ry: -24, r: 2, persp: 2000 }).mod((t, st) => { st.ry += 9 * ease.outExpo(Math.min(1, t / 2.6)); st.x += 260 * (1 - ease.outExpo(Math.min(1, t / 1.1))); });
      const card = s.card('', { w: 1060, h: 740, parent: g, x: 0, y: 0, bg: '#1b1e22', radius: 30 });
      const code = s.code(`import { createClient }\n  from '@supabase/supabase-js'\n\nconst supabase = createClient(\n  url, key\n)\n\nconst { data } = await supabase\n  .from('todos')\n  .select('*')`, { x: 56, y: 56, size: 40, at: .15, cps: 78, color: '#e9ebec', leading: 1.62 }); card.el.append(code.el); card.el.style.padding = 0;
      for (let i = 0; i < 9; i++) s.cue(.2 + i * .2, 'key', { gain: .6 });
      s.text('Your API\nwrites\n*itself*', { x: 130, y: 540, size: 128, align: 'left', leading: 1.02, max: 900 }).in('mask', { at: .25, stagger: .14 }).sweep({ at: .4, dur: 1.3 });
    } },
    // 7. Row Level Security, shown as a choice
    { id: 'rls', from: B(35), to: B(41), in: { type: 'blur' }, build: s => {
      s.choices('Who can read this row?', ['Only its owner', 'Everyone'], { click: 1.55, size: 96, h: 250, titleSize: 104 });
      s.toast('Policy enabled', 'Row Level Security on todos', { at: 1.8, x: 960, y: 930, ico: 'lock', w: 760 });
    } },
    // 8. Realtime: three friends, one list
    { id: 'realtime', from: B(41), to: B(48), in: { type: 'push', dur: .55 }, out: { type: 'zoom' }, build: s => {
      s.dotGrid({ opacity: .14 }); s.camera([[0, { s: 1.12, y: 560 }], [3.4, { s: 1, y: 540 }, 'inOut']]);
      const rows = ['Book the cabin', 'Bring a speaker', 'Pancake mix', 'Invite Sam'], done = [1.0, 1.75, 2.45]; const Y = i => 335 + i * 142;
      s.text('Everyone sees it *live*', { size: 92, y: 150 }).in('rise', { at: .1 });
      rows.forEach((r, i) => { const c = s.card(`<div style="display:flex;align-items:center;gap:30px;font:500 50px var(--display);letter-spacing:-.02em"><div class="bx" style="width:58px;height:58px;border-radius:17px;border:4px solid ${alpha(s.ink, .22)};display:grid;place-items:center">${icon('check', 40, '#fff', 3.4)}</div><span>${r}</span></div>`, { w: 980, h: 118, pad: 28, radius: 30, x: 960, y: Y(i) }).rise(.15 + i * .07, { y: 160, blur: 8 }); if (done[i] == null) return; const bx = c.el.querySelector('.bx'), sp = c.el.querySelector('span'); c.press(done[i], .04); c.tick(t => { const p = Math.min(1, Math.max(0, (t - done[i]) / .16)); bx.style.background = alpha(s.accent, p); bx.style.borderColor = p ? alpha(s.accent, p) : alpha(s.ink, .22); sp.style.opacity = 1 - .5 * p; }); });
      s.cursor({ label: 'Maya', path: [[.2, -100, 900], [.9, 528, Y(0) + 6], [1.3, 528, Y(0) + 6], [2.1, 1640, 330], [3.5, 1610, 350]], clicks: [1.0] });
      s.cursor({ label: 'Leo', color: '#7c5cff', path: [[.5, 2020, 300], [1.65, 532, Y(1) + 8], [2, 532, Y(1) + 8], [3, 260, 560], [3.5, 280, 590]], clicks: [1.75] });
      s.cursor({ label: 'Ana', color: '#ff7a45', path: [[.9, 1500, 1200], [2.35, 530, Y(2) + 8], [3.5, 540, Y(2) + 14]], clicks: [2.45] });
    } },
    // 9. Shipped
    { id: 'sunday', from: B(48), to: B(54), theme: 'dark', in: { type: 'zoom' }, out: { type: 'fade', dur: .15 }, build: async s => {
      s.glow({ opacity: .26 }); s.text('Sunday,        11:58 PM', { size: 128, weight: 600, tracking: -.03, y: 400 }).in('blur', { at: 0, stagger: .1 }).split({ at: .35, after: 0, gap: 330 });
      await s.keyring({ at: .4, x: 944, y: 400, w: 740, h: 820, tileColor: '#26292e' });
      s.toast('todo-app is live', 'Deployed just now', { at: 1.5, x: 960, y: 965, ico: 'bolt', w: 700 });
    } },
    // 10. Monday: the number, on the brand colour
    { id: 'millions', from: B(54), to: B(60), theme: 'accent', in: { type: 'iris', dur: .5, x: 960, y: 500 }, out: { type: 'pull', dur: .2 }, build: s => {
      s.count(10, { at: .1, dur: 1.15, y: 480, size: 520, weight: 700, fmt: v => (v < 9.995 ? v.toFixed(1) : '10') + 'M' }); s.text('Nearly', { size: 80, y: 190 }).in('rise', { at: .1 }); s.text('developers build on Supabase', { size: 84, y: 800 }).in('rise', { at: .7, stagger: .08 });
    } },
    // 11. The promise, big
    { id: 'line', from: B(60), to: B(66), in: { type: 'pull' }, out: { type: 'blur' }, build: s => {
      s.dotMatrix({ density: .26 }); const a = s.text('Build in a weekend', { size: 170, weight: 600, y: 440, tracking: -.04 }).grow({ at: 0, beats: [0, .15, .3, .5] }); a.key([[1.1, { y: 540 }], [1.6, { y: 440 }, 'outExpo']]);
      s.text('Scale to millions', { size: 170, weight: 600, y: 640, tracking: -.04 }).in('mask', { at: 1.25, stagger: .12 }).sweep({ at: 1.25, dur: 1.4 }); s.cue(1.25, 'whoosh');
    } },
    // 12. Sign off
    { id: 'end', from: B(66), to: B(72), in: { type: 'blur' }, out: { type: 'black', dur: .8 }, build: s => {
      s.discs(); s.logo({ h: 400, y: 470, mode: 'assemble' }); s.text('supabase.com', { size: 66, y: 800, weight: 600 }).in('track', { at: .7 }); s.cue(.7, 'shimmer');
    } },
  ],
};

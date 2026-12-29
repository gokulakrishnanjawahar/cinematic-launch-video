#!/usr/bin/env node
// render.mjs <project>                 final: 1080p60, real motion blur, muxed with out/mix.wav if present
//            --draft                    960x540 at 30fps, no motion blur (fast check)
//            --stills 1.2,3.4 | --every 0.5   frames plus a contact sheet in out/stills
//            --wordless                 with --stills or --every: hides all words and logos. Can you still tell what the company does?
//            --from 4 --to 8            only that range        --samples 6   motion blur quality (default 4)
//            --remux                    keep the finished picture, only swap in the new out/mix.wav (seconds, not minutes)
//            --workers 3                --size 1920x1080       --preview     open the scrubbable player
import { args, project, serve, ff, die, ensure, openUrl, probe } from './lib/util.mjs';
import { launch, openFilm } from './lib/chrome.mjs';
import { spawn } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import { join } from 'node:path';
import { existsSync, writeFileSync, rmSync, readdirSync, renameSync } from 'node:fs';

const a = args(), P = project(a._[0]), out = ensure(join(P, 'out')), srv = await serve(P, a.preview ? 4173 : 0);
if (a.preview) { console.log(`Player: ${srv.url}/engine/stage.html?ui  (Ctrl+C to stop)`); openUrl(srv.url + '/engine/stage.html?ui'); await new Promise(() => {}); }
if (a.remux) { const f = join(out, 'final.mp4'), m = join(out, 'mix.wav'), t = join(out, '.remux.mp4'); if (!existsSync(f) || !existsSync(m)) die('--remux needs a finished out/final.mp4 and out/mix.wav'); ff(['-i', f, '-i', m, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-t', String(probe(f).format.duration), '-movflags', '+faststart', t]); renameSync(t, f); console.log('✓ New sound in ' + f); process.exit(0); }
const br = await launch(); let code = 0;
try {
  const pg = await openFilm(br, srv.url), info = await pg.ev('({d:film.duration,cues:film.cues,bpm:film.bpm,offset:film.offset,shape:film.def.shape||[],voice:film.voice,music:film.def.music||null,scenes:film.scenes.map(s=>({id:s.id,from:s.from,to:s.to,out:s.def.out?.type||null}))})');
  writeFileSync(join(out, 'cues.json'), JSON.stringify(info, null, 1));
  if (a.cues) console.log(`${info.cues.length} sound cues, ${info.d}s`);
  else if (a.stills || a.every) {
    if (a.wordless) await pg.ev(`(() => { const c = document.createElement('style'); c.textContent = '#stage, #stage * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; caret-color: transparent !important }'; document.head.append(c); const b = film.brand, names = [b.logo, b.wordmark].filter(Boolean).map(x => x.split('/').pop()); for (const i of document.querySelectorAll('#stage img, #stage svg[data-src]')) if (names.some(n => (i.src || i.dataset.src).endsWith(n))) i.style.visibility = 'hidden'; })()`);
    const dir = join(out, a.wordless ? 'wordless' : 'stills'); rmSync(dir, { recursive: true, force: true }); ensure(dir); const ts = a.stills ? String(a.stills).split(',').map(Number) : Array.from({ length: Math.floor((+(a.to ?? info.d) - +(a.from ?? 0)) / +a.every) }, (_, i) => +(+(a.from ?? 0) + (i + .5) * +a.every).toFixed(3));
    for (const [i, t] of ts.entries()) { await pg.ev(`seekTo(${t})`); writeFileSync(join(dir, `${String(i).padStart(3, '0')}_${t.toFixed(2)}.jpg`), await pg.shot()); }
    const cols = Math.min(4, ts.length), per = cols * 5; for (let s = 0; s * per < ts.length; s++) { const fs = readdirSync(dir).filter(f => /^\d{3}_/.test(f)).sort().slice(s * per, s * per + per); writeFileSync(join(dir, 'list.txt'), fs.map(f => `file '${f}'\nduration 1`).join('\n')); ff(['-f', 'concat', '-i', join(dir, 'list.txt'), '-vf', `scale=${cols === 1 ? 1280 : 640}:-1,tile=${cols}x${Math.ceil(fs.length / cols)}:padding=6:color=0x444444`, '-frames:v', '1', join(dir, `sheet_${s + 1}.jpg`)]); }
    rmSync(join(dir, 'list.txt'), { force: true }); console.log(`${ts.length} stills in ${dir}. Contact sheets: ${readdirSync(dir).filter(f => f.startsWith('sheet')).join(', ')}\nTimes: ${ts.join(' ')}`);
  } else {
    const draft = !!a.draft, fps = +(a.fps || (draft ? 30 : 60)), K = draft ? 1 : +(a.samples || 4), [w, h] = (a.size || (draft ? '960x540' : '1920x1080')).split('x').map(Number), from = +(a.from ?? 0), to = Math.min(info.d, +(a.to ?? info.d)), N = Math.round((to - from) * fps);
    const gb = totalmem() / 2 ** 30, nw = +(a.workers || Math.max(1, Math.min(6, Math.floor(cpus().length / 2.5), Math.floor(gb / 2.6)))), t0 = Date.now(); let done = 0;
    await pg.close(); const segs = Array.from({ length: nw }, (_, i) => [Math.round(N * i / nw), Math.round(N * (i + 1) / nw), join(out, `.seg${i}.mp4`)]).filter(s => s[1] > s[0]);
    const tick = setInterval(() => { const e = (Date.now() - t0) / 1000; process.stdout.write(`\r  ${done}/${N} frames, ${(done / e).toFixed(1)} fps, about ${Math.round((N - done) / Math.max(.1, done / e))}s left   `); }, 2000);
    try { const pages = []; for (const _ of segs) pages.push(await openFilm(br, srv.url, { w: 1920, h: 1080, dpr: w / 1920 })); // one at a time: rendering starves a window that is still loading
      await Promise.all(segs.map(async ([s, e, file], i) => {
      const p = pages[i];
      // Motion blur: K sub-frames spread over a 180 degree shutter are averaged into each output frame
      const vf = (K > 1 ? `tmix=frames=${K}:weights=${Array(K).fill(1).join(' ')},select='eq(mod(n\\,${K})\\,${K - 1})',setpts=N/${fps}/TB,` : '') + `scale=${w}:${h}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p`;
      const enc = spawn('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps * K), '-i', '-', '-vf', vf, '-r', String(fps), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', draft ? '23' : '10', '-threads', '2', file], { stdio: ['pipe', 'ignore', 'pipe'] }); let err = ''; enc.stderr.on('data', d => (err += d)); const end = new Promise(r => enc.on('close', r)); enc.stdin.on('error', () => {});
      for (let f = s; f < e; f++) { let first; for (let k = 0; k < K; k++) { const t = from + (f + (K > 1 ? k / K * .5 : 0)) / fps; await p.ev(`seekTo(${t.toFixed(6)})`); const b = await p.shot(); if (!enc.stdin.write(b)) await new Promise(r => { const go = () => { enc.stdin.off('drain', go); enc.off('close', go); r(); }; enc.stdin.once('drain', go); enc.once('close', go); }); if (enc.exitCode !== null) throw new Error('Encoder stopped: ' + err); if (!first) first = b; } done++; }
      enc.stdin.end(); if (await end) throw new Error('Encoder failed: ' + err); await p.close();
    })); } finally { clearInterval(tick); }
    process.stdout.write(`\r  ${N}/${N} frames. Encoding the finished file...                         `);
    const list = join(out, '.segs.txt'); writeFileSync(list, segs.map(s => `file '${s[2].split(/[\\/]/).pop()}'`).join('\n'));
    const part = from > 0 || to < info.d, mix = join(out, 'mix.wav'), au = existsSync(mix), dst = join(out, draft ? 'draft.mp4' : part ? 'part.mp4' : 'final.mp4');
    ff(['-f', 'concat', '-safe', '0', '-i', list, ...(au ? ['-ss', String(from), '-i', mix] : []), '-map', '0:v', ...(au ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : []), '-t', String(N / fps), '-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'slow', '-crf', draft ? '23' : '15', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', dst]);
    for (const s of segs) rmSync(s[2], { force: true }); rmSync(list, { force: true }); console.log(`\n✓ ${dst}  ${probe(dst).format.duration}s, ${((Date.now() - t0) / 1000).toFixed(0)}s to render${au ? '' : ' (silent: run mix.mjs first for sound)'}`);
  }
} catch (e) { console.error('\n✗ ' + (e.stack?.includes(e.message) ? e.message : e)); code = 1; }
await br.close(); srv.close(); process.exit(code);

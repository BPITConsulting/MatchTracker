// Zet een gefragmenteerde MP4 van Chrome's MediaRecorder om naar een gewone MP4 (één moov + mdat, "faststart").
// Chrome laat de sample-duur weg, waardoor spelers een verkeerde lengte tonen en niet kunnen spoelen.
// Gebruik: node tools/mp4-faststart.mjs in.mp4 [uit.mp4]   (zonder uit.mp4 wordt het bestand overschreven)

import { readFileSync, writeFileSync } from 'node:fs';

export function faststart(b){
  const CONT = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'moof', 'traf', 'dinf']);
  const boxes = (s, e) => { const out = []; let p = s;
    while (p + 8 <= e){ let size = b.readUInt32BE(p), h = 8; const type = b.toString('latin1', p + 4, p + 8);
      if (size === 1){ size = Number(b.readBigUInt64BE(p + 8)); h = 16; } if (size === 0) size = e - p;
      out.push({ type, p, size, body: p + h, end: p + size }); p += size; }
    return out; };
  const child = (box, type) => boxes(box.body, box.end).find(x => x.type === type);
  const raw = box => b.subarray(box.p, box.end);
  const top = boxes(0, b.length);
  const moov = top.find(x => x.type === 'moov');
  const trak = child(moov, 'trak'), mdia = child(trak, 'mdia'), minf = child(mdia, 'minf'), stbl = child(minf, 'stbl');
  const mdhd = child(mdia, 'mdhd');
  const mdhdDur = b[mdhd.body] ? Number(b.readBigUInt64BE(mdhd.body + 24)) : b.readUInt32BE(mdhd.body + 16);

  // Fragmenten uitlezen
  const frags = [];
  for (const moof of top.filter(x => x.type === 'moof')){
    const traf = child(moof, 'traf'), tfhd = child(traf, 'tfhd'), tfdt = child(traf, 'tfdt'), trun = child(traf, 'trun');
    const tf = b.readUInt32BE(tfhd.body) & 0xffffff; let q = tfhd.body + 8, defDur = 0, defSize = 0, defFlags = 0;
    if (tf & 0x1) q += 8; if (tf & 0x2) q += 4;
    if (tf & 0x8){ defDur = b.readUInt32BE(q); q += 4; } if (tf & 0x10){ defSize = b.readUInt32BE(q); q += 4; } if (tf & 0x20){ defFlags = b.readUInt32BE(q); q += 4; }
    const base = (tf & 0x1) ? Number(b.readBigUInt64BE(tfhd.body + 8)) : moof.p;
    const start = b[tfdt.body] ? Number(b.readBigUInt64BE(tfdt.body + 4)) : b.readUInt32BE(tfdt.body + 4);
    const fl = b.readUInt32BE(trun.body) & 0xffffff, cnt = b.readUInt32BE(trun.body + 4); let r = trun.body + 8, off = 0, first = null;
    if (fl & 0x1){ off = b.readInt32BE(r); r += 4; } if (fl & 0x4){ first = b.readUInt32BE(r); r += 4; }
    const samples = []; let pos = base + off;
    for (let i = 0; i < cnt; i++){
      let dur = defDur, size = defSize, flags = (i === 0 && first !== null) ? first : defFlags, cto = 0;
      if (fl & 0x100){ dur = b.readUInt32BE(r); r += 4; } if (fl & 0x200){ size = b.readUInt32BE(r); r += 4; }
      if (fl & 0x400){ flags = b.readUInt32BE(r); r += 4; } if (fl & 0x800){ cto = b.readInt32BE(r); r += 4; }
      samples.push({ dur, size, sync: !(flags & 0x10000), cto, pos }); pos += size;
    }
    frags.push({ start, samples });
  }
  // Ontbrekende duur afleiden uit het begin van het volgende fragment
  frags.forEach((f, i) => {
    if (f.samples.every(s => s.dur)) return;
    const next = i + 1 < frags.length ? frags[i + 1].start : Math.max(mdhdDur, f.start + f.samples.length);
    const span = next - f.start, n = f.samples.length;
    f.samples.forEach((s, k) => { s.dur = Math.floor(span * (k + 1) / n) - Math.floor(span * k / n); });
  });
  const all = frags.flatMap(f => f.samples);
  const total = all.reduce((a, s) => a + s.dur, 0);

  const box = (type, ...parts) => { const body = Buffer.concat(parts); const h = Buffer.alloc(8); h.writeUInt32BE(8 + body.length); h.write(type, 4, 'latin1'); return Buffer.concat([h, body]); };
  const u32 = (...v) => { const x = Buffer.alloc(4 * v.length); v.forEach((n, i) => x.writeUInt32BE(n >>> 0, 4 * i)); return x; };
  const full = (type, ...parts) => box(type, u32(0), ...parts);

  const stts = []; for (const s of all){ const l = stts[stts.length - 1]; if (l && l[1] === s.dur) l[0]++; else stts.push([1, s.dur]); }
  const sync = all.map((s, i) => s.sync ? i + 1 : 0).filter(Boolean);
  const hasCtts = all.some(s => s.cto);
  // Eén chunk per fragment
  const stsc = []; frags.forEach((f, i) => { const l = stsc[stsc.length - 1]; if (!l || l[1] !== f.samples.length) stsc.push([i + 1, f.samples.length, 1]); });

  const build = mdatStart => {
    let o = mdatStart; const co = frags.map(f => { const c = o; o += f.samples.reduce((a, s) => a + s.size, 0); return c; });
    const newStbl = box('stbl', raw(child(stbl, 'stsd')),
      full('stts', u32(stts.length, ...stts.flat())),
      ...(hasCtts ? [full('ctts', u32(all.length, ...all.flatMap(s => [1, s.cto])))] : []),
      full('stss', u32(sync.length, ...sync)),
      full('stsc', u32(stsc.length, ...stsc.flat())),
      full('stsz', u32(0, all.length, ...all.map(s => s.size))),
      full('stco', u32(co.length, ...co)));
    const kids = (parent, repl) => boxes(parent.body, parent.end).map(x => repl[x.type] !== undefined ? repl[x.type] : raw(x));
    const setDur = (src, off32, off64, d) => { const x = Buffer.from(raw(src)); const h = src.body - src.p; if (x[h]) x.writeBigUInt64BE(BigInt(d), h + off64); else x.writeUInt32BE(d, h + off32); return x; };
    const mvhd = child(moov, 'mvhd'), tkhd = child(trak, 'tkhd');
    const mvTs = b[mvhd.body] ? b.readUInt32BE(mvhd.body + 20) : b.readUInt32BE(mvhd.body + 12);
    const mdTs = b[mdhd.body] ? b.readUInt32BE(mdhd.body + 20) : b.readUInt32BE(mdhd.body + 12);
    const movieDur = Math.round(total * mvTs / mdTs);
    const newMinf = box('minf', ...kids(minf, { stbl: newStbl }));
    const newMdia = box('mdia', ...kids(mdia, { minf: newMinf, mdhd: setDur(mdhd, 16, 24, total) }));
    const newTrak = box('trak', ...kids(trak, { mdia: newMdia, tkhd: setDur(tkhd, 20, 28, movieDur), edts: Buffer.alloc(0) }));
    return box('moov', ...boxes(moov.body, moov.end).filter(x => x.type !== 'mvex').map(x => x.type === 'trak' ? newTrak : x.type === 'mvhd' ? setDur(mvhd, 16, 24, movieDur) : raw(x)));
  };
  const ftyp = box('ftyp', Buffer.from('isom', 'latin1'), u32(512), Buffer.from('isomiso2avc1mp41', 'latin1'));
  const payload = Buffer.concat(frags.flatMap(f => f.samples.map(s => b.subarray(s.pos, s.pos + s.size))));
  const moovLen = build(0).length;
  const newMoov = build(ftyp.length + moovLen + 8);
  const mdatH = Buffer.alloc(8); mdatH.writeUInt32BE(8 + payload.length); mdatH.write('mdat', 4, 'latin1');
  return { buf: Buffer.concat([ftyp, newMoov, mdatH, payload]), seconds: total / mdTsOf(b, mdhd), samples: all.length };
}
function mdTsOf(b, mdhd){ return b[mdhd.body] ? b.readUInt32BE(mdhd.body + 20) : b.readUInt32BE(mdhd.body + 12); }

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())){
  const [inp, outp] = process.argv.slice(2);
  if (!inp){ console.error('Gebruik: node tools/mp4-faststart.mjs in.mp4 [uit.mp4]'); process.exit(1); }
  const r = faststart(readFileSync(inp));
  writeFileSync(outp || inp, r.buf);
  console.log(`✔ ${outp || inp}: ${r.samples} beelden, ${r.seconds.toFixed(1)} s`);
}

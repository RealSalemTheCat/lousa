// Servidores de mentira para os testes de rede, sem dependências: um relay Nostr (sinalização do Trystero) e
// brokers MQTT (a ponte), cada um com atraso ajustável e que dá para derrubar e religar no meio do teste.
//   const s = await servidores({relays: 2, brokers: 2}); s.brokers[0].lat = 300; s.brokers[0].cai(); s.brokers[0].volta()
const http = require('http'), crypto = require('crypto');
function wsServer(proto, onConn){
  const srv = http.createServer(), S = { lat: 0, up: true, conns: new Set(), msgs: 0 };
  srv.on('upgrade', (req, sock) => {
    if (!S.up){ sock.destroy(); return; }
    if (S.mudo) return;  // aceita a conexão e nunca responde
    // rede cheia: a conexão só abre quando a promessa de S.abre se cumpre (quem já estava ligado não sente)
    if (S.abre){ sock.on('error', () => {}); S.abre().then(() => { if (!sock.destroyed) abre(req, sock); }); return; }
    abre(req, sock);
  });
  function abre(req, sock){
    const key = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + key + (proto ? '\r\nSec-WebSocket-Protocol: ' + proto : '') + '\r\n\r\n');
    sock.setNoDelay(true);
    const c = { sock, open: true, onmsg: null, onclose: null, last: 0 };
    const frame = (op, d) => { const n = d.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })(); if (c.open) sock.write(Buffer.concat([h, d])); };
    // o atraso (com variação opcional) nunca troca a ordem das mensagens, como numa conexão TCP de verdade
    c.send = d => { const op = typeof d === 'string' ? 1 : 2, b = Buffer.from(d); S.msgs++; const at = Math.max(c.last, Date.now() + S.lat + Math.random() * (S.jit || 0)); c.last = at; const ms = at - Date.now(); ms > 0 ? setTimeout(() => frame(op, b), ms) : frame(op, b); };
    const end = () => { if (!c.open) return; c.open = false; S.conns.delete(c); c.onclose && c.onclose(); sock.destroy(); };
    c.kill = end; S.conns.add(c); sock.on('close', end); sock.on('error', end);
    let buf = Buffer.alloc(0), parts = [], pop = 0;
    sock.on('data', d => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= 2){
        const fin = buf[0] & 128, op = buf[0] & 15; let n = buf[1] & 127, i = 2;
        if (n === 126){ if (buf.length < 4) return; n = buf.readUInt16BE(2); i = 4; } else if (n === 127){ if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); i = 10; }
        if (buf.length < i + 4 + n) return;
        const m = buf.subarray(i, i + 4), p = Buffer.from(buf.subarray(i + 4, i + 4 + n)); for (let k = 0; k < n; k++) p[k] ^= m[k & 3];
        buf = buf.subarray(i + 4 + n);
        if (op === 8){ end(); return; } if (op === 9){ frame(10, p); continue; } if (op === 10) continue;
        if (op) pop = op; parts.push(p); if (fin){ const a = Buffer.concat(parts); parts = []; c.onmsg && c.onmsg(pop === 1 ? a.toString() : a); }
      }
    });
    onConn(c, S);
  }
  S.cai = () => { S.up = false; for (const c of [...S.conns]) c.kill(); };
  S.volta = () => { S.up = true; };
  S.close = () => { S.cai(); srv.close(); };
  return new Promise(r => srv.listen(0, '127.0.0.1', () => { S.url = 'ws://127.0.0.1:' + srv.address().port; r(S); }));
}
function relay(){
  return wsServer('', (c, S) => {
    c.subs = new Map(); const all = S.conns;
    c.onmsg = t => { let m; try{ m = JSON.parse(t); }catch(_){ return; }
      if (m[0] === 'REQ'){ c.subs.set(m[1], new Set(m.slice(2).flatMap(f => f['#x'] || []))); c.send(JSON.stringify(['EOSE', m[1]])); }
      else if (m[0] === 'CLOSE') c.subs.delete(m[1]);
      else if (m[0] === 'EVENT'){ const e = m[1], x = (e.tags.find(q => q[0] === 'x') || [])[1]; c.send(JSON.stringify(['OK', e.id, true, '']));
        for (const o of all) for (const [id, set] of o.subs || []) if (set.has(x)) o.send(JSON.stringify(['EVENT', id, e])); } };
  });
}
const rl = n => { const a = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; a.push(d); } while (n); return Buffer.from(a); };
function broker(){
  return wsServer('mqtt', (c, S) => {
    c.subs = new Set(); let b = Buffer.alloc(0);
    c.onmsg = d => {
      b = Buffer.concat([b, Buffer.from(d)]);
      while (b.length > 1){
        let i = 1, len = 0, m = 1, x; do { x = b[i++]; len += (x & 127) * m; m *= 128; } while (x & 128);
        if (b.length < i + len) return;
        const t = b[0] >> 4, body = Buffer.from(b.subarray(i, i + len)); b = b.subarray(i + len);
        if (t === 1) c.send(Buffer.from([0x20, 2, 0, 0]));
        else if (t === 8){ let p = 2; const rc = []; while (p < body.length){ const l = body.readUInt16BE(p); c.subs.add(body.subarray(p + 2, p + 2 + l).toString()); p += l + 3; rc.push(0); } c.send(Buffer.concat([Buffer.from([0x90, 2 + rc.length]), body.subarray(0, 2), Buffer.from(rc)])); }
        else if (t === 10){ const l = body.readUInt16BE(2); c.subs.delete(body.subarray(4, 4 + l).toString()); c.send(Buffer.concat([Buffer.from([0xB0, 2]), body.subarray(0, 2)])); }
        else if (t === 12) c.send(Buffer.from([0xD0, 0]));
        else if (t === 3){ const l = body.readUInt16BE(0), tp = body.subarray(2, 2 + l).toString(), pkt = Buffer.concat([Buffer.from([0x30]), rl(body.length), body]); for (const o of S.conns) if (o.subs && o.subs.has(tp)) o.send(pkt); }
      }
    };
  });
}
async function servidores({ relays = 2, brokers = 2 } = {}){
  const R = await Promise.all(Array.from({ length: relays }, relay)), B = await Promise.all(Array.from({ length: brokers }, broker));
  return { relays: R, brokers: B, close(){ [...R, ...B].forEach(s => s.close()); } };
}
// navegador em que a ligação direta entre abas fecha de verdade (sem esconder o endereço local atrás de mDNS)
const launchRede = () => require('playwright').chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
// "celular" ligado aos servidores de mentira. semDireta: nenhum endereço sai deste aparelho, a ligação direta nunca fecha
async function celular(b, s, { nome = '', semDireta = false, hash = '', url = '' } = {}){
  const ctx = await b.newContext({ ...require('./lib').devices['Pixel 7'], deviceScaleFactor: 1 });
  await ctx.addInitScript(([r, q, nd]) => {
    try{ localStorage.setItem('lousa.relays', JSON.stringify(r)); localStorage.setItem('lousa.brokers', JSON.stringify(q)); }catch(_){}
    window.__nd = nd;
    const P = RTCPeerConnection.prototype, tira = d => d && d.sdp ? { type: d.type, sdp: d.sdp.replace(/a=candidate:.*\r\n/g, '') } : d, add = P.addIceCandidate, srd = P.setRemoteDescription;
    P.addIceCandidate = function(c){ return window.__nd ? Promise.resolve() : add.apply(this, arguments); };
    P.setRemoteDescription = function(d){ return srd.call(this, window.__nd ? tira(d) : d); };
    const ld = Object.getOwnPropertyDescriptor(P, 'localDescription'); Object.defineProperty(P, 'localDescription', { get(){ const d = ld.get.call(this); return window.__nd ? tira(d) : d; } });
    const oic = Object.getOwnPropertyDescriptor(P, 'onicecandidate'), ael = P.addEventListener;
    const f = fn => function(e){ if (window.__nd && e.candidate) return; return fn.call(this, e); };
    Object.defineProperty(P, 'onicecandidate', { set(fn){ oic.set.call(this, fn && f(fn)); }, get(){ return oic.get.call(this); } });
    P.addEventListener = function(t, fn, o){ return ael.call(this, t, t === 'icecandidate' && typeof fn === 'function' ? f(fn) : fn, o); };
  }, [s.relays.map(x => x.url), s.brokers.map(x => x.url), semDireta]);
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  p.ev = x => p.evaluate(x => window.__ev(x), x);
  await p.goto((url || require('./lib').URL) + hash); await p.waitForTimeout(1200);
  if (nome) await p.ev(`(S.profiles[0].name = ${JSON.stringify(nome)}, save(), 1)`);
  return p;
}
async function ate(fn, ms, passo = 50){ const t = Date.now(); for (;;){ if (await fn().catch(() => false)) return Date.now() - t; if (Date.now() - t > ms) return -1; await new Promise(r => setTimeout(r, passo)); } }
module.exports = { servidores, launchRede, celular, ate };

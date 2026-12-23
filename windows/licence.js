'use strict';
/* Licence par ordinateur : code appareil + signature ECDSA P-256 (verification dans le processus principal) */
const { webcrypto } = require('node:crypto');
const subtle = webcrypto.subtle;
const LIC_PUB = 'BPXMRHiffbQTwhKaW0ZITVphG0UXDTzObrdWpdGQzWDhVesLeaMD+rjjQVY5VIiM8ECJoCi72AIrgiChmEITEIo=';
const LIC_MSG = 'AROVY-VEILLE|';
const B32 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function b32enc(u) {
  let bits = 0, v = 0, o = '';
  for (const b of u) {
    v = (v << 8) | b; bits += 8;
    while (bits >= 5) { o += B32[(v >>> (bits - 5)) & 31]; bits -= 5; }
    v &= (1 << bits) - 1;
  }
  if (bits) o += B32[(v << (5 - bits)) & 31];
  return o;
}
function b32dec(s) {
  let bits = 0, v = 0; const o = [];
  for (const c of s) {
    const i = B32.indexOf(c); if (i < 0) continue;
    v = (v << 5) | i; bits += 5;
    if (bits >= 8) { o.push((v >>> (bits - 8)) & 255); bits -= 8; v &= (1 << bits) - 1; }
  }
  return new Uint8Array(o);
}
const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const fmt = (c) => c.replace(/(.{5})(?=.)/g, '$1-');

async function deviceCode(machineId) {
  const h = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode('AROVYVEILLE|' + machineId)));
  return b32enc(h.slice(0, 7)).slice(0, 10);
}
async function verify(dev, code) {
  try {
    const sig = b32dec(norm(code));
    if (sig.length < 64) return false;
    const key = await subtle.importKey('raw', Buffer.from(LIC_PUB, 'base64'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig.slice(0, 64), new TextEncoder().encode(LIC_MSG + dev));
  } catch (e) { return false; }
}
module.exports = { deviceCode, verify, norm, fmt };

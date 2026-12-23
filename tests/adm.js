// direct emulator access as admin (test only)
const http = require('http'); const P = 'order-system-6d061';
const req = (m, p, b) => new Promise((r, j) => { const q = http.request({ host: '127.0.0.1', port: 8085, method: m, path: p, headers: { Authorization: 'Bearer owner', 'content-type': 'application/json' } }, a => { let d = ''; a.on('data', c => d += c); a.on('end', () => { try { r(JSON.parse(d || '{}')); } catch (e) { r(d); } }); }); q.on('error', j); if (b) q.write(JSON.stringify(b)); q.end(); });
const dec = v => 'integerValue' in v ? +v.integerValue : 'doubleValue' in v ? v.doubleValue : 'stringValue' in v ? v.stringValue : 'booleanValue' in v ? v.booleanValue : 'nullValue' in v ? null : 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, dec(x)])) : v;
const enc = v => v === null ? { nullValue: null } : typeof v === 'number' ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
const base = `/v1/projects/${P}/databases/(default)/documents/`;
exports.list = async (col) => { let out = [], t = ''; do { const r = await req('GET', base + col + '?pageSize=300' + (t ? '&pageToken=' + t : '')); (r.documents || []).forEach(d => out.push(Object.assign({ id: d.name.split('/').pop() }, Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, dec(v)]))))); t = r.nextPageToken; } while (t); return out; };
exports.get = async p => { const r = await req('GET', base + p); return r.fields ? Object.fromEntries(Object.entries(r.fields).map(([k, v]) => [k, dec(v)])) : null; };
exports.set = (p, o) => req('PATCH', base + p, { fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) });
exports.patch = (p, o) => req('PATCH', base + p + '?' + Object.keys(o).map(k => 'updateMask.fieldPaths=' + k).join('&'), { fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)])) });
exports.del = p => req('DELETE', base + p);
exports.wipe = () => req('DELETE', `/emulator/v1/projects/${P}/databases/(default)/documents`);

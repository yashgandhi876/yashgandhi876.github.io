/* A small disk in memory. */
import { Buffer } from 'buffer'; import path from 'path-browserify'; import { Readable, Writable } from 'readable-stream'; import { start } from './loop.js';
const files = new Map(), dirs = new Set(['/', '/app', '/tmp']), abs = p => path.resolve('/app', p instanceof URL ? decodeURIComponent(p.pathname) : String(p));
const err = (code, text, sys, p) => Object.assign(new Error(`${code}: ${text}, ${sys} '${p}'`), { errno: { ENOENT: -2, EEXIST: -17, EISDIR: -21, ENOTDIR: -20 }[code], code, syscall: sys, path: String(p) }), gone = (sys, p) => err('ENOENT', 'no such file or directory', sys, p);
const enc = o => typeof o === 'string' ? o : o?.encoding;
class Stats { constructor(p) { this.dir = dirs.has(p); this.size = this.dir ? 4096 : files.get(p).data.length; this.mtime = this.dir ? new Date(1.7e12) : files.get(p).at; this.mtimeMs = +this.mtime; this.ctime = this.birthtime = this.mtime; this.mode = this.dir ? 16877 : 33188; this.ino = 1; } isFile() { return !this.dir; } isDirectory() { return this.dir; } isSymbolicLink() { return false; } }
const S = {
  readFile(p, o) { const a = abs(p); if (dirs.has(a)) throw Object.assign(new Error('EISDIR: illegal operation on a directory, read'), { errno: -21, code: 'EISDIR', syscall: 'read' }); const f = files.get(a); if (!f) throw gone('open', p); const b = Buffer.from(f.data); return enc(o) ? b.toString(enc(o)) : b; },
  writeFile(p, d, o) { const a = abs(p); if (!dirs.has(path.dirname(a))) throw gone('open', p); if (o?.flag === 'a') d = Buffer.concat([files.get(a)?.data ?? Buffer.alloc(0), Buffer.from(d)]); files.set(a, { data: Buffer.from(d), at: new Date() }); },
  appendFile(p, d) { S.writeFile(p, d, { flag: 'a' }); },
  stat(p) { const a = abs(p); if (!files.has(a) && !dirs.has(a)) throw gone('stat', p); return new Stats(a); },
  access(p) { const a = abs(p); if (!files.has(a) && !dirs.has(a)) throw gone('access', p); },
  readdir(p) { const a = abs(p); if (!dirs.has(a)) throw gone('scandir', p); return [...files.keys(), ...dirs].filter(x => x !== a && path.dirname(x) === a).map(x => path.basename(x)).sort(); },
  mkdir(p, o) { const a = abs(p); if (dirs.has(a) && !o?.recursive) throw err('EEXIST', 'file already exists', 'mkdir', p); let q = ''; for (const s of a.split('/').filter(Boolean)) { q += '/' + s; if (q !== a && !dirs.has(q) && !o?.recursive) throw gone('mkdir', p); dirs.add(q); } },
  unlink(p) { if (!files.delete(abs(p))) throw gone('unlink', p); },
  rm(p, o) { const a = abs(p); if (!files.has(a) && !dirs.has(a)) { if (o?.force) return; throw gone('rm', p); } for (const k of files.keys()) if (k === a || k.startsWith(a + '/')) files.delete(k); for (const k of [...dirs]) if (k === a || k.startsWith(a + '/')) dirs.delete(k); },
  rename(p, q) { const a = abs(p), f = files.get(a); if (!f) throw gone('rename', p); files.delete(a); files.set(abs(q), f); },
};
const fs = { existsSync: p => files.has(abs(p)) || dirs.has(abs(p)), constants: {}, promises: {}, Stats };
for (const [k, f] of Object.entries(S)) { fs[k + 'Sync'] = f; fs[k] = (...a) => { const cb = a.pop(); if (typeof cb !== 'function') throw new TypeError('The "cb" argument must be of type function. Received ' + cb); start(1)(() => { let r; try { r = f(...a); } catch (e) { return cb(e); } cb(null, r); }); };
  fs.promises[k] = (...a) => new Promise((ok, no) => start(1)(() => { try { ok(f(...a)); } catch (e) { no(e); } })); }
fs.createReadStream = (p, o = {}) => { if (typeof o === 'string') o = { encoding: o }; let at = o.start || 0, n = 0; const s = new Readable({ highWaterMark: o.highWaterMark ?? 65536, encoding: o.encoding, construct(cb) { start(1)(() => { if (!files.has(abs(p))) return cb(gone('open', p)); cb(); s.emit('open', 3); s.emit('ready'); }); },
  read(size) { start()(() => { const d = files.get(abs(p)).data, end = Math.min(d.length, (o.end ?? Infinity) + 1); if (at >= end) return s.push(null); const c = d.subarray(at, Math.min(end, at + (o.highWaterMark ?? 65536))); at += c.length; s.bytesRead = n += c.length; s.push(Buffer.from(c)); }); } }); s.path = p; return s; };
fs.createWriteStream = (p, o = {}) => { const s = new Writable({ highWaterMark: o.highWaterMark ?? 65536, construct(cb) { start(1)(() => { try { S.writeFile(p, '', { flag: o.flags }); } catch (e) { return cb(e); } cb(); s.emit('open', 3); s.emit('ready'); }); }, write(c, e, cb) { start(1)(() => { S.appendFile(p, c); s.bytesWritten += c.length; cb(); }); } }); s.path = p; s.bytesWritten = 0; return s; };
export const { readFile, writeFile, appendFile, stat, access, readdir, mkdir, unlink, rm, rename, readFileSync, writeFileSync, appendFileSync, statSync, accessSync, readdirSync, mkdirSync, unlinkSync, rmSync, renameSync, existsSync, createReadStream, createWriteStream, promises, constants } = fs;
export default fs;

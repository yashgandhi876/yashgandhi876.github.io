import { inspect, format } from 'node-inspect-extracted';
const custom = Symbol.for('nodejs.util.promisify.custom');
export const promisify = f => { if (f[custom]) return f[custom]; return function (...a) { return new Promise((ok, no) => f.call(this, ...a, (e, v) => e ? no(e) : ok(v))); }; }; promisify.custom = custom;
export const callbackify = f => (...a) => { const cb = a.pop(); f(...a).then(v => cb(null, v), cb); };
export const inherits = (A, B) => { Object.defineProperty(A, 'super_', { value: B, configurable: true }); Object.setPrototypeOf(A.prototype, B.prototype); }, deprecate = f => f, isDeepStrictEqual = (a, b) => same(a, b);
export const same = (a, b) => Object.is(a, b) || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Object.getPrototypeOf(a) === Object.getPrototypeOf(b) && (a instanceof Map || a instanceof Set ? a.size === b.size && same([...a], [...b]) : a instanceof Date ? +a === +b : a instanceof Error && a.message !== b.message ? false : Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.hasOwn(b, k) && same(a[k], b[k]))));
export const types = {}, TextEncoder = globalThis.TextEncoder, TextDecoder = globalThis.TextDecoder, debuglog = () => () => {}; export { inspect, format };
export default { promisify, callbackify, inherits, deprecate, inspect, format, types, isDeepStrictEqual, TextEncoder, TextDecoder, debuglog };

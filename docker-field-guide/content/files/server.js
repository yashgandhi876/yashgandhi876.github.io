// A tiny shop. It only needs Node.js, and takes its settings from the environment.
const http = require('http'), fs = require('fs'), os = require('os');
const { VERSION = '1', PORT = 8080, HOST, GREETING = 'Hello', DATA_FILE = '/tmp/visits', NEED_DB, DB_URL, BOOT = 0, EAT_MB = 0 } = process.env;
if (NEED_DB && !DB_URL) { console.error('Error: DB_URL is missing'); process.exit(1); }
const started = Date.now(), memory = [];
let sick = false;
const visit = () => { const n = +(fs.existsSync(DATA_FILE) ? fs.readFileSync(DATA_FILE, 'utf8') : 0) + 1; fs.writeFileSync(DATA_FILE, String(n)); return n; };

const pages = {
  '/health': () => (sick ? [500, 'sick'] : [200, 'ok']),
  '/ready': () => (Date.now() - started >= BOOT * 1000 ? [200, 'ready'] : [503, 'not yet']),
  '/visit': () => { try { return [200, `visit ${visit()}`]; } catch (e) { return [500, `cannot write ${DATA_FILE}: Permission denied`]; } },
  '/sick': () => { sick = true; return [200, 'now I am sick']; },
  '/crash': () => { console.error('Error: something broke'); process.exit(1); },
};
const server = http.createServer((req, res) => {
  const [code, text] = pages[req.url]?.() ?? [200, `${GREETING} from shop ${VERSION} on ${os.hostname()}`];
  res.writeHead(code).end(text + '\n');
});
server.listen(PORT, HOST, () => {
  console.log(`shop ${VERSION} listens on ${PORT}`);
  for (let i = 0; i < EAT_MB; i++) memory.push(Buffer.alloc(1024 * 1024, 1)); // eats memory on purpose
});
process.on('SIGTERM', () => { console.log('SIGTERM: finishing, then bye'); server.close(() => process.exit(0)); server.closeAllConnections(); });

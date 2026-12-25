/* The practice database: tables, a hidden second set of rows, colouring and checking. Used by the pages, build.mjs and the tests. */
(root => {
  const TABLES = `CREATE TABLE customers (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, city VARCHAR(50), joined_on DATE NOT NULL);
CREATE TABLE products (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, category VARCHAR(20) NOT NULL, price INT NOT NULL);
CREATE TABLE orders (id INT PRIMARY KEY, customer_id INT NOT NULL, status VARCHAR(20) NOT NULL, placed_on DATE NOT NULL, total INT NOT NULL, FOREIGN KEY (customer_id) REFERENCES customers(id));
CREATE TABLE order_items (order_id INT NOT NULL, product_id INT NOT NULL, qty INT NOT NULL, price INT NOT NULL, PRIMARY KEY (order_id, product_id), FOREIGN KEY (order_id) REFERENCES orders(id), FOREIGN KEY (product_id) REFERENCES products(id));
CREATE TABLE departments (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL);
CREATE TABLE employees (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, salary INT NOT NULL, dept_id INT, manager_id INT, FOREIGN KEY (dept_id) REFERENCES departments(id));
CREATE TABLE logins (customer_id INT NOT NULL, day DATE NOT NULL, PRIMARY KEY (customer_id, day));
CREATE TABLE newsletter (id INT PRIMARY KEY, email VARCHAR(80) NOT NULL);
`;
  const ROWS = [`INSERT INTO customers VALUES (1,'Rhea','Pune','2025-11-02'), (2,'Amit','Delhi','2025-11-20'), (3,'Zoya','Mumbai','2025-12-05'), (4,'Karan','Pune','2026-01-15'), (5,'Neha',NULL,'2026-02-08');
INSERT INTO products VALUES (1,'Masala Tea','tea',120), (2,'Green Tea','tea',180), (3,'Filter Coffee','coffee',250), (4,'Cold Brew','coffee',320), (5,'Clay Cup','cup',90);
INSERT INTO orders VALUES (101,1,'paid','2026-01-05',490), (102,2,'paid','2026-01-12',180), (103,1,'cancelled','2026-01-20',320), (104,4,'paid','2026-02-03',540), (105,1,'paid','2026-02-14',500), (106,2,'pending','2026-02-21',640), (107,5,'paid','2026-03-02',120), (108,4,'paid','2026-03-09',680);
INSERT INTO order_items VALUES (101,1,2,120), (101,3,1,250), (102,2,1,180), (103,4,1,320), (104,1,3,120), (104,2,1,180), (105,3,2,250), (106,4,2,320), (107,1,1,120), (108,2,2,180), (108,4,1,320);
INSERT INTO departments VALUES (1,'IT'), (2,'HR'), (3,'Sales');
INSERT INTO employees VALUES (1,'Anita',150000,1,NULL), (2,'Rohan',90000,1,1), (3,'Meera',160000,1,1), (4,'Farah',60000,2,1), (5,'Neel',65000,2,4), (6,'Kabir',90000,1,1), (7,'Tara',70000,NULL,1);
INSERT INTO logins VALUES (1,'2026-03-01'), (1,'2026-03-02'), (1,'2026-03-03'), (1,'2026-03-05'), (2,'2026-03-01'), (2,'2026-03-03'), (4,'2026-03-07'), (4,'2026-03-08'), (4,'2026-03-09'), (4,'2026-03-10');
INSERT INTO newsletter VALUES (1,'rhea@example.com'), (2,'amit@example.com'), (3,'rhea@example.com'), (4,'zoya@example.com'), (5,'amit@example.com'), (6,'rhea@example.com');
`,
  /* hidden rows: more ties, more NULLs, other people. They catch a query that is only right by luck. */
  `INSERT INTO customers VALUES (1,'Isha','Goa','2025-10-01'), (2,'Dev',NULL,'2025-12-31'), (3,'Om','Delhi','2026-01-01'), (4,'Lata','Delhi','2026-01-15'), (5,'Rhea','Delhi','2026-02-08'), (6,'Pari',NULL,'2026-02-09'), (7,'Raj','Pune','2026-03-01');
INSERT INTO products VALUES (1,'Lemon Tea','tea',200), (2,'Black Tea','tea',100), (3,'Latte','coffee',300), (4,'Mocha','coffee',300), (5,'Steel Cup','cup',150), (6,'Tea Tin','cup',400);
INSERT INTO orders VALUES (201,1,'paid','2025-12-30',600), (202,1,'paid','2026-01-02',600), (203,2,'cancelled','2026-01-09',300), (204,3,'paid','2026-01-31',300), (205,3,'pending','2026-02-01',400), (206,4,'paid','2026-02-15',900), (207,4,'paid','2026-02-15',150), (208,5,'cancelled','2026-02-20',200), (209,1,'paid','2026-03-04',900), (210,3,'paid','2026-03-05',500);
INSERT INTO order_items VALUES (201,3,2,300), (202,4,2,300), (203,3,1,300), (204,2,3,100), (205,1,2,200), (206,3,2,300), (206,4,1,300), (207,5,1,150), (208,2,2,100), (209,1,3,200), (209,4,1,300), (210,1,1,200), (210,3,1,300);
INSERT INTO departments VALUES (1,'IT'), (2,'HR'), (3,'Sales'), (4,'Legal'), (5,'Ops');
INSERT INTO employees VALUES (1,'Uma',120000,1,NULL), (2,'Vik',200000,1,1), (3,'Asha',200000,1,1), (4,'Bina',62000,2,1), (5,'Chetan',70000,2,4), (6,'Diya',40000,3,1), (7,'Eshan',40000,3,6), (8,'Gita',90000,3,6), (9,'Hari',90000,3,6), (10,'Ira',55000,NULL,NULL), (11,'Jai',55000,NULL,4);
INSERT INTO logins VALUES (1,'2026-02-27'), (1,'2026-02-28'), (1,'2026-03-01'), (1,'2026-03-02'), (3,'2026-03-01'), (3,'2026-03-02'), (3,'2026-03-04'), (3,'2026-03-05'), (3,'2026-03-06'), (5,'2026-03-03');
INSERT INTO newsletter VALUES (1,'isha@example.com'), (2,'om@example.com'), (4,'lata@example.com'), (7,'om@example.com'), (9,'om@example.com');
`];
  const days = s => Date.parse(String(s).slice(0, 10)) / 864e5;
  let lib;
  const boot = init => lib ||= init();
  /* a new database for every run, so nothing one box does can break another */
  const open = (L, set = 0) => { const d = new L.Database();
    d.create_function('YEAR', x => x == null ? null : +String(x).slice(0, 4)); d.create_function('MONTH', x => x == null ? null : +String(x).slice(5, 7)); d.create_function('DAY', x => x == null ? null : +String(x).slice(8, 10)); d.create_function('DATEDIFF', (a, b) => a == null || b == null ? null : days(a) - days(b));
    d.run('PRAGMA foreign_keys = ON'); d.run(TABLES + ROWS[set]); return d; };
  /* every statement gives { columns, values } or { changed } */
  const run = (d, sql) => { const out = []; for (const st of d.iterateStatements(sql)) { const columns = st.getColumnNames(), values = []; while (st.step()) values.push(st.get()); if (columns.length) out.push({ columns, values }); else if (/^\s*(--[^\n]*\n\s*)*(insert|update|delete|replace)/i.test(st.getSQL())) out.push({ changed: d.getRowsModified() }); } return out; };
  const norm = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
  /* same rows? order = the columns whose order matters */
  const same = (a, b, order) => { if (!a?.columns || !b?.columns || a.columns.length !== b.columns.length || a.values.length !== b.values.length) return false; const text = r => r.map(norm).join('|'); if (order) { const keys = r => r.values.map(v => order.map(k => norm(v[k])).join('|')).join('\n'); if (keys(a) !== keys(b)) return false; } return a.values.map(text).sort().join('\n') === b.values.map(text).sort().join('\n'); };
  /* { ok, text } for an answer to a task */
  const grade = (L, sql, t) => { const go = (q, set) => { const d = open(L, set); try { const r = run(d, q); return t.state ? run(d, t.state)[0] : r.filter(x => x.columns).at(-1); } finally { d.close(); } };
    const got = go(sql, 0), want = go(t.sol, 0); if (!got) return { ok: false, text: 'Your query gave no table back. Start with SELECT.' };
    if (!same(got, want, t.order)) return { ok: false, got, text: t.state ? 'The table doesn’t end up right. Check which rows your statement touches.' : got.columns.length !== want.columns.length ? `This needs ${want.columns.length} column${want.columns.length > 1 ? 's' : ''}. Yours has ${got.columns.length}.` : got.values.length !== want.values.length ? `This should give ${want.values.length} row${want.values.length === 1 ? '' : 's'}. Yours gives ${got.values.length}.` : 'The number of rows is right, but a value, a column or the order is different.' };
    let hidden = false; try { hidden = same(go(sql, 1), go(t.sol, 1), t.order); } catch { /* counts as wrong */ }
    return hidden ? { ok: true, got } : { ok: false, got, text: 'Right for these rows, but wrong on a second, hidden set of rows. Think about ties, NULLs and people with no match.' }; };
  const WORDS = 'select|from|where|group|by|having|order|limit|offset|distinct|as|on|using|join|inner|left|right|full|outer|cross|natural|union|all|intersect|except|and|or|not|in|exists|between|like|is|null|case|when|then|else|end|with|recursive|over|partition|rows|range|preceding|following|unbounded|current|row|insert|into|values|update|set|delete|create|table|index|unique|view|drop|alter|add|column|primary|key|foreign|references|check|default|constraint|begin|start|transaction|commit|rollback|savepoint|explain|query|plan|analyze|asc|desc|truncate|if|cascade|conflict|do|duplicate|isolation|level|for|grant|to|returning';
  const TOK = new RegExp(`(--[^\\n]*)|('(?:[^']|'')*')|\\b(${WORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b`, 'gi');
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const tint = s => { let o = '', at = 0; for (const m of s.matchAll(TOK)) { o += esc(s.slice(at, m.index)) + `<span class="${m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'd'}">${esc(m[0])}</span>`; at = m.index + m[0].length; } return o + esc(s.slice(at)); };
  const cell = v => v === null ? '<i>NULL</i>' : esc(typeof v === 'number' && !Number.isInteger(v) ? String(Math.round(v * 100) / 100) : String(v));
  const html = r => r.map(x => x.columns ? `<div class="res"><table><thead><tr>${x.columns.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${x.values.slice(0, 100).map(v => `<tr>${v.map(c => `<td${typeof c === 'number' ? ' class="num"' : ''}>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="cnt">${x.values.length} row${x.values.length === 1 ? '' : 's'}${x.values.length > 100 ? ', first 100 shown' : ''}</p>` : `<p class="cnt">Done. ${x.changed} row${x.changed === 1 ? '' : 's'} changed.</p>`).join('');
  root.SQLG = { TABLES, ROWS, boot, open, run, same, grade, tint, html, esc };
})(globalThis);

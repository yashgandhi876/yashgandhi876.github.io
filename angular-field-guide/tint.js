/* Colours for code, used by the build and by the page. */
globalThis.NGT = (() => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), w = (c, t) => `<span class="${c}">${esc(t)}</span>`;
  const ts = /(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*')|(`(?:[^`\\]|\\.)*`)|(@\w+)|\b(class|const|let|return|new|import|from|export|this|if|else|for|of|async|await|extends|implements|function|interface|type|readonly|private|public|protected|static|null|undefined|true|false|throw|try|catch|typeof)\b|\b(\d+(?:\.\d+)?)\b/g;
  const html = /(<!--[\s\S]*?-->)|(@(?:if|else|for|empty|switch|case|default|let|defer|placeholder|loading|error)\b)|(<\/?[\w-]+|\/?>)|((?:\[\(?|\(|#|\*)?[\w.-]+(?:\)?\]|\))?(?==))|("[^"]*")|(\{\{[\s\S]*?\}\})/g;
  const walk = (s, re, f) => { let o = '', i = 0; for (const m of s.matchAll(re)) { o += esc(s.slice(i, m.index)) + f(m); i = m.index + m[0].length; } return o + esc(s.slice(i)); };
  const markup = s => walk(s, html, m => w(m[1] ? 'c' : m[2] ? 'k' : m[3] ? 't' : m[4] ? 'a' : m[5] ? 's' : 'v', m[0]));
  const code = s => walk(s, ts, m => m[3] ? (/[<{@]/.test(m[3]) ? '`' + markup(m[3].slice(1, -1)) + '`' : w('s', m[3])) : w(m[1] ? 'c' : m[2] ? 's' : m[4] ? 'd' : m[5] ? 'k' : 'n', m[0]));
  return { esc, tint: s => /^\s*[<@](?!Component|Service|Injectable|Directive|Pipe|NgModule|Input|Output)/.test(s) ? markup(s) : code(s) };
})();

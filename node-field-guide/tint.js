/* Colours for code, used by the build and by the page. */
globalThis.NDT = (() => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), w = (c, t) => `<span class="${c}">${esc(t)}</span>`;
  const re = /^(\/\/>.*)$|(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)|\b(class|const|let|return|new|import|from|export|default|this|super|if|else|for|of|while|async|await|extends|function|static|null|undefined|true|false|throw|try|catch|finally|typeof|type|switch|case|yield)\b|\b(require|module|exports|process|console|globalThis|__filename|__dirname)\b|\b(\d[\d_]*(?:\.\d+)?)\b/gm;
  const tint = s => { let o = '', i = 0; for (const m of s.matchAll(re)) { o += esc(s.slice(i, m.index)) + w(m[1] ? 'rq' : m[2] ? 'c' : m[3] ? 's' : m[4] ? 'k' : m[5] ? 'd' : 'n', m[0]); i = m.index + m[0].length; } return o + esc(s.slice(i)); };
  return { esc, tint };
})();

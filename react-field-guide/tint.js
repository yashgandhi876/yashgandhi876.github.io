/* Colours for code, used by the build and by the page. */
globalThis.RCT = (() => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), w = (c, t) => `<span class="${c}">${esc(t)}</span>`;
  const re = /(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|(`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.]*|<\/?>|\/>)|\b(class|const|let|return|new|import|from|export|default|this|super|if|else|for|of|while|async|await|extends|function|static|null|undefined|true|false|throw|try|catch|typeof|switch|case|yield)\b|\b(use[A-Z]\w*)\b|\b(\d+(?:\.\d+)?)\b/g;
  const tint = s => { let o = '', i = 0; for (const m of s.matchAll(re)) { if (m[2] && /[A-Za-z]$/.test(s.slice(0, m.index)) && m[2][0] === "'") { continue; } o += esc(s.slice(i, m.index)) + w(m[1] ? 'c' : m[2] || m[3] ? 's' : m[4] ? 't' : m[5] ? 'k' : m[6] ? 'd' : 'n', m[0]); i = m.index + m[0].length; } return o + esc(s.slice(i)); };
  return { esc, tint };
})();

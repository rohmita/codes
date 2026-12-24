// Kalkulator kecil tanpa eval: + − × ÷ ^ kurung, akar(), sin/cos/tan (derajat). Koma = desimal.
export function calc(src) {
  const s = String(src).toLowerCase().replace(/\s+/g, '').replace(/×|x/g, '*').replace(/÷|:/g, '/')
    .replace(/−/g, '-').replace(/,/g, '.').replace(/akar|sqrt|√/g, 'r');
  let i = 0;
  const eat = (c) => s[i] === c && ++i;
  const expr = () => { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } };
  const term = () => { let v = unary(); for (;;) { if (eat('*')) v *= unary(); else if (eat('/')) v /= unary(); else return v; } };
  const unary = () => (eat('-') ? -unary() : power());
  const power = () => { const v = atom(); return eat('^') ? v ** unary() : v; };
  const atom = () => {
    if (eat('(')) { const v = expr(); eat(')'); return v; }
    if (eat('r')) return Math.sqrt(atom());
    const fn = /^(sin|cos|tan)/.exec(s.slice(i));
    if (fn) { i += 3; return Math[fn[1]]((atom() * Math.PI) / 180); }
    const m = /^\d*\.?\d+/.exec(s.slice(i));
    if (!m) return NaN;
    i += m[0].length;
    return Number(m[0]);
  };
  const v = expr();
  return i === s.length && Number.isFinite(v) ? v : NaN;
}

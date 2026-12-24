// Model ekosistem laguna: jentik nyamuk -> ikan -> burung kuntul. Satu langkah = satu hari.
export function ekosistem(ikan0, kuntul0, hari = 30) {
  let J = 60, I = ikan0, K = kuntul0; const d = [[J, I, K]];
  for (let h = 0; h < hari; h++) {
    const mk = .0251 * J * I / (1 + .01 * J), mi = .0168 * I * K / (1 + .1 * I);
    const nJ = J + .5 * J * (1 - J / 140) - mk, nI = I + .204 * mk - .168 * I - mi, nK = K + .261 * mi - .049 * K;
    J = Math.max(.5, Math.min(200, nJ)); I = nI < .6 ? 0 : Math.min(80, nI); K = nK < .4 ? 0 : nK; d.push([J, I, K]);
  }
  return d;
}
export function nilaiEko(d) {
  const a = d.slice(-10), J = a.map(x => x[0]), I = a.map(x => x[1]), K = a.map(x => x[2]); const mx = Math.max(...J), mn = Math.min(...I), ay = Math.max(...J) - Math.min(...J);
  return { jentik: mx <= 60, ikan: mn >= 5, kuntul: Math.min(...K) >= 1, mx, mn, ay };
}

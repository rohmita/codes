export const $ = (sel, root = document) => root.querySelector(sel);

/** Membuat elemen: h('div', {class: 'x', onclick}, anak...) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

export const ROBOT_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="11" cy="7" rx="8" ry="3" fill="#6bbf59"/><ellipse cx="29" cy="7" rx="8" ry="3" fill="#6bbf59"/><path d="M20 8v5" stroke="#2f7a6a" stroke-width="2"/><circle cx="20" cy="23" r="12" fill="#fff" stroke="#2f7a6a" stroke-width="2.5"/><circle cx="20" cy="20" r="5" fill="#0f2e2a"/><circle cx="21" cy="19" r="1.8" fill="#f2a900"/><circle cx="20" cy="33" r="4" fill="#f2a900"/></svg>`;

export const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

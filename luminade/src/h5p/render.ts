import type { Project } from '../types';
import { esc } from '../util';
import { build, type Built } from './convert';
import { toDir } from './libs';

const MIME: Record<string, string> = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const uri = (b: Uint8Array, name: string) => `data:${MIME[name.split('.').pop()!] || 'application/octet-stream'};base64,${b64(b)}`;
const js = (s: string) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
const inPage = (id: string) => document.getElementById(id)?.textContent || '';

/** A site escapes text fields that take no markup before it hands them to the player; so does this page. */
function escapeText(b: Built, fields: any[], v: any): any {
  const one = (f: any, x: any): any => {
    if (x === undefined || x === null) return x;
    if (f.type === 'text') return f.tags || typeof x !== 'string' ? x : esc(x).replace(/&amp;(#?\w+;)/g, '&$1');
    if (f.type === 'group') return f.fields.length === 1 && !f.isSubContent ? one(f.fields[0], x) : escapeText(b, f.fields, x);
    if (f.type === 'list') return Array.isArray(x) ? x.map(i => one(f.field, i)) : x;
    if (f.type === 'library') return x.library ? { ...x, params: escapeText(b, b.set.semantics(toDir(x.library)), x.params) } : x;
    return x;
  };
  const o = { ...v };
  for (const f of fields) if (f.name in o) o[f.name] = one(f, o[f.name]);
  return o;
}

const L10N: Record<string, string> = {
  fullscreen: 'Layar penuh', disableFullscreen: 'Keluar dari layar penuh', download: 'Unduh', copyrights: 'Hak cipta', embed: 'Sematkan', size: 'Ukuran', showAdvanced: 'Tampilkan lanjutan', hideAdvanced: 'Sembunyikan lanjutan',
  copyrightInformation: 'Hak cipta', close: 'Tutup', title: 'Judul', author: 'Pembuat', year: 'Tahun', source: 'Sumber', license: 'Lisensi', thumbnail: 'Gambar kecil', reuse: 'Pakai ulang', reuseContent: 'Pakai ulang konten',
  confirmDialogHeader: 'Konfirmasi', confirmDialogBody: 'Lanjutkan? Tindakan ini tidak bisa dibatalkan.', cancelLabel: 'Batal', confirmLabel: 'Ya', contentChanged: 'Konten ini sudah berubah.', startingOver: 'Anda mulai dari awal.',
  resizeSubmitButtonLabel: 'Kirim', offlineDialogHeader: 'Koneksi terputus', offlineDialogBody: '', offlineDialogRetryMessage: '', offlineDialogRetryButtonLabel: 'Coba lagi', offlineSuccessfulSubmit: 'Terkirim', mainTitle: '', editInfoTitle: '', copyrightString: '',
};

/** One HTML page that plays the project with H5P's own player, used for the preview and the HTML export. */
export function renderPage(p: Project): string {
  const b = build(p, 'new');
  const dirs = b.set.closure([...new Set(b.libs)], false);
  let css = '', code = '';
  for (const d of dirs) {
    const lib = b.set.json(d, 'library.json');
    for (const { path } of lib.preloadedCss || []) {
      const base = path.split('/').slice(0, -1);
      css += '\n' + (b.set.text(d, path) || '').replace(/^\ufeff/, '').replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, _q, u) => {
        if (/^(data:|https?:|#)/.test(u)) return m;
        const clean = u.split(/[?#]/)[0], out = base.slice();
        for (const s of clean.split('/')) s === '..' ? out.pop() : s !== '.' && out.push(s);
        const full = out.join('/'), stem = full.replace(/\.\w+$/, '');
        if (/\.eot$/.test(full) || (/\.(ttf|otf|svg|woff)$/.test(full) && ['woff2', 'woff'].some(x => !full.endsWith(x) && b.set.file(d, stem + '.' + x)))) return 'url(data:,)';
        const f = b.set.file(d, full);
        return f ? `url(${uri(f, full)})` : 'url(data:,)';
      });
    }
    for (const { path } of lib.preloadedJs || []) code += `<script>${js((b.set.text(d, path) || '').replace(/^\ufeff/, ''))}\n</script>\n`;
  }
  const files: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.files)) files[k] = uri(v, k);
  const params = escapeText(b, b.set.semantics(toDir(b.main)), b.params);
  const integration = {
    baseUrl: '', url: '', siteUrl: '', postUserStatistics: false, ajax: {}, saveFreq: false, ajaxPath: '', l10n: { H5P: L10N }, loadedJs: [], loadedCss: [], hubIsEnabled: false,
    core: { styles: [], scripts: [] }, libraryUrl: '', fullscreenDisabled: 0,
    contents: { 'cid-1': {
      library: b.main, jsonContent: JSON.stringify(params), fullScreen: '0', exportUrl: '', embedCode: '', resizeCode: '', url: 'https://luminade.local/' + p.id, title: p.title, scripts: [], styles: [],
      metadata: { title: p.title, license: 'U' }, contentUserData: [{ state: '{}' }],
      displayOptions: { frame: false, export: false, embed: false, copyright: false, icon: false, copy: false },
    } },
  };
  const data = (x: any) => JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  const wide = p.kind === 'book';
  return `<!DOCTYPE html>
<html lang="${p.lang}" class="h5p-iframe"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin"><title>${esc(p.title)}</title>
<style>${inPage('h5p-core-css')}</style><style>${css}</style>
<style>html,body{margin:0;background:#fff;overflow:auto!important;height:auto!important}body{padding:${wide ? '0' : '16px'}}main{max-width:${wide ? '1180px' : '960px'};margin:0 auto}.h5p-content{border:0!important}</style>
</head><body><main><div class="h5p-content" data-content-id="1"></div></main>
<script>window.H5PIntegration=${data(integration)};</script>
<script>${js(inPage('h5p-core-js'))}</script>
<script>(function(){var f=${data(files)},g=H5P.getPath;H5P.getPath=function(p,i){return f[p]||(/^data:/.test(p)?p:g.call(H5P,p,i))};H5P.isFramed=false;})();</script>
${code}</body></html>`;
}

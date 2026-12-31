// Ajusta, no servidor, o que aparece no card de compartilhamento do link (WhatsApp, redes)
// e no <title>, usando a marca/descrição publicadas no painel admin (banco ar_config).
// Necessário porque os robôs de preview de link NÃO executam JavaScript: por isso a troca
// é feita aqui, na borda (edge), e não pelo site.js do navegador.
//
// Só intercepta a página inicial ("/"). Qualquer falha cai no fluxo normal (serve o site
// estático sem alteração), para nunca derrubar a home.

export const config = { matcher: '/' };

const SUPA = 'https://rtrigmekfyfvtwemtsyg.supabase.co';
const KEY = 'sb_publishable_1gmZCw_sTThUZHD4PcAM9Q_GkhcCfpo';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export default async function middleware(request) {
  try {
    const origin = new URL(request.url).origin;

    // index.html é servido como estático (o matcher '/' não casa '/index.html'): sem laço.
    const [htmlRes, cfgJson] = await Promise.all([
      fetch(origin + '/index.html', { headers: { 'x-mw': '1' } }),
      fetch(SUPA + '/rest/v1/ar_config?select=cfg&id=eq.1', { headers: { apikey: KEY } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
    ]);

    if (!htmlRes || !htmlRes.ok) return; // não consegui ler o HTML: segue normal
    let html = await htmlRes.text();

    // Segurança: só mexe se for mesmo a página real da loja. Em endereços *.vercel.app
    // com proteção de acesso, a leitura interna pode retornar a tela de login da Vercel —
    // nesse caso não alteramos nada e deixamos a resposta seguir normal.
    if (!/data-react-helmet="true"/.test(html)) return;

    const cfg = (cfgJson && cfgJson[0] && cfgJson[0].cfg) || {};
    const title = cfg.shareTitle || cfg.brand || '';
    const desc = cfg.metaDescription || '';

    if (title) {
      const t = esc(title);
      html = html.replace(/(<title data-react-helmet="true">)[^<]*(<\/title>)/, '$1' + t + '$2');
      html = html.replace(/(property="og:title" content=")[^"]*(")/, '$1' + t + '$2');
    }
    if (desc) {
      const d = esc(desc);
      html = html.replace(/(property="og:description" content=")[^"]*(")/, '$1' + d + '$2');
      html = html.replace(/(name="description" content=")[^"]*(")/, '$1' + d + '$2');
    }

    return new Response(html, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300',
        'x-share-meta': 'on'
      }
    });
  } catch (e) {
    return; // qualquer erro: serve o site normal, sem quebrar a home
  }
}

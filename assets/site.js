/* Runtime do site: configuração (marca/rodapé/imagens), cabeçalho mobile e frete+CEP.
   config.json é o padrão público; localStorage "siteConfig" sobrepõe só no navegador (preview). */
(function () {
  "use strict";

  var DEFAULTS = {
    brand: "SUA MARCA", titleSuffix: "", logo: "",
    footerEmail: "contato@suamarca.com.br", footerSocial: "REDES SOCIAIS",
    footerInfo2: "Acompanhe nossas promoções e novidades",
    footerInfo3: "Razão Social — CNPJ 00.000.000/0001-00",
    footerAddress: "Rua Exemplo, 123 - Centro",
    footerCep: "CEP 00000-000 — Cidade / UF",
    favicon: "", metaDescription: "", whatsapp: "999999",
    sym1Text: "", sym1Img: "", sym1Link: "", sym2Text: "", sym2Img: "", sym2Link: "",
    sym1M: { h: 28, x: 0, y: 0 }, sym1D: { h: 28, x: 0, y: 0 }, sym2M: { h: 28, x: 0, y: 0 }, sym2D: { h: 28, x: 0, y: 0 },
    logoM: { w: 150, x: 0, y: 0 }, logoD: { w: 114, x: 0, y: 0 },
    products: {}
  };

  var base = "assets/";
  try { var sc = document.currentScript && document.currentScript.src; if (sc) base = sc.replace(/[^/]*$/, ""); } catch (e) {}
  var root = base.replace(/assets\/$/, ""); // raiz relativa ('' ou '../')

  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; if (b) for (k in b) if (b[k] != null && b[k] !== "") o[k] = b[k];
    o.products = {}; if (a.products) for (k in a.products) o.products[k] = a.products[k];
    if (b && b.products) for (k in b.products) o.products[k] = b.products[k]; return o; }
  function localCfg() { try { return JSON.parse(localStorage.getItem("siteConfig") || "null"); } catch (e) { return null; } }

  var SVG = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="6" r="6"/><path d="M0 22.6C0 17.6 5.4 14 12 14s12 3.6 12 8.6c0 .8-.6 1.4-1.4 1.4H1.4C.6 24 0 23.4 0 22.6z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 2.8h2.4L7.2 15.2h13L22.6 6H4.8M6 10.6h15.4M10.2 6l.8 9.2M14 6v9.2M18.2 6l-.8 9.2"/><circle cx="8.6" cy="20" r="2"/><circle cx="18.6" cy="20" r="2"/></svg>',
    search: '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="9" stroke-width="1.4"/><path d="M17.6 17.6l6.2 6.2" stroke-width="2.6"/></svg>'
  };

  // logo: imagem, tamanho e posição (celular e computador), definidos no painel
  var PREVIEW = /[?&]preview=1/.test(location.search) && window.parent !== window;
  function applyLogo(cfg) {
    var st = document.documentElement.style, i;
    [["lm", cfg.logoM, 150], ["ld", cfg.logoD, 114]].forEach(function (d) {
      var o = d[1] || {};
      st.setProperty("--" + d[0] + "-w", (+o.w || d[2]) + "px");
      st.setProperty("--" + d[0] + "-x", (+o.x || 0) + "px");
      st.setProperty("--" + d[0] + "-y", (+o.y || 0) + "px");
    });
    // logo do cabeçalho: com link = mostra a foto; sem link = não aparece nada (sem "SUA MARCA")
    var els = document.querySelectorAll('[data-cfg="logo"]');
    for (i = 0; i < els.length; i++) {
      var lg = els[i];
      if (cfg.logo) {
        if (lg.getAttribute("src") !== cfg.logo) { lg.removeAttribute("srcset"); lg.src = cfg.logo; }
        lg.style.display = "";
      } else {
        lg.removeAttribute("src"); lg.removeAttribute("srcset"); lg.style.display = "none";
      }
    }
  }
  if (PREVIEW) window.addEventListener("message", function (e) {
    if (e.origin === location.origin && e.source === window.parent && e.data && e.data.type === "logo-preview") applyLogo(e.data.cfg || {});
    if (e.origin === location.origin && e.source === window.parent && e.data && e.data.type === "foot-preview") { footFocus = e.data.focus || ""; fillSymbols(e.data.cfg || {}); applyFootSizes(e.data.cfg || {}); toFooter(); }
  });
  // na prévia do rodapé, mantém o fim da página à vista
  var footFocus = "";
  function visible(sel) { return [].slice.call(document.querySelectorAll(sel)).filter(function (x) { return x.offsetWidth; })[0]; }
  function toFooter() {
    var s = footFocus === "social" && visible('.mf-icons,[class*="list--footer-icons-social"]');
    window.scrollTo(0, document.documentElement.scrollHeight);
    if (s && s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: "center" });
    var g = visible('.mf-gray,[class*="flexRow--footer-bottom"]'); if (!g) return;
    var r = g.getBoundingClientRect(); // o painel usa isto para posicionar as alças de arrastar
    window.parent.postMessage({ type: "foot-size", top: r.top, bottom: r.bottom }, location.origin);
  }
  if (PREVIEW && /[?&]foot=1/.test(location.search)) {
    window.addEventListener("load", toFooter); window.addEventListener("resize", toFooter);
    if (window.ResizeObserver) document.addEventListener("DOMContentLoaded", function () { new ResizeObserver(toFooter).observe(document.body); });
  }
  // selo opcional por produto, sobre a foto principal
  function addSelos(cfg) {
    var im = document.querySelectorAll('[data-cfg="prodimg"]:not([class*="thumbImg"])'), i, first = true;
    for (i = 0; i < im.length; i++) {
      var pr = cfg.products && cfg.products[im[i].getAttribute("data-prod")];
      if (isProductPage() && !first) break; first = false;
      if (!pr || !pr.selo) continue;
      var b = document.createElement("span"); b.className = "selo-foto"; b.textContent = pr.selo;
      im[i].parentNode.style.position = "relative"; im[i].parentNode.appendChild(b);
    }
  }

  // favicon (ícone da aba) e descrição (meta description)
  function applyMeta(cfg) {
    if (cfg.favicon) {
      var links = document.querySelectorAll('link[rel~="icon"]'), i;
      if (!links.length) { var l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); links = [l]; }
      for (i = 0; i < links.length; i++) { links[i].href = cfg.favicon; links[i].removeAttribute("type"); }
    }
    if (cfg.metaDescription) {
      var m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.setAttribute("name", "description"); document.head.appendChild(m); }
      m.setAttribute("content", cfg.metaDescription);
    }
  }

  // "Bem vindo, Entre ou Cadastre-se" no cabeçalho do computador (ainda estático)
  function addDesktopLogin() {
    var cart = document.querySelector('.vtex-sticky-layout-0-x-wrapper--sticky-header [class*="minicartWrapperContainer"]');
    if (!cart || document.querySelector(".d-login")) return;
    var cell = cart.parentNode, slot = cell.previousElementSibling;
    var b = document.createElement("button");
    b.type = "button"; b.className = "d-login";
    b.innerHTML = SVG.user + "<span>Bem vindo, Entre<br>ou Cadastre-se</span>";
    if (slot && !slot.textContent.trim() && !slot.querySelector("img,input,svg")) slot.appendChild(b);
    else cell.parentNode.insertBefore(b, cell);
  }

  // ---------- menu mobile (abre nos três traços) ----------
  // categorias com link vazio ainda são estáticas: basta preencher o endereço quando existirem
  var MENU = [["Televisores", ""], ["Soundbar", ""], ["Impressoras 3D", ""], ["Ar condicionado", "index.html"],
    ["Bike Elétrica", ""], ["Notebook", ""], ["Fotografia", ""], ["Cupons", ""]];
  function buildMenu(btn) {
    var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M8 4l8 8-8 8"/></svg>';
    var m = document.createElement("div");
    m.id = "m-drawer"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "Menu");
    m.innerHTML = '<div class="md-panel"><div class="md-head"><h2>Menu</h2><button type="button" class="md-x" aria-label="Fechar menu">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3l18 18M21 3L3 21"/></svg></button></div>' +
      '<form class="md-search" onsubmit="return false"><input type="search" aria-label="Buscar" placeholder="Você procura por qual produto?"/><button type="submit" aria-label="Buscar">' + SVG.search + '</button></form>' +
      '<div class="md-btns"><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="7" r="5.500"/><path d="M3.500 23c0-6 3.500-9 8.500-9s8.500 3 8.500 9"/></svg>Minha Conta</button>' +
      '<button type="button" class="red"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V2l3 2 3-2 3 2 3-2 3 2v13M4 21h15.500a2.500 2.500 0 0 0 2.500-2.500V17H8v1.500A2.500 2.500 0 0 1 5.500 21"/></svg>Meus Pedidos</button></div><nav>' +
      MENU.map(function (c) { return c[1] ? '<a href="' + root + c[1] + '">' + c[0] + arrow + '</a>' : '<button type="button">' + c[0] + arrow + '</button>'; }).join("") + '</nav></div>';
    document.body.appendChild(m);
    var x = m.querySelector(".md-x");
    function toggle(on) {
      m.classList.toggle("on", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
      document.documentElement.style.overflow = on ? "hidden" : ""; (on ? x : btn).focus({ preventScroll: true });
    }
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () { toggle(true); });
    x.addEventListener("click", function () { toggle(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("on")) toggle(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 768 && m.classList.contains("on")) toggle(false); });
  }

  // ---------- cabeçalho mobile ----------
  function buildHeader(cfg) {
    if (document.getElementById("m-topbar")) return;
    var h = document.createElement("header");
    h.id = "m-topbar";
    h.innerHTML =
      '<div class="m-bar">' +
        '<button class="m-ic-btn m-menu" aria-label="Menu">' + SVG.menu + '</button>' +
        '<a class="m-logo" href="' + root + 'index.html"><img data-cfg="logo" alt=""/></a>' +
        '<div class="m-right">' +
          '<a class="m-ic-btn m-acct" href="#" aria-label="Minha conta">' + SVG.user + '</a>' +
          '<a class="m-ic-btn m-cart" href="' + root + 'checkout.html" aria-label="Carrinho">' + SVG.cart + '<span class="m-badge" hidden></span></a>' +
        '</div>' +
      '</div>' +
      '<form class="m-search" onsubmit="return false">' +
        '<input type="search" placeholder="Você procura por qual produto?"/>' +
        '<button type="submit" aria-label="Buscar">' + SVG.search + '</button>' +
      '</form>';
    document.body.insertBefore(h, document.body.firstChild);
    buildMenu(h.querySelector(".m-menu"));
  }

  // ---------- Oferta de inauguração: 20% OFF no preço à vista (valor verde) ----------
  // Altera SOMENTE o preço à vista em destaque (spotPrice / "R$ X à vista"). Não toca em
  // "de", parcelas, economia, nem em cor/layout: reescreve apenas os dígitos, mantendo os
  // mesmos spans e classes. Para ENCERRAR a promoção, defina OFERTA = 0.
  var OFERTA = 0.20;
  function _ofGrupos(s) { var g = []; while (s.length > 3) { g.unshift(s.slice(-3)); s = s.slice(0, -3); } g.unshift(s); return g; }
  function _ofRepreco(cc, fator) {
    if (!cc || cc.getAttribute("data-of")) return;
    var ints = cc.querySelectorAll('[class*="currencyInteger"]');
    if (!ints.length) return;
    var frac = cc.querySelector('[class*="currencyFraction"]');
    var it = "", a; for (a = 0; a < ints.length; a++) it += ints[a].textContent.replace(/\D/g, "");
    var fr = frac ? frac.textContent.replace(/\D/g, "") : "00";
    var val = parseFloat(it + "." + (fr || "0"));
    if (!isFinite(val)) return;
    var novo = Math.round(val * fator * 100) / 100;
    var ni = Math.floor(novo + 1e-9), nf = Math.round((novo - ni) * 100);
    if (nf === 100) { ni += 1; nf = 0; }
    var nfs = (nf < 10 ? "0" : "") + nf, grupos = _ofGrupos(String(ni)), b;
    if (grupos.length === ints.length) {
      for (b = 0; b < ints.length; b++) ints[b].textContent = grupos[b];
      if (frac) frac.textContent = nfs;
    } else {
      var grp = cc.querySelector('[class*="currencyGroup"]'), clsI = ints[0].className, clsG = grp ? grp.className : "", mid = "", c;
      for (c = 0; c < grupos.length; c++) { if (c) mid += '<span class="' + clsG + '">.</span>'; mid += '<span class="' + clsI + '">' + grupos[c] + '</span>'; }
      var code = cc.querySelector('[class*="currencyCode"]'), lit = cc.querySelector('[class*="currencyLiteral"]'), dec = cc.querySelector('[class*="currencyDecimal"]');
      if (frac) frac.textContent = nfs;
      cc.innerHTML = (code ? code.outerHTML : "") + (lit ? lit.outerHTML : "") + mid + (dec ? dec.outerHTML : "") + (frac ? frac.outerHTML : "");
    }
    cc.setAttribute("data-of", "1");
  }
  function aplicarOferta() {
    if (!OFERTA || OFERTA <= 0) return;
    try {
      var sv = document.querySelectorAll('[class*="spotPriceValue"]'), i;
      for (i = 0; i < sv.length; i++) {
        try { var cc = sv[i].querySelector('[class*="currencyContainer"]') || sv[i]; _ofRepreco(cc, 1 - OFERTA); } catch (e) {}
      }
    } catch (e) {}
  }

  // ---------- aplicar configuração ----------
  function apply(cfg) {
    try { document.title = cfg.brand + (cfg.titleSuffix ? " - " + cfg.titleSuffix : ""); } catch (e) {}
    applyMeta(cfg);
    if (window.renderCheckout) { // checkout.html: página própria, sem o cabeçalho e o rodapé da loja
      applyLogo(cfg); fillSymbols(cfg); buildCookieConsent();
      window.renderCheckout({ cfg: cfg, cart: Cart, base: base, svg: SVG, pay: FOOT_PAY });
      return;
    }
    buildHeader(cfg);
    applyLogo(cfg);
    addDesktopLogin();
    var i, els;
    els = document.querySelectorAll('[data-cfg="logo"]');
    for (i = 0; i < els.length; i++) { els[i].setAttribute("alt", cfg.brand || ""); els[i].removeAttribute("data-src"); }
    els = document.querySelectorAll('[data-cfg="brand"]'); for (i = 0; i < els.length; i++) els[i].textContent = cfg.brand || "";
    setField("footerSocial", cfg.footerSocial); setField("footerInfo2", cfg.footerInfo2); setField("footerInfo3", cfg.footerInfo3);
    // um único e-mail de contato vale em todo o site: preenche TODOS os campos de e-mail da página
    els = document.querySelectorAll('[data-cfg="footerEmail"]');
    for (i = 0; i < els.length; i++) { els[i].textContent = cfg.footerEmail || ""; if (cfg.footerEmail && els[i].tagName === "A") els[i].setAttribute("href", "mailto:" + cfg.footerEmail); }
    els = document.querySelectorAll('[data-cfg="prodimg"]');
    for (i = 0; i < els.length; i++) {
      var im = els[i], id = im.getAttribute("data-prod"), p = cfg.products && cfg.products[id];
      smartImg(im); // fallback inteligente: link quebrado -> placeholder
      if (p && p.img) { im.removeAttribute("srcset"); im.removeAttribute("data-src"); im.removeAttribute("sizes"); im.src = p.img; }
    }
    tagColumns();
    wireGallery();
    addVoltage();
    addDiscountFlag(cfg);
    addSelos(cfg);
    wireDisclosures();
    mountFrete();
    wireCart();
    fixFooter();
    footerExtras(cfg);
    hideFooterSections();
    buildCustomFooter(cfg);
    fillSymbols(cfg);
    applyFootSizes(cfg);
    addVoltageFilter();
    wireFilters();
    mobilePaginate();
    buildCookieConsent();
    aplicarOferta();
  }

  // cadeadinho de privacidade + janela de consentimento de cookies
  function buildCookieConsent() {
    if (PREVIEW || document.getElementById("cookie-fab")) return;
    var fab = document.createElement("button");
    fab.id = "cookie-fab"; fab.type = "button"; fab.setAttribute("aria-label", "Privacidade e cookies");
    fab.innerHTML = '<svg viewBox="0 0 46 46" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="12" y="21" width="21.6" height="15.6" rx="1.8"/><path d="M17.4 20.6V18a5.5 5.5 0 0 1 10.4-2.3"/><circle cx="22.8" cy="27.2" r="3.3" fill="#fff" stroke="none"/><rect x="20.9" y="28" width="3.8" height="5.4" rx=".7" fill="#fff" stroke="none"/></svg>';
    var modal = document.createElement("div");
    modal.id = "cookie-modal";
    modal.innerHTML =
      '<div class="ck-head"><b>Controle sua privacidade</b><span>AdOpt</span></div>' +
      '<p class="ck-txt">Nosso site usa cookies para melhorar a navegação.</p>' +
      '<div class="ck-box">Usamos cookies para compartilhar dados de análise, publicidade, dados de usuários e personalização de anúncios com o Google.</div>' +
      '<div class="ck-links"><a href="#">Política de Privacidade</a> – <a href="#">Política de Cookies</a></div>' +
      '<div class="ck-btns"><button type="button" class="ck-opt">Minhas opções</button><button type="button" class="ck-rej">Rejeitar</button><button type="button" class="ck-acc">Aceitar</button></div>';
    document.body.appendChild(fab);
    document.body.appendChild(modal);
    function close() { modal.classList.remove("on"); fab.classList.remove("fab-on"); }
    fab.addEventListener("click", function () { modal.classList.toggle("on"); fab.classList.toggle("fab-on", modal.classList.contains("on")); });
    modal.querySelector(".ck-acc").addEventListener("click", function () { try { localStorage.setItem("cookieConsent", "accepted"); } catch (e) {} close(); });
    modal.querySelector(".ck-rej").addEventListener("click", function () { try { localStorage.setItem("cookieConsent", "rejected"); } catch (e) {} close(); });
    modal.querySelector(".ck-opt").addEventListener("click", function () { modal.classList.toggle("ck-expanded"); });
    var c = null; try { c = localStorage.getItem("cookieConsent"); } catch (e) {}
    if (!c) setTimeout(function () { modal.classList.add("on"); fab.classList.add("fab-on"); }, 600);
  }

  // remove seções indesejadas do rodapé (ex.: DEPARTAMENTOS)
  function hideFooterSections() {
    var f = document.querySelector(".vtex-store-footer-2-x-footerLayout");
    if (!f) return;
    var els = f.querySelectorAll("*"), i;
    for (i = 0; i < els.length; i++) {
      var t = (els[i].textContent || "").replace(/\s+/g, "");
      if (/^DEPARTAMENTOS/i.test(t) && /Cupons$/i.test(t) && t.length < 160) els[i].style.display = "none";
    }
    // remove colunas vazias que sobraram (ex.: espaço do DEPARTAMENTOS oculto)
    var cols = f.querySelectorAll('[class*="flexCol"]');
    for (i = 0; i < cols.length; i++) {
      if (cols[i].offsetHeight > 24 && (cols[i].textContent || "").replace(/\s+/g, "").length < 3 && !cols[i].querySelector("img")) cols[i].style.display = "none";
    }
  }

  // campos restantes do rodapé: endereço, CEP (mesmo estilo da Razão Social) e limpeza de "Fujioka"
  function footerExtras(cfg) {
    var f = document.querySelector(".vtex-store-footer-2-x-footerLayout");
    if (!f) return;
    var ref = document.querySelector('[data-cfg="footerInfo3"]');
    if (ref) ref.classList.add("foot-biz");
    // referência de tamanho e fonte: a linha "Segunda à Sexta..." do atendimento (mesmo padrão pedido)
    var refLine = null, all = f.querySelectorAll("p,span,div"), j;
    for (j = 0; j < all.length; j++) { if (all[j].children.length) continue; if (/Segunda.+Sexta/i.test(all[j].textContent || "")) { refLine = all[j]; break; } }
    var rcs = getComputedStyle(refLine || ref || f);
    function matchStyle(el) { if (!rcs) return; el.style.fontSize = rcs.fontSize; el.style.fontFamily = rcs.fontFamily; el.style.fontWeight = rcs.fontWeight; el.style.color = rcs.color; el.style.lineHeight = rcs.lineHeight; }
    if (ref) matchStyle(ref);
    var els = f.querySelectorAll("p,span,div,a"), i;
    for (i = 0; i < els.length; i++) {
      var el = els[i]; if (el.children.length > 1) continue;
      var t = (el.textContent || "").trim(); if (!t || t.length > 90) continue;
      if (/Anhanguera/i.test(t)) { el.textContent = cfg.footerAddress || t; matchStyle(el); el.classList.add("foot-biz"); }
      else if (/^Cep\s/i.test(t) && /Goi/i.test(t)) { el.textContent = cfg.footerCep || t; matchStyle(el); el.classList.add("foot-biz"); }
    }
    // limpa "Fujioka" em qualquer nó de texto do rodapé
    try {
      var w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT, null), tn;
      while ((tn = w.nextNode())) {
        if (!/fujioka/i.test(tn.nodeValue)) continue;
        // campos definidos no painel (data-cfg): mostra exatamente como foi digitado, sem trocar nada
        if (tn.parentElement && tn.parentElement.closest("[data-cfg]")) continue;
        var pt = tn.parentElement ? tn.parentElement.textContent : "";
        if (/REDES SOCIAIS/i.test(pt)) tn.nodeValue = tn.nodeValue.replace(/\s*fujioka/ig, "");
        else tn.nodeValue = tn.nodeValue.replace(/fujioka/ig, cfg.brand || "");
      }
    } catch (e) {}
  }

  // opção 220V no grupo Voltagem (todos os produtos são 220V)
  function addVoltageFilter() {
    var titles = document.querySelectorAll('[class*="filterTitle"]'), i;
    for (i = 0; i < titles.length; i++) {
      if (!/Voltagem/i.test(titles[i].textContent)) continue;
      var box = titles[i].closest(".vtex-search-result-3-x-filter") || titles[i].parentElement;
      if (!box || box.querySelector(".volt-inject")) continue;
      var d = document.createElement("div");
      d.className = "volt-inject";
      d.innerHTML = '<label class="volt-op"><input type="checkbox"> <span>220V</span></label>';
      box.appendChild(d);
    }
  }

  // filtros funcionais: Categoria, BTUs, Marca (filtragem client-side da grade)
  function wireFilters() {
    var gallery = document.querySelector(".vtex-search-result-3-x-gallery");
    if (!gallery || gallery.__filt) return; gallery.__filt = 1;
    var items = [].slice.call(gallery.querySelectorAll(".vtex-search-result-3-x-galleryItem"));
    var BRANDS = ["LG", "Gree", "Aiwa", "Elgin", "TCL", "Agratto", "Midea", "Springer", "Samsung", "Philco", "Consul", "Electrolux"];
    items.forEach(function (it) {
      var name = it.textContent || "", brand = "", b;
      for (b = 0; b < BRANDS.length; b++) if (new RegExp("\\b" + BRANDS[b] + "\\b", "i").test(name)) { brand = BRANDS[b].toLowerCase(); break; }
      var m = name.match(/(\d{1,2})\.(\d{3})\s*BTU/i);
      it.setAttribute("data-brand", brand);
      it.setAttribute("data-btu", m ? (m[1] + "." + m[2]) : "");
    });
    var cbs = [].slice.call(document.querySelectorAll('input[type=checkbox]'));
    function valOf(cb) { var e = cb, k; for (k = 0; k < 4; k++) { var p = e.parentElement; if (p) { var t = p.textContent.trim(); if (t && t.length < 28) return t; } e = e.parentElement; } return ""; }
    function typeOf(v) {
      if (/^\d{1,2}\.\d{3}$/.test(v)) return "btu";
      if (/^(LG|Gree|Aiwa|Elgin|TCL|Agratto|Midea|Springer|Samsung|Philco|Consul|Electrolux)$/i.test(v)) return "brand";
      if (/condicionado|lava|clima|louça|filamento|cortina/i.test(v)) return "cat";
      return "other";
    }
    function apply() {
      var sel = { cat: [], btu: [], brand: [] };
      cbs.forEach(function (cb) { if (cb.checked) { var v = valOf(cb), t = typeOf(v); if (sel[t]) sel[t].push(v.toLowerCase()); } });
      items.forEach(function (it) {
        var ok = true;
        if (sel.btu.length) ok = ok && sel.btu.indexOf(it.getAttribute("data-btu")) >= 0;
        if (sel.brand.length) ok = ok && sel.brand.indexOf(it.getAttribute("data-brand")) >= 0;
        if (sel.cat.length) ok = ok && sel.cat.indexOf("ar condicionado") >= 0;
        it.__off = !ok;
      });
      var cnt = document.querySelector('[class*="totalProducts"]');
      if (cnt) { var vis = 0; for (var j = 0; j < items.length; j++) if (!items[j].__off) vis++;
        cnt.innerHTML = cnt.innerHTML.replace(/\d+/, vis); }
    }
    cbs.forEach(function (cb) { cb.addEventListener("change", function () { apply(); if (gallery.__page) gallery.__page(); }); });
  }

  // ===== Rodapé mobile novo e limpo (ordem: central > redes > empresa > legal > links > pagamento > powered) =====
  var FOOT_PAY = [
    "payment-icon-1___b61ccfcde1df756f21a571b70fa1744b", "payment-icon-2___018c90e267ba7fd4c6bccff8eaed1b53",
    "payment-icon-3___beee119e84482304ea0d962fcaf846d3", "payment-icon-4___ab330b96225026a21ecf73596c5c40ce",
    "payment-icon-5___81d757b3e813ce082f32a6bf0d89cc94", "payment-icon-6___242791e582364f7376fe4fdaa1050cfb",
    "payment-icon-7___434ea0a6f10dec1c4dc3e88d5e42d192", "payment-icon-8___220bb085640b2db42eb7d4073a6ff298",
    "payment-icon-9___3c106af1af6e7773386275433947d2c8", "boleto-white___a22b6688940ec2b9df099a96418c7511"
  ].map(function (n) { return "https://fujioka.vtexassets.com/assets/vtex/assets-builder/fujioka.store/0.6.7/footer/" + n + ".svg"; });
  var FOOT_LINKS = ["Política de Entrega de Produtos", "Aviso de Privacidade", "Política de Pagamento", "Política de Trocas e Devoluções", "Fornecedores e Parceiros", "Política de Cookies", "FAQ - Perguntas Frequentes"];
  var FOOT_LEGAL = "Venda exclusiva para pessoa física. Preços e condições de pagamento exclusivos para o site (podendo ou não refletir os valores da rede de lojas físicas), com validade somente para o dia de hoje ou enquanto durarem os estoques. O preço válido será o mostrado no carrinho de compras, no momento da finalização do pedido. Alguns produtos ou categorias podem ter condições comerciais exclusivas, com juros de 0,99% ao mês. *Frete grátis exclusivo para produtos selecionados. Imagens meramente ilustrativas.";
  var FOOT_SOCIAL = {
    fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-4.500v-7.500h2.600l.4-3h-3V9.600c0-.9.300-1.500 1.500-1.500h1.600V5.400c-.3 0-1.200-.1-2.300-.1-2.300 0-3.900 1.400-3.900 4v2.200H9.800v3h2.600V22H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c2.7 0 3 0 4.1.1 1 .1 1.6.2 2 .4.5.2.9.5 1.3.9.4.4.7.8.9 1.3.2.4.3 1 .4 2C20.9 7.7 21 8 21 12s0 4.3-.1 5.4c-.1 1-.2 1.6-.4 2-.2.5-.5.9-.9 1.3-.4.4-.8.7-1.3.9-.4.2-1 .3-2 .4C15.3 22 15 22 12 22s-3.3 0-4.4-.1c-1-.1-1.6-.2-2-.4a3.5 3.5 0 0 1-1.3-.9 3.5 3.5 0 0 1-.9-1.3c-.2-.4-.3-1-.4-2C3 15.3 3 15 3 12s0-3.3.1-4.4c.1-1 .2-1.6.4-2 .2-.5.5-.9.9-1.3.4-.4.8-.7 1.3-.9.4-.2 1-.3 2-.4C8.7 2 9 2 12 2zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 8.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4zM17.8 5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.5a3 3 0 0 0-2.1-2.1C19 5 12 5 12 5s-7 0-8.9.4A3 3 0 0 0 1 7.5 31 31 0 0 0 .6 12 31 31 0 0 0 1 16.5a3 3 0 0 0 2.1 2.1C5 19 12 19 12 19s7 0 8.9-.4a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23.4 12 31 31 0 0 0 23 7.5zM9.8 15.3V8.7l5.7 3.3z"/></svg>'
  };
  function buildCustomFooter(cfg) {
    if (document.getElementById("m-footer-custom")) { updateCustomFooter(cfg); return; }
    var el = document.createElement("footer");
    el.id = "m-footer-custom";
    el.innerHTML =
      '<div class="mf-sec"><h4>CENTRAL DE ATENDIMENTO</h4>' +
        '<a class="mf-email" href="#"></a>' +
        '<div class="mf-ht">Horário de Atendimento:</div>' +
        '<div class="mf-line">Segunda à Sexta 08:00 às 12:00 e 14:00 às 18:00;</div>' +
        '<div class="mf-line"><b>Chat:</b> de segunda a sexta das 08h00 às 17h50;</div></div>' +
      '<div class="mf-sec"><h4 class="mf-social-title"></h4>' +
        '<div class="mf-promo"></div>' +
        '<div class="mf-icons"><a href="#" aria-label="Facebook">' + FOOT_SOCIAL.fb + '</a><a href="#" aria-label="Instagram">' + FOOT_SOCIAL.ig + '</a><a href="#" aria-label="YouTube">' + FOOT_SOCIAL.yt + '</a></div></div>' +
      '<div class="mf-sec mf-company"><div class="mf-cnpj"></div><div class="mf-addr"></div><div class="mf-cep"></div></div>' +
      '<div class="mf-sec mf-legal">' + FOOT_LEGAL + '</div>' +
      '<div class="mf-sec mf-links">' + FOOT_LINKS.map(function (l) { return '<a href="#">' + l + '</a>'; }).join("") + '</div>' +
      '<div class="mf-gray"><h4>FORMAS DE PAGAMENTO</h4>' +
        '<div class="mf-pay">' + FOOT_PAY.map(function (u) { return '<img src="' + u + '" alt="" loading="lazy"/>'; }).join("") + '</div>' +
        '<div class="foot-symbols"></div></div>';
    document.body.appendChild(el);
    updateCustomFooter(cfg);
  }
  // número do carrinho: só aparece quando há itens
  function setCartCount(n) {
    n = Math.max(0, parseInt(n, 10) || 0);
    [].forEach.call(document.querySelectorAll(".m-badge"), function (b) { b.textContent = n || ""; b.hidden = !n; });
  }
  // carrinho guardado no navegador do cliente: [{id, v: voltagem, q: quantidade}]
  var Cart = {
    get: function () { try { var c = JSON.parse(localStorage.getItem("cart") || "[]"); return Array.isArray(c) ? c.filter(function (x) { return x && x.id && x.q > 0 && x.v !== "110V"; }) : []; } catch (e) { return []; } },
    set: function (c) { try { localStorage.setItem("cart", JSON.stringify(c)); } catch (e) {} setCartCount(Cart.count()); },
    count: function () { return Cart.get().reduce(function (n, x) { return n + x.q; }, 0); },
    // more = true soma mais um; senão só garante que o produto está no carrinho
    add: function (id, v, more) {
      var c = Cart.get(), f = c.filter(function (x) { return x.id === id && x.v === v; })[0];
      if (!f) c.push({ id: id, v: v, q: 1 }); else if (more) f.q = Math.min(99, f.q + 1);
      Cart.set(c);
    }
  };
  function wireCart() {
    var ic = document.querySelector('.vtex-sticky-layout-0-x-wrapper--sticky-header [class*="minicartWrapperContainer"]');
    if (ic && !ic.querySelector(".m-badge")) {
      var bd = document.createElement("span"); bd.className = "m-badge d-badge"; bd.hidden = true; ic.appendChild(bd);
      ic.style.cursor = "pointer";
      ic.addEventListener("click", function () { location.href = root + "checkout.html"; });
    }
    setCartCount(Cart.count());
    window.addEventListener("pageshow", function () { setCartCount(Cart.count()); });
    if (!isProductPage()) return;
    var pid = (location.pathname.match(/(\d+)(?:\.html)?$/) || [])[1];
    if (!pid) return;
    function bind(kind, fn) {
      [].forEach.call(document.querySelectorAll('[class*="buttonText--' + kind + '"]'), function (t) {
        var b = t.closest("button"); if (b) b.addEventListener("click", function (e) { e.preventDefault(); fn(); });
      });
    }
    function volt() { var o = document.querySelector(".v-sel"), m = o && o.textContent.match(/\d{3}\s*V/i); return m ? m[0].replace(/\s/g, "").toUpperCase() : ""; }
    bind("product-buy", function () { Cart.add(pid, volt()); location.href = root + "checkout.html"; });
    bind("product-add-to-cart", function () {
      Cart.add(pid, volt(), true);
      var t = document.querySelector(".cart-toast");
      if (!t) { t = document.createElement("a"); t.className = "cart-toast"; t.href = root + "checkout.html"; t.setAttribute("role", "status"); document.body.appendChild(t); }
      t.innerHTML = "Produto adicionado <b>Ver carrinho</b>"; t.classList.add("on");
      clearTimeout(t.__h); t.__h = setTimeout(function () { t.classList.remove("on"); }, 3500);
    });
  }
  window.setCartCount = setCartCount;
  // altura da parte cinza (t = espaço em cima, b = embaixo) e tamanho dos ícones (p = pagamento, s = redes), por aparelho
  var FOOT_SIZE = { M: { t: 26, b: 32, p: 46, s: 24 }, D: { t: 44, b: 53, p: 34, s: 24 } }, FOOT_MAX = { t: 200, b: 200, p: 80, s: 60 };
  function applyFootSizes(cfg) {
    ["M", "D"].forEach(function (d) {
      var o = cfg["foot" + d] || {}, st = document.documentElement.style;
      Object.keys(FOOT_MAX).forEach(function (k) {
        var v = o[k] == null || isNaN(+o[k]) ? FOOT_SIZE[d][k] : Math.max(0, Math.min(FOOT_MAX[k], +o[k])), n = "--f" + d.toLowerCase() + k;
        if (k === "t" || k === "b") st.setProperty(n, v + "px");
        else st.setProperty(n, v / FOOT_SIZE[d][k]); // ícones: proporção sobre o tamanho original
      });
    });
  }
  // dois símbolos do rodapé (texto + imagem por link), definidos no painel; vazios não aparecem
  function fillSymbols(cfg) {
    // o checkout tem símbolos próprios (csym1…); a loja usa sym1…
    var boxes = document.querySelectorAll(".foot-symbols"), i, n, S = window.renderCheckout ? "csym" : "sym";
    for (i = 0; i < boxes.length; i++) {
      boxes[i].textContent = "";
      for (n = 1; n <= 2; n++) {
        var text = (cfg[S + n + "Text"] || "").trim(), src = (cfg[S + n + "Img"] || "").trim(), link = (cfg[S + n + "Link"] || "").trim();
        if (!/^(https:\/\/|data:image\/)/i.test(src)) src = "";
        if (!text && !src) continue;
        var el = document.createElement(/^https:\/\//i.test(link) ? "a" : "div");
        el.className = "foot-symbol";
        ["M", "D"].forEach(function (d) {
          var o = cfg[S + n + d] || {}, k = d.toLowerCase();
          el.style.setProperty("--" + k + "h", (+o.h || 28) + "px");
          el.style.setProperty("--" + k + "x", (+o.x || 0) + "px");
          el.style.setProperty("--" + k + "y", (+o.y || 0) + "px");
        });
        if (el.tagName === "A") { el.href = link; el.target = "_blank"; el.rel = "noopener"; }
        if (text) { var t = document.createElement("span"); t.textContent = text; el.appendChild(t); }
        if (src) { var im = document.createElement("img"); im.src = src; im.alt = text || "Símbolo"; im.onerror = function () { this.remove(); }; el.appendChild(im); }
        boxes[i].appendChild(el);
      }
    }
  }
  function updateCustomFooter(cfg) {
    var el = document.getElementById("m-footer-custom"); if (!el) return;
    function set(sel, val) { var x = el.querySelector(sel); if (x) x.textContent = val || ""; }
    var mail = el.querySelector(".mf-email"); if (mail) { mail.textContent = cfg.footerEmail || ""; if (cfg.footerEmail) mail.href = "mailto:" + cfg.footerEmail; }
    set(".mf-social-title", cfg.footerSocial);
    set(".mf-promo", cfg.footerInfo2);
    set(".mf-cnpj", cfg.footerInfo3);
    set(".mf-addr", cfg.footerAddress);
    set(".mf-cep", cfg.footerCep);
  }

  // rodapé mobile: empilha as colunas em uma só (o CSS cuida do resto)
  function fixFooter() {
    var f = document.querySelector(".vtex-store-footer-2-x-footerLayout");
    if (f) f.classList.add("m-footer");
  }

  // "Ver mais": 10 produtos e mais 10 a cada clique (celular e computador), respeitando os filtros
  function mobilePaginate() {
    var gallery = document.querySelector(".vtex-search-result-3-x-gallery");
    if (!gallery || gallery.__page) return;
    var items = [].slice.call(gallery.querySelectorAll(".vtex-search-result-3-x-galleryItem"));
    var STEP = 10, shown = STEP;
    var wrap = document.createElement("div"); wrap.className = "ver-mais-wrap";
    var btn = document.createElement("button"); btn.className = "ver-mais"; btn.type = "button"; btn.textContent = "Ver mais";
    var none = document.createElement("p"); none.className = "sem-produtos"; none.textContent = "Nenhum produto com esses filtros."; none.hidden = true;
    wrap.appendChild(btn);
    function render() {
      var ok = items.filter(function (it) { return !it.__off; });
      items.forEach(function (it) { it.style.display = "none"; });
      ok.slice(0, shown).forEach(function (it) { it.style.display = ""; });
      wrap.style.display = shown < ok.length ? "" : "none";
      none.hidden = ok.length > 0;
    }
    btn.addEventListener("click", function () { shown += STEP; render(); });
    gallery.__page = function () { shown = STEP; render(); }; // filtro mudou: volta aos 10 primeiros
    gallery.appendChild(none); gallery.appendChild(wrap);
    render();
  }

  // voltagem do produto: 220V já selecionada
  function addVoltage() {
    if (!isProductPage()) return;
    var list = document.querySelector(".vtex-store-components-3-x-skuSelectorOptionsList");
    if (!list) return;
    if (list.__volt) return; list.__volt = 1;
    var opts = list.children, k;
    function sel(el) { for (var m = 0; m < opts.length; m++) opts[m].classList.remove("v-sel"); el.classList.add("v-sel"); }
    for (k = 0; k < opts.length; k++) (function (o) {
      o.addEventListener("click", function () { sel(o); });
      if (/220\s*V/i.test(o.textContent)) o.classList.add("v-sel");
    })(opts[k]);
  }

  // sistema inteligente de imagem: se o link falhar, mostra o placeholder
  function smartImg(im) {
    if (im.__smart) return; im.__smart = 1;
    var ph = base + "placeholder-prod.svg";
    im.addEventListener("error", function () {
      if ((im.getAttribute("src") || "").indexOf("placeholder-prod") < 0) { im.removeAttribute("srcset"); im.src = ph; }
    });
    if (im.complete && im.naturalWidth === 0 && im.getAttribute("src") && im.getAttribute("src").indexOf("placeholder-prod") < 0) {
      im.removeAttribute("srcset"); im.src = ph;
    }
  }

  // selo "X% OFF": desconto real do Pix (preço à vista x total parcelado); sem desconto, sem selo
  function addDiscountFlag(cfg) {
    if (!isProductPage()) return;
    var code = document.querySelector('[class*="product-info"] .content .code, .content .code');
    var pid = (location.pathname.match(/(\d+)(?:\.html)?$/) || [])[1];
    var own = cfg.products && cfg.products[pid];
    if (code && pid) code.textContent = " " + ((own && own.code) || pid) + " ";
    var ship = document.querySelector('[class*="container--flag-free-shipping"]');
    if (!ship || document.querySelector('.flag-off,[class*="container--flag-"][class*="-off"]')) return; // o tema já traz o selo
    function money(sel) { var e = document.querySelector(sel); var m = e && e.textContent.match(/[\d.]+,\d{2}/); return m ? parseFloat(m[0].replace(/\./g, "").replace(",", ".")) : 0; }
    var pix = money('[class*="x-spotPriceValue"]'), total = money('[class*="x-installmentsTotalValue"]');
    var off = pix && total ? Math.round((1 - pix / total) * 100) : 0;
    if (off < 1) return;
    var b = document.createElement("div");
    b.className = "flag-off";
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.6 2 3.2-.4 1.2 3 3 1.2-.4 3.2L23.500 12l-1.900 2.600.4 3.200-3 1.200-1.200 3-3.200-.4L12 23.500l-2.600-1.900-3.200.4-1.200-3-3-1.200.4-3.200L.5 12l1.900-2.600L2 6.200 5 5l1.200-3 3.200.4z"/><path d="M8.500 15.500l7-7"/><circle cx="8.800" cy="8.800" r=".9"/><circle cx="15.200" cy="15.200" r=".9"/></svg><span>' + off + '% OFF</span>';
    ship.parentNode.parentNode.insertBefore(b, ship.parentNode.nextSibling);
  }

  // acordeão: Descrição e Informações Técnicas começam recolhidas e abrem ao clicar
  function wireDisclosures() {
    if (!isProductPage()) return;
    var trigs = document.querySelectorAll('[class*="disclosure-layout-1-x-trigger"]'), i;
    for (i = 0; i < trigs.length; i++) (function (tr) {
      if (tr.__disc) return;
      var id = tr.getAttribute("aria-controls");
      var c = id ? document.getElementById(id) : null;
      if (!c && tr.parentElement) c = tr.parentElement.querySelector('[class*="disclosure-layout-1-x-content"]');
      if (!c) return;
      tr.__disc = 1;
      c.style.display = "none";
      tr.setAttribute("aria-expanded", "false");
      tr.style.cursor = "pointer";
      tr.addEventListener("click", function (e) {
        e.preventDefault();
        var open = c.style.display !== "none";
        c.style.display = open ? "none" : "";
        tr.setAttribute("aria-expanded", open ? "false" : "true");
      });
    })(trigs[i]);
  }

  // galeria: miniaturas clicáveis + setas ‹ › navegando a imagem principal (ver uma por vez)
  function wireGallery() {
    if (!isProductPage()) return;
    var main = document.querySelector(".vtex-store-components-3-x-productImageTag--main");
    var thumbs = [].slice.call(document.querySelectorAll(".vtex-store-components-3-x-thumbImg"));
    if (!main || !thumbs.length || main.__gal) return;
    main.__gal = 1;
    var cur = 0;
    var strip = thumbs[0].closest(".swiper-container"), track = thumbs[0].closest(".swiper-wrapper");
    // move só a tira (as setas ficam paradas) e esconde a seta que não tem para onde ir
    function place() {
      if (!strip || !track) return;
      strip.scrollLeft = 0;
      var sl = thumbs[cur].closest(".swiper-slide") || thumbs[cur], max = Math.max(0, track.scrollWidth - strip.clientWidth);
      var x = Math.min(max, Math.max(0, sl.offsetLeft + sl.offsetWidth / 2 - strip.clientWidth / 2));
      track.style.transition = "transform .25s"; track.style.transform = "translate3d(" + -x + "px,0,0)";
      var pv = strip.querySelector('[class*="caret-prev"]'), nx = strip.querySelector('[class*="caret-next"]');
      if (pv) pv.classList.toggle("arrow-off", cur === 0);
      if (nx) nx.classList.toggle("arrow-off", cur === thumbs.length - 1);
    }
    function big(t) { var s = t.getAttribute("src") || t.getAttribute("data-src") || ""; return s.replace(/(ids\/\d+)-\d+-\w+/, "$1-800-auto"); }
    function show(i) {
      if (i < 0 || i >= thumbs.length) return; cur = i;
      main.removeAttribute("srcset"); main.removeAttribute("sizes"); main.src = big(thumbs[i]);
      var a = document.querySelector(".thumb-active"); if (a) a.classList.remove("thumb-active");
      var clk = thumbs[i].closest("a,button,li,div") || thumbs[i]; clk.classList.add("thumb-active");
      place();
    }
    thumbs.forEach(function (t, idx) {
      var clk = t.closest("a,button,li,div") || t; clk.style.cursor = "pointer";
      clk.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); show(idx); });
    });
    function bind(sel, delta) {
      var cs = document.querySelectorAll(sel);
      for (var i = 0; i < cs.length; i++) (function (c) {
        c.style.cursor = "pointer"; c.style.pointerEvents = "auto";
        c.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); show(cur + delta); });
      })(cs[i]);
    }
    bind('[class*="caret-prev"]', -1);
    bind('[class*="caret-next"]', 1);
    place(); window.addEventListener("resize", place);
  }

  // marca as colunas da listagem: filtros vs conteúdo (o CSS esconde filtros no mobile)
  function tagColumns() {
    var row = document.querySelector('.vtex-flex-layout-0-x-flexRowContent--search-result');
    if (!row) return;
    var kids = row.children, i;
    for (i = 0; i < kids.length; i++) {
      if (kids[i].querySelector('.vtex-search-result-3-x-gallery')) kids[i].classList.add("f-contentcol");
      else kids[i].classList.add("f-filtercol");
    }
  }
  function setField(k, v) { var el = document.querySelector('[data-cfg="' + k + '"]'); if (el && v != null) el.textContent = v; }

  // ---------- frete + CEP (ViaCEP) ----------
  var UF_REGIAO = { AC:"N",AP:"N",AM:"N",PA:"N",RO:"N",RR:"N",TO:"N",AL:"NE",BA:"NE",CE:"NE",MA:"NE",PB:"NE",PE:"NE",PI:"NE",RN:"NE",SE:"NE",
    GO:"CO",MT:"CO",MS:"CO",DF:"CO", SP:"SE",RJ:"SE",MG:"SE",ES:"SE", PR:"S",SC:"S",RS:"S" };
  function fretePorUF(uf) {
    var r = UF_REGIAO[uf] || "SE";
    if (r === "SE" || r === "S") return { padraoEta: "3 a 6 dias úteis", expVal: "R$ 39,90", expEta: "1 a 3 dias úteis" };
    if (r === "CO") return { padraoEta: "5 a 8 dias úteis", expVal: "R$ 59,90", expEta: "3 a 5 dias úteis" };
    return { padraoEta: "7 a 12 dias úteis", expVal: "R$ 89,90", expEta: "4 a 7 dias úteis" };
  }
  function isProductPage() {
    return /\/p\//.test(location.pathname) || !!document.querySelector('.vtex-store-components-3-x-productImageTag--main');
  }
  function mountFrete() {
    if (!isProductPage() || document.querySelector(".frete-wrap")) return;
    // ancora no bloco nativo "Calcular Frete:"
    var anchor = document.querySelector('[class*="product-shipping-simulator-description"]');
    if (anchor) anchor = anchor.closest('[class*="flexColChild--product-shipping-simulator"]') || anchor.parentElement;
    if (!anchor) { var t = document.querySelector('[class*="product-shipping-simulator-title"]'); if (t) anchor = t.closest('[class*="flexCol"]') || t.parentElement; }
    if (!anchor) { var btns = document.querySelectorAll("button"); for (var i = 0; i < btns.length; i++) if (/adicionar (ao|no) carrinho/i.test(btns[i].textContent)) { anchor = btns[i].closest("div"); break; } }
    if (!anchor) return;

    var box = document.createElement("div");
    box.innerHTML =
      '<div class="frete-wrap">' +
        '<input class="frete-cep" inputmode="numeric" maxlength="9" placeholder="Digite seu CEP" autocomplete="postal-code"/>' +
        '<button class="frete-go" type="button" aria-label="Calcular frete">' + SVG.search + '</button>' +
      '</div>' +
      '<div class="frete-out">' +
        '<div class="frete-addr" hidden></div>' +
        '<div class="frete-msg" hidden></div>' +
        '<ul class="frete-opts" hidden></ul>' +
      '</div>';
    anchor.appendChild(box);

    var cep = box.querySelector(".frete-cep"), btn = box.querySelector(".frete-go");
    var addr = box.querySelector(".frete-addr"), msg = box.querySelector(".frete-msg"), opts = box.querySelector(".frete-opts");
    cep.addEventListener("input", function () {
      var v = this.value.replace(/\D/g, "").slice(0, 8);
      this.value = v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v;
      if (v.length === 8) calc(); // leitura inteligente ao completar
    });
    btn.addEventListener("click", calc);

    function show(el, html) { el.innerHTML = html; el.hidden = false; }
    function hide() { addr.hidden = true; opts.hidden = true; }
    function calc() {
      var raw = cep.value.replace(/\D/g, "");
      if (raw.length !== 8) { msg.className = "frete-msg err"; show(msg, "Digite um CEP válido (8 dígitos)."); hide(); return; }
      btn.disabled = true; msg.className = "frete-msg"; show(msg, "Consultando endereço…");
      fetch("https://viacep.com.br/ws/" + raw + "/json/")
        .then(function (r) { return r.json(); })
        .then(function (d) {
          btn.disabled = false;
          if (!d.erro) try { localStorage.setItem("cep", raw); } catch (e) {}
          if (d.erro) { msg.className = "frete-msg err"; show(msg, "CEP não encontrado."); hide(); return; }
          msg.hidden = true;
          show(addr, "<b>Entregar em:</b> " + [d.logradouro, d.bairro].filter(Boolean).join(", ") +
            (d.logradouro ? "<br>" : "") + (d.localidade || "") + (d.uf ? " - " + d.uf : "") + " • " + (d.cep || cep.value));
          show(opts,
            '<li><label class="op-l"><input type="radio" name="frete-op" checked> Frete Grátis</label>' +
            '<span class="op-m">Em até 2 dias úteis</span><span class="val">Grátis</span></li>');
        })
        .catch(function () { btn.disabled = false; msg.className = "frete-msg err"; show(msg, "Não foi possível consultar agora. Tente novamente."); hide(); });
    }
  }

  // ---------- boot ----------
  // ordem da configuração: padrão < config.json (arquivo) < banco (publicado) < navegador (rascunho local)
  function run(fileCfg, dbCfg) {
    var cfg = merge(merge(merge(DEFAULTS, fileCfg), dbCfg), localCfg());
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(cfg); ready(); });
    else { apply(cfg); ready(); }
  }
  function ready() { if (PREVIEW) window.parent.postMessage({ type: "logo-preview-ready" }, location.origin); }
  // configuração publicada no banco (vale para todos os visitantes, sem precisar republicar o site)
  var API = window.LOJA_API || { url: "https://rtrigmekfyfvtwemtsyg.supabase.co", key: "sb_publishable_1gmZCw_sTThUZHD4PcAM9Q_GkhcCfpo" };
  function getDbCfg() {
    if (PREVIEW) return Promise.resolve(null); // na prévia do painel, usa o rascunho local
    return fetch(API.url + "/rest/v1/ar_config?select=cfg&id=eq.1", { headers: { apikey: API.key }, cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (a) { return a && a[0] && a[0].cfg ? a[0].cfg : null; })
      .catch(function () { return null; });
  }
  Promise.all([
    fetch(base + "config.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    getDbCfg()
  ]).then(function (res) { run(res[0], res[1]); }).catch(function () { run(null, null); });
})();

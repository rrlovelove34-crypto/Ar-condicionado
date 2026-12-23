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
    favicon: "", metaDescription: "",
    products: {}
  };

  var base = "assets/";
  try { var sc = document.currentScript && document.currentScript.src; if (sc) base = sc.replace(/[^/]*$/, ""); } catch (e) {}
  var root = base.replace(/assets\/$/, ""); // raiz relativa ('' ou '../')

  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; if (b) for (k in b) if (b[k] != null) o[k] = b[k];
    o.products = {}; if (a.products) for (k in a.products) o.products[k] = a.products[k];
    if (b && b.products) for (k in b.products) o.products[k] = b.products[k]; return o; }
  function localCfg() { try { return JSON.parse(localStorage.getItem("siteConfig") || "null"); } catch (e) { return null; } }

  var SVG = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="7.5" r="4"/><path d="M4 20.2C4 15.8 7.6 13 12 13s8 2.8 8 7.2a.9.9 0 0 1-.9.8H4.9a.9.9 0 0 1-.9-.8z"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h2.3l1.9 11.1a1.5 1.5 0 0 0 1.5 1.25h8.9a1.5 1.5 0 0 0 1.48-1.2L20.6 7H6.2"/><circle cx="9" cy="20" r="1.35"/><circle cx="17" cy="20" r="1.35"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
  };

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
          '<a class="m-ic-btn m-cart" href="#" aria-label="Carrinho">' + SVG.cart + '<span class="m-badge">0</span></a>' +
        '</div>' +
      '</div>' +
      '<form class="m-search" onsubmit="return false">' +
        '<input type="search" placeholder="Você procura por qual produto?"/>' +
        '<button type="submit" aria-label="Buscar">' + SVG.search + '</button>' +
      '</form>';
    document.body.insertBefore(h, document.body.firstChild);
  }

  // ---------- aplicar configuração ----------
  function apply(cfg) {
    try { document.title = cfg.brand + (cfg.titleSuffix ? " - " + cfg.titleSuffix : ""); } catch (e) {}
    applyMeta(cfg);
    buildHeader(cfg);
    var i, els;
    els = document.querySelectorAll('[data-cfg="logo"]');
    for (i = 0; i < els.length; i++) { els[i].setAttribute("alt", cfg.brand || ""); els[i].removeAttribute("data-src"); els[i].src = cfg.logo ? cfg.logo : base + "placeholder-logo.svg"; }
    els = document.querySelectorAll('[data-cfg="brand"]'); for (i = 0; i < els.length; i++) els[i].textContent = cfg.brand || "";
    setField("footerSocial", cfg.footerSocial); setField("footerInfo2", cfg.footerInfo2); setField("footerInfo3", cfg.footerInfo3);
    var mail = document.querySelector('[data-cfg="footerEmail"]');
    if (mail) { mail.textContent = cfg.footerEmail || ""; if (cfg.footerEmail) mail.setAttribute("href", "mailto:" + cfg.footerEmail); }
    els = document.querySelectorAll('[data-cfg="prodimg"]');
    for (i = 0; i < els.length; i++) {
      var im = els[i], id = im.getAttribute("data-prod"), p = cfg.products && cfg.products[id];
      smartImg(im); // fallback inteligente: link quebrado -> placeholder
      if (p && p.img) { im.removeAttribute("srcset"); im.removeAttribute("data-src"); im.removeAttribute("sizes"); im.src = p.img; }
    }
    tagColumns();
    wireGallery();
    addVoltage();
    wireDisclosures();
    mountFrete();
    fixFooter();
    footerExtras(cfg);
    hideFooterSections();
    addVoltageFilter();
    wireFilters();
    mobilePaginate();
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
    var rcs = ref ? getComputedStyle(ref) : null;
    function matchStyle(el) { if (!rcs) return; el.style.fontSize = rcs.fontSize; el.style.fontWeight = rcs.fontWeight; el.style.color = rcs.color; el.style.lineHeight = rcs.lineHeight; }
    var els = f.querySelectorAll("p,span,div,a"), i;
    for (i = 0; i < els.length; i++) {
      var el = els[i]; if (el.children.length > 1) continue;
      var t = (el.textContent || "").trim(); if (!t || t.length > 90) continue;
      if (/Anhanguera/i.test(t)) { el.textContent = cfg.footerAddress || t; matchStyle(el); }
      else if (/^Cep\s/i.test(t) && /Goi/i.test(t)) { el.textContent = cfg.footerCep || t; matchStyle(el); }
    }
    // limpa "Fujioka" em qualquer nó de texto do rodapé
    try {
      var w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT, null), tn;
      while ((tn = w.nextNode())) {
        if (!/fujioka/i.test(tn.nodeValue)) continue;
        var pt = tn.parentElement ? tn.parentElement.textContent : "";
        if (/REDES SOCIAIS/i.test(pt)) tn.nodeValue = tn.nodeValue.replace(/\s*fujioka/ig, "");
        else tn.nodeValue = tn.nodeValue.replace(/fujioka/ig, cfg.brand || "");
      }
    } catch (e) {}
  }

  // injeta 110V e 220V no grupo Voltagem (ambos mostram os mesmos produtos)
  function addVoltageFilter() {
    var titles = document.querySelectorAll('[class*="filterTitle"]'), i;
    for (i = 0; i < titles.length; i++) {
      if (!/Voltagem/i.test(titles[i].textContent)) continue;
      var box = titles[i].closest(".vtex-search-result-3-x-filter") || titles[i].parentElement;
      if (!box || box.querySelector(".volt-inject")) continue;
      var d = document.createElement("div");
      d.className = "volt-inject";
      d.innerHTML = '<label class="volt-op"><input type="checkbox"> <span>110V</span></label>' +
        '<label class="volt-op"><input type="checkbox"> <span>220V</span></label>';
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
        it.style.display = ok ? "" : "none";
      });
      var cnt = document.querySelector('[class*="totalProducts"]');
      if (cnt) { var vis = 0; for (var j = 0; j < items.length; j++) if (items[j].style.display !== "none") vis++;
        cnt.innerHTML = cnt.innerHTML.replace(/\d+/, vis); }
    }
    cbs.forEach(function (cb) { cb.addEventListener("change", apply); });
  }

  // rodapé mobile: empilha as colunas em uma só (o CSS cuida do resto)
  function fixFooter() {
    var f = document.querySelector(".vtex-store-footer-2-x-footerLayout");
    if (f) f.classList.add("m-footer");
  }

  // "Ver mais" no mobile: começa com 10 produtos e revela +5 a cada clique
  function mobilePaginate() {
    if (window.innerWidth > 768) return;
    var gallery = document.querySelector(".vtex-search-result-3-x-gallery");
    if (!gallery || gallery.__pag) return;
    var items = gallery.querySelectorAll(".vtex-search-result-3-x-galleryItem");
    if (items.length <= 10) return;
    gallery.__pag = 1;
    var shown = 10, step = 5;
    var wrap = document.createElement("div");
    wrap.className = "ver-mais-wrap";
    var btn = document.createElement("button");
    btn.className = "ver-mais"; btn.type = "button"; btn.textContent = "Ver mais";
    wrap.appendChild(btn);
    function render() {
      for (var i = 0; i < items.length; i++) items[i].style.display = i < shown ? "" : "none";
      wrap.style.display = shown < items.length ? "" : "none";
    }
    btn.addEventListener("click", function () { shown = Math.min(items.length, shown + step); render(); });
    gallery.appendChild(wrap); // dentro da grade, como linha inteira abaixo dos produtos
    render();
  }

  // adiciona a opção 110V ao lado da 220V (seleção visual ao clicar)
  function addVoltage() {
    if (!isProductPage()) return;
    var list = document.querySelector(".vtex-store-components-3-x-skuSelectorOptionsList");
    if (!list) return;
    if (!/110\s*V/i.test(list.textContent)) {
      var opt220 = null, kids = list.children, i;
      for (i = 0; i < kids.length; i++) if (/220\s*V/i.test(kids[i].textContent)) opt220 = kids[i];
      if (!opt220) return;
      var opt110 = opt220.cloneNode(true);
      (function walk(n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/220/g, "110"); else for (var j = 0; j < n.childNodes.length; j++) walk(n.childNodes[j]); })(opt110);
      list.insertBefore(opt110, opt220);
    }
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
    function big(t) { var s = t.getAttribute("src") || t.getAttribute("data-src") || ""; return s.replace(/(ids\/\d+)-\d+-\w+/, "$1-800-auto"); }
    function show(i) {
      if (i < 0) i = thumbs.length - 1; if (i >= thumbs.length) i = 0; cur = i;
      main.removeAttribute("srcset"); main.removeAttribute("sizes"); main.src = big(thumbs[i]);
      var a = document.querySelector(".thumb-active"); if (a) a.classList.remove("thumb-active");
      var clk = thumbs[i].closest("a,button,li,div") || thumbs[i]; clk.classList.add("thumb-active");
      try { clk.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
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
  function run(fileCfg) {
    var cfg = merge(merge(DEFAULTS, fileCfg), localCfg());
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(cfg); });
    else apply(cfg);
  }
  fetch(base + "config.json", { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) { run(j); })
    .catch(function () { run(null); });
})();

/* Runtime do site: configuração (marca/rodapé/imagens), cabeçalho mobile e frete+CEP.
   config.json é o padrão público; localStorage "siteConfig" sobrepõe só no navegador (preview). */
(function () {
  "use strict";

  var DEFAULTS = {
    brand: "SUA MARCA", titleSuffix: "", logo: "",
    footerEmail: "contato@suamarca.com.br", footerSocial: "REDES SOCIAIS",
    footerInfo2: "Acompanhe nossas promoções e novidades",
    footerInfo3: "Razão Social — CNPJ 00.000.000/0001-00",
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
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.4 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L23 7H6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
  };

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
    buildHeader(cfg);
    var i, els;
    els = document.querySelectorAll('[data-cfg="logo"]');
    for (i = 0; i < els.length; i++) { els[i].setAttribute("alt", cfg.brand || ""); els[i].removeAttribute("data-src"); els[i].src = cfg.logo ? cfg.logo : base + "placeholder-logo.svg"; }
    els = document.querySelectorAll('[data-cfg="brand"]'); for (i = 0; i < els.length; i++) els[i].textContent = cfg.brand || "";
    setField("footerSocial", cfg.footerSocial); setField("footerInfo2", cfg.footerInfo2); setField("footerInfo3", cfg.footerInfo3);
    var mail = document.querySelector('[data-cfg="footerEmail"]');
    if (mail) { mail.textContent = cfg.footerEmail || ""; if (cfg.footerEmail) mail.setAttribute("href", "mailto:" + cfg.footerEmail); }
    els = document.querySelectorAll('[data-cfg="prodimg"]');
    for (i = 0; i < els.length; i++) { var id = els[i].getAttribute("data-prod"), p = cfg.products && cfg.products[id];
      if (p && p.img) { els[i].removeAttribute("srcset"); els[i].removeAttribute("data-src"); els[i].removeAttribute("sizes"); els[i].src = p.img; } }
    mountFrete();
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
    if (!isProductPage() || document.querySelector('.frete-box')) return;
    var box = document.createElement("div");
    box.className = "frete-box";
    box.innerHTML =
      '<h3>Calcular frete e prazo</h3>' +
      '<p class="frete-sub">Digite seu CEP — o endereço é preenchido automaticamente. Valores estimados.</p>' +
      '<div class="frete-row">' +
        '<input id="frete-cep" inputmode="numeric" maxlength="9" placeholder="00000-000" autocomplete="postal-code"/>' +
        '<button id="frete-btn" type="button">Calcular</button>' +
      '</div>' +
      '<a class="frete-cep-link" href="https://buscacepinter.correios.com.br/app/endereco/index.php" target="_blank" rel="noopener">Não sei meu CEP</a>' +
      '<div class="frete-addr" id="frete-addr" hidden></div>' +
      '<div class="frete-msg" id="frete-msg" hidden></div>' +
      '<ul class="frete-opts" id="frete-opts" hidden></ul>';
    var anchor = null, btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) if (/adicionar ao carrinho/i.test(btns[i].textContent)) { anchor = btns[i].closest("div"); break; }
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor.nextSibling);
    else (document.querySelector(".vtex-store-components-3-x-container") || document.body).appendChild(box);

    var cep = box.querySelector("#frete-cep"), btn = box.querySelector("#frete-btn");
    var addr = box.querySelector("#frete-addr"), msg = box.querySelector("#frete-msg"), opts = box.querySelector("#frete-opts");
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
          var f = fretePorUF(d.uf);
          show(opts,
            '<li><div><div class="nm">Frete Grátis (padrão)</div><div class="eta">' + f.padraoEta + '</div></div><div class="val">Grátis</div></li>' +
            '<li><div><div class="nm">Expresso</div><div class="eta">' + f.expEta + '</div></div><div class="val pago">' + f.expVal + '</div></li>');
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

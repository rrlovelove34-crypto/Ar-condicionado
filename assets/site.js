/* Runtime de configuração do site.
   Carrega assets/config.json e aplica marca, rodapé e imagens de produto.
   Por padrão as fotos de produto usam o link original (CDN) — leve.
   No painel admin você pode trocar a imagem de cada produto (upload ou link).
   Salvar no painel aplica só neste navegador (localStorage); para valer para
   todos, exporte o config.json e suba em assets/config.json via FTP. */
(function () {
  "use strict";

  var DEFAULTS = {
    brand: "SUA MARCA",
    titleSuffix: "",
    logo: "",
    footerEmail: "contato@suamarca.com.br",
    footerSocial: "REDES SOCIAIS",
    footerInfo2: "Acompanhe nossas promoções e novidades",
    footerInfo3: "Razão Social — CNPJ 00.000.000/0001-00",
    products: {}
  };

  var base = "assets/";
  try { var s = document.currentScript && document.currentScript.src; if (s) base = s.replace(/[^/]*$/, ""); } catch (e) {}

  function merge(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    if (b) for (k in b) if (b[k] !== undefined && b[k] !== null) o[k] = b[k];
    o.products = {};
    if (a.products) for (k in a.products) o.products[k] = a.products[k];
    if (b && b.products) for (k in b.products) o.products[k] = b.products[k];
    return o;
  }
  function localCfg() { try { return JSON.parse(localStorage.getItem("siteConfig") || "null"); } catch (e) { return null; } }

  function apply(cfg) {
    try { document.title = cfg.brand + (cfg.titleSuffix ? " - " + cfg.titleSuffix : ""); } catch (e) {}

    var logos = document.querySelectorAll('[data-cfg="logo"]'), i;
    for (i = 0; i < logos.length; i++) {
      logos[i].setAttribute("alt", cfg.brand || "");
      logos[i].removeAttribute("data-src");
      logos[i].src = cfg.logo ? cfg.logo : base + "placeholder-logo.svg";
    }

    var brands = document.querySelectorAll('[data-cfg="brand"]');
    for (i = 0; i < brands.length; i++) brands[i].textContent = cfg.brand || "";

    setField("footerSocial", cfg.footerSocial);
    setField("footerInfo2", cfg.footerInfo2);
    setField("footerInfo3", cfg.footerInfo3);
    var mail = document.querySelector('[data-cfg="footerEmail"]');
    if (mail) { mail.textContent = cfg.footerEmail || ""; if (cfg.footerEmail) mail.setAttribute("href", "mailto:" + cfg.footerEmail); }

    // imagens de produto: só troca quando há override no config; senão mantém o CDN (leve)
    var imgs = document.querySelectorAll('[data-cfg="prodimg"]');
    for (i = 0; i < imgs.length; i++) {
      var im = imgs[i], id = im.getAttribute("data-prod");
      var prod = cfg.products && cfg.products[id];
      if (prod && prod.img) {
        im.removeAttribute("srcset");
        im.removeAttribute("data-src");
        im.removeAttribute("sizes");
        im.src = prod.img;
      }
    }
  }
  function setField(key, val) { var el = document.querySelector('[data-cfg="' + key + '"]'); if (el && val != null) el.textContent = val; }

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

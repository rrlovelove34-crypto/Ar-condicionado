/* Etapa "Carrinho" do checkout. O site.js chama renderCheckout com a configuração e o carrinho. */
window.renderCheckout = function (S) {
  "use strict";
  var box = document.getElementById("ck"), cfg = S.cfg, Cart = S.cart, P = {}, ship = null, coupon = "";
  var I = {
    less: '<svg viewBox="0 0 10 10" stroke="currentColor" stroke-width="1.6"><path d="M0 5h10"/></svg>',
    more: '<svg viewBox="0 0 10 10" stroke="currentColor" stroke-width="1.6"><path d="M0 5h10M5 0v10"/></svg>',
    del: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M0 5h20M6 5V1h8v4M3 5v14h14V5M8 9v5.500M12 9v5.500"/></svg>',
    down: '<svg viewBox="0 0 9 6" fill="none" stroke="#3a8bff" stroke-width="1.500"><path d="M.7.8l3.800 3.900L8.300.8"/></svg>'
  };
  function $(s) { return box.querySelector(s); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function plain(h) { return new DOMParser().parseFromString(h || "", "text/html").body.textContent; }
  function brl(v) { return "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function own(id) { return (cfg.products && cfg.products[id]) || {}; }
  function saved(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ""; if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} return ""; }

  document.title = "Carrinho - " + (cfg.brand || "");
  [["ck-co", cfg.footerInfo3], ["ck-ad", cfg.footerAddress], ["ck-cep", cfg.footerCep]].forEach(function (x) { document.getElementById(x[0]).textContent = x[1] || ""; });
  document.querySelector(".ck-logo img").alt = cfg.brand || "";
  document.getElementById("ck-pay").innerHTML = S.pay.map(function (u) { return '<img src="' + u + '" alt="">'; }).join("");

  function item(x, i) {
    var p = P[x.id], nm = plain(p.name);
    return '<div class="ck-item"><a class="ck-ph" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(own(x.id).img || p.thumb) + '" alt=""></a><div class="ck-inf">' +
      '<a class="ck-name" href="' + esc(p.url) + '" title="' + esc(nm) + '">' + esc(nm) + '</a>' +
      '<p class="ck-by">Produto fornecido e entregue por ' + esc(cfg.brand) + '</p>' +
      '<div class="ck-qty"><button type="button" data-q="-1" data-i="' + i + '" aria-label="Diminuir quantidade"' + (x.q < 2 ? " disabled" : "") + '>' + I.less + '</button><output>' + x.q + '</output>' +
      '<button type="button" data-q="1" data-i="' + i + '" aria-label="Aumentar quantidade"' + (x.q > 98 ? " disabled" : "") + '>' + I.more + '</button>' + (x.v ? '<span class="ck-volt">' + esc(x.v) + '</span>' : '') + '</div></div>' +
      '<button type="button" class="ck-del" data-del="' + i + '" aria-label="Remover ' + esc(nm) + '">' + I.del + '</button>' +
      '<p class="ck-price">' + (p.list ? '<s>' + brl(p.list * x.q) + '</s>' : '') + brl(p.price * x.q) + '</p></div>';
  }
  function shipHtml(n) {
    if (!ship) return '<form class="ck-cepf" id="cepf"><input id="cep" inputmode="numeric" maxlength="9" placeholder="Digite seu CEP" aria-label="CEP" autocomplete="postal-code"><button>Calcular</button></form><p class="ck-msg" id="cepm" role="status" hidden></p>';
    return '<p class="ck-to"><b>Receber</b> ' + n + (n > 1 ? " itens" : " item") + ' em <button type="button" id="cepx" title="Trocar CEP">' + esc(ship.cep) + '</button></p>' +
      '<button type="button" class="ck-opt-f" id="opt" aria-expanded="false"><span><strong>Frete Grátis</strong>Em até 2 dias úteis</span><span>Grátis ' + I.down + '</span></button>' +
      '<p class="ck-addr" id="addr" hidden>' + esc([ship.rua, ship.bairro, ship.cidade].filter(Boolean).join(", ")) + '</p>';
  }
  function draw() {
    var c = Cart.get().filter(function (x) { return P[x.id]; });
    if (!c.length) {
      box.innerHTML = '<div class="ck-card ck-empty"><h1>Seu carrinho está vazio</h1><p>Escolha um produto e clique em Comprar.</p><a class="ck-btn" href="index.html">Ver produtos</a></div>';
      return;
    }
    var n = 0, t = 0; c.forEach(function (x) { n += x.q; t += P[x.id].price * x.q; });
    box.innerHTML = '<div class="ck-grid"><div><section class="ck-card ck-items"><h1>Meu carrinho</h1><div class="ck-th" aria-hidden="true"><span>Produto</span><span>Valor</span><span>Quantidade</span></div>' + c.map(item).join("") + '</section>' +
      '<section class="ck-card ck-ship"><h2>Calcular frete</h2><p class="ck-sub"><span class="ck-dt">*</span>Prazo de frete simulado a partir da expedição do pedido</p>' + shipHtml(n) + '</section></div>' +
      '<section class="ck-card"><h2>Resumo do pedido</h2><label class="ck-lab" for="cup">Cupom de desconto:</label>' +
      '<form class="ck-cup" id="cupf"><input id="cup" placeholder="Código" autocomplete="off" value="' + esc(coupon) + '"><button aria-label="Aplicar cupom">' + I.more + '</button></form><p class="ck-msg err" id="cupm" role="status" hidden></p>' +
      '<div class="ck-sum"><p class="ck-row"><span>Subtotal</span><b>' + brl(t) + '</b></p><p class="ck-row"><span>Frete</span><b>' + (ship ? "Grátis" : "Informe o CEP") + '</b></p>' +
      '<p class="ck-row tot"><span>Total</span><b>' + brl(t) + '</b></p></div>' +
      '<button type="button" class="ck-btn" id="fin">' + S.svg.cart + 'Finalizar compra</button><p class="ck-msg" id="finm" role="status" hidden></p><a class="ck-btn alt" href="index.html">Continuar comprando</a></section></div>';
    [].forEach.call(box.querySelectorAll(".ck-ph img"), function (im) { im.onerror = function () { im.onerror = null; im.src = S.base + "placeholder-prod.svg"; }; });
  }
  function say(id, t, err) { var m = $(id); if (!m) return; m.textContent = t; m.hidden = !t; m.classList.toggle("err", !!err); }
  function lookup(raw) {
    if (raw.length !== 8) return say("#cepm", "Digite um CEP válido (8 dígitos).", true);
    say("#cepm", "Consultando endereço…");
    fetch("https://viacep.com.br/ws/" + raw + "/json/").then(function (r) { return r.json(); }).then(function (d) {
      if (d.erro) { saved("cep", ""); return say("#cepm", "CEP não encontrado.", true); }
      saved("cep", raw);
      ship = { cep: raw.slice(0, 5) + "-" + raw.slice(5), rua: d.logradouro, bairro: d.bairro, cidade: [d.localidade, d.uf].filter(Boolean).join(" - ") };
      draw();
    }).catch(function () { say("#cepm", "Não foi possível consultar agora. Tente novamente.", true); });
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var c = Cart.get().filter(function (x) { return P[x.id]; });
    if (b.dataset.q) { var i = +b.dataset.i, d = b.dataset.q; c[i].q = Math.max(1, Math.min(99, c[i].q + +d)); Cart.set(c); draw(); var f = $('[data-i="' + i + '"][data-q="' + d + '"]'); if (f && !f.disabled) f.focus({ preventScroll: true }); }
    else if (b.dataset.del) { c.splice(+b.dataset.del, 1); Cart.set(c); draw(); }
    else if (b.id === "opt") { var a = $("#addr"); a.hidden = !a.hidden; b.setAttribute("aria-expanded", String(!a.hidden)); }
    else if (b.id === "cepx") { ship = null; draw(); $("#cep").focus(); }
    else if (b.id === "fin") {
      if (!ship) { say("#cepm", "Informe o CEP para continuar.", true); $("#cep").focus(); }
      else say("#finm", "A finalização do pedido pelo site ainda não está disponível.");
    }
  });
  box.addEventListener("input", function (e) {
    if (e.target.id === "cup") { coupon = e.target.value; say("#cupm", ""); }
    if (e.target.id === "cep") { var v = e.target.value.replace(/\D/g, "").slice(0, 8); e.target.value = v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v; if (v.length === 8) lookup(v); }
  });
  box.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.target.id === "cepf") lookup($("#cep").value.replace(/\D/g, ""));
    if (e.target.id === "cupf") say("#cupm", coupon.trim() ? "Cupom inválido." : "Digite o código do cupom.", true);
  });
  window.addEventListener("storage", function (e) { if (e.key === "cart") draw(); });

  fetch(S.base + "products.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (l) {
    l.forEach(function (p) { P[p.id] = p; });
    draw();
    var z = saved("cep"); if (z && $("#cep")) lookup(z);
  }).catch(function () { box.innerHTML = '<p class="ck-load">Não foi possível carregar o carrinho. Atualize a página.</p>'; });
};

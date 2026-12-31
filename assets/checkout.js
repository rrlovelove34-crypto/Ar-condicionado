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
  // ---------- etapas Dados e Entrega ----------
  // dados pessoais ficam só na aba do cliente (sessionStorage) e somem quando ela é fechada
  var D = {}; try { D = JSON.parse(sessionStorage.getItem("ckDados") || "{}") || {}; } catch (e) {}
  function keep() { try { sessionStorage.setItem("ckDados", JSON.stringify(D)); } catch (e) {} }
  function digits(v) { return String(v || "").replace(/\D/g, ""); }
  function cpfOk(v) {
    v = digits(v); if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false;
    for (var n = 9; n < 11; n++) { for (var s = 0, i = 0; i < n; i++) s += +v[i] * (n + 1 - i); if ((s * 10 % 11) % 10 !== +v[n]) return false; }
    return true;
  }
  var RULE = {
    email: [function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }, "Digite um e-mail válido."],
    nome: [function (v) { return v.length > 1; }, "Digite seu nome."],
    sobrenome: [function (v) { return v.length > 1; }, "Digite seu último nome."],
    cpf: [cpfOk, "CPF inválido."],
    fone: [function (v) { return /^[1-9]{2}\d{8,9}$/.test(digits(v)); }, "Digite o telefone com DDD."],
    cep: [function (v) { return digits(v).length === 8; }, "CEP inválido."],
    rua: [function (v) { return v.length > 1; }, "Digite a rua."],
    num: [function (v) { return v.length > 0; }, ""],
    bairro: [function (v) { return v.length > 1; }, "Digite o bairro."],
    cidade: [function (v) { return v.length > 2; }, "Digite a cidade e o estado."]
  };
  var MASK = {
    cpf: function (v) { return digits(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2"); },
    fone: function (v) { v = digits(v).slice(0, 11); if (v.length < 3) return v; var c = v.length > 10 ? 7 : 6; return "(" + v.slice(0, 2) + ") " + v.slice(2, c) + (v.length > c ? "-" + v.slice(c) : ""); },
    cep: function (v) { v = digits(v).slice(0, 8); return v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v; }
  };
  var OKI = '<svg class="ok" viewBox="0 0 18 18" fill="none" stroke="#198754" stroke-width="1.6"><circle cx="9" cy="9" r="7.600"/><path d="M5.800 9.200l2.300 2.200 4.200-4.300"/></svg>',
    NOI = '<svg class="no" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="#e52a2b"/><path d="M5.200 5.200l5.600 5.600M10.800 5.200l-5.600 5.600" stroke="#fff" stroke-width="1.3"/></svg>';
  var DADOS = ["email", "nome", "sobrenome", "cpf", "fone"], ENDER = ["cep", "rua", "num", "bairro", "cidade"];
  function err(k) { var v = String(D[k] || "").trim(); return !v ? "Campo obrigatório." : k === "cep" && cepBad && cepBad === digits(v) ? "CEP não encontrado." : RULE[k][0](v) ? "" : RULE[k][1]; }
  function allOk(l) { return l.every(function (k) { return !err(k); }); }
  function step() {
    var h = location.hash.slice(1);
    if (h !== "dados" && h !== "entrega") return "cart";
    return h === "entrega" && !allOk(DADOS) ? "dados" : h;
  }
  function field(k, label, attrs) {
    return '<div class="ck-f ck-f-' + k + '"><label for="f-' + k + '">' + label + '</label><div class="ck-inp"><input id="f-' + k + '" data-k="' + k + '" value="' + esc(D[k]) + '" aria-describedby="e-' + k + '" ' + (attrs || "") + '>' + OKI + NOI + '</div><p class="ck-er" role="status" id="e-' + k + '" hidden></p></div>';
  }
  function mark(k, quiet) { // quiet: só mostra o que já está certo
    var i = document.getElementById("f-" + k); if (!i || !RULE[k]) return;
    var e = err(k), f = i.closest(".ck-f"), m = f.querySelector(".ck-er"), bad = !!e && !quiet;
    f.classList.toggle("is-ok", !e); f.classList.toggle("is-no", bad); i.setAttribute("aria-invalid", String(bad));
    m.textContent = bad ? e : ""; m.hidden = !bad;
  }
  // leitura do CEP na entrega: apaga o endereço anterior, busca o novo e preenche os campos
  var cepBad = "", cepN = 0;
  function put(o) { Object.keys(o).forEach(function (k) { D[k] = o[k]; var i = document.getElementById("f-" + k); if (i) { i.value = o[k]; mark(k, true); } }); keep(); }
  function cepSay(t) { var m = document.getElementById("e-cep"); if (!m) return; m.textContent = t; m.hidden = !t; m.closest(".ck-f").classList.toggle("is-busy", !!t); }
  function fillAddr() {
    if (!ship || step() !== "entrega" || D.cep === ship.cep && D.cidade) return;
    put({ cep: ship.cep, rua: ship.rua || "", bairro: ship.bairro || "", cidade: ship.cidade, num: "", comp: "" });
  }
  function readCep() {
    var raw = digits(D.cep), my = ++cepN; cepBad = "";
    put({ rua: "", bairro: "", cidade: "", num: "", comp: "" });
    if (raw.length !== 8) return cepSay("");
    mark("cep", true); cepSay("Buscando endereço…");
    fetch("https://viacep.com.br/ws/" + raw + "/json/").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (my !== cepN) return; // o cliente já digitou outro CEP
      cepSay("");
      if (d.erro) { cepBad = raw; ship = null; saved("cep", ""); return mark("cep"); }
      saved("cep", raw);
      ship = { cep: D.cep, rua: d.logradouro, bairro: d.bairro, cidade: [d.localidade, d.uf].filter(Boolean).join(" - ") };
      put({ rua: ship.rua || "", bairro: ship.bairro || "", cidade: ship.cidade });
      var f = document.getElementById(ship.rua ? "f-num" : "f-rua"), a = document.activeElement;
      if (f && (!a || a === document.body || a.id === "f-cep")) f.focus();
    }).catch(function () { if (my === cepN) cepSay("Não consegui buscar agora. Preencha o endereço abaixo."); });
  }
  // ---------- registro do pedido e WhatsApp ----------
  function waLink(num, c, t) {
    var tel = digits(cfg.whatsapp); if (tel.length === 10 || tel.length === 11) tel = "55" + tel;
    var l = ["Olá! Meu nome é " + D.nome.trim() + " " + D.sobrenome.trim() + ".", "Realizei o pedido" + (num ? " nº " + num : "") + " no site e gostaria de realizar o pagamento.", ""];
    c.forEach(function (x) { l.push("Modelo: " + plain(P[x.id].name) + (x.v && plain(P[x.id].name).indexOf(x.v) < 0 ? " - " + x.v : ""), "Quantidade: " + x.q); });
    l.push("Total: " + brl(t));
    return "https://wa.me/" + tel + "?text=" + encodeURIComponent(l.join("\n"));
  }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, function (x) { return (+x ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +x / 4).toString(16); }); }
  function order(btn) {
    var c = Cart.get().filter(function (x) { return P[x.id]; }), t = 0;
    c.forEach(function (x) { t += P[x.id].price * x.q; });
    var body = { nome: D.nome, sobrenome: D.sobrenome, email: D.email.trim(), cpf: D.cpf, telefone: D.fone, promocoes: !!D.promo, cep: D.cep, rua: D.rua, num: D.num, complemento: D.comp || "", bairro: D.bairro, cidade: D.cidade,
      itens: c.map(function (x) { return { id: x.id, nome: plain(P[x.id].name), v: x.v, q: x.q, preco: P[x.id].price }; }) };
    // a mesma tentativa usa a mesma chave: clicar de novo não duplica o pedido
    var sig = JSON.stringify(body); if (D.sig !== sig) { D.sig = sig; D.chave = uuid(); keep(); } body.chave = D.chave;
    btn.disabled = true; btn.textContent = "Registrando pedido…"; say("#pedm", "");
    var A = window.LOJA_API, ctl = new AbortController(), tm = setTimeout(function () { ctl.abort(); }, 15000);
    fetch(A.url + "/rest/v1/rpc/ar_novo_pedido", { method: "POST", signal: ctl.signal, headers: { apikey: A.key, "Content-Type": "application/json" }, body: JSON.stringify({ p: body }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (num) {
        clearTimeout(tm);
        var link = waLink(num, c, t);
        done = { num: num, link: link }; try { sessionStorage.setItem("ckPedido", JSON.stringify(done)); sessionStorage.removeItem("ckDados"); } catch (e) {}
        D = {}; Cart.set([]); draw(); window.scrollTo(0, 0);
        location.href = link;
      })
      .catch(function () {
        clearTimeout(tm);
        btn.disabled = false; btn.textContent = "Tentar novamente";
        var m = $("#pedm"); if (!m) return; m.hidden = false; m.classList.add("err");
        m.innerHTML = 'Não conseguimos registrar o pedido agora. Tente novamente ou <a href="' + esc(waLink("", c, t).replace("Realizei%20o%20pedido", "Fiz%20um%20pedido")) + '">fale com a loja no WhatsApp</a>.';
      });
  }
  var done = null; try { done = JSON.parse(sessionStorage.getItem("ckPedido") || "null"); } catch (e) {}

  function drawStep(c, st, n, t) {
    var ent = st === "entrega";
    var pessoais = ent
      ? '<section class="ck-card ck-done"><h1>Dados pessoais</h1><a href="#dados">Alterar</a><p>' + esc(D.nome + " " + D.sobrenome) + '<br>' + esc(D.email) + '<br>' + esc(D.fone) + '</p></section>'
      : '<section class="ck-card ck-pes"><h1>Dados pessoais</h1><p class="ck-intro">Solicitamos apenas as informações essenciais para a realização da compra.</p><form id="fd" novalidate><div class="ck-fs">' +
        field("email", "E-mail:", 'type="email" inputmode="email" autocomplete="email"') + field("nome", "Primeiro Nome:", 'autocomplete="given-name"') + field("sobrenome", "Último Nome:", 'autocomplete="family-name"') +
        field("cpf", "CPF:", 'inputmode="numeric" placeholder="999.999.999-99" autocomplete="off"') + field("fone", "Telefone:", 'type="tel" inputmode="tel" autocomplete="tel-national"') +
        '</div><label class="ck-chk"><input type="checkbox" id="promo"' + (D.promo ? " checked" : "") + '><span></span>Quero receber e-mails com promoções.</label><button class="ck-btn">Ir para entrega</button></form></section>';
    var entrega = !ent ? '<section class="ck-card ck-wait"><h2>Entrega</h2><p>Aguardando preenchimento dos dados pessoais</p></section>'
      : '<section class="ck-card ck-pes"><h2>Entrega</h2><p class="ck-intro">Informe o endereço onde você quer receber o pedido.</p><form id="fe" novalidate><div class="ck-fs">' +
        field("cep", "CEP:", 'inputmode="numeric" autocomplete="postal-code"') + field("cidade", "Cidade e estado:", 'autocomplete="off"') + field("rua", "Rua:", 'autocomplete="address-line1"') +
        field("num", "Número:", 'autocomplete="off"') + field("comp", "Complemento (opcional):", 'autocomplete="address-line2"') + field("bairro", "Bairro:", 'autocomplete="off"') +
        '</div><div class="ck-opt-f ck-fix"><span><strong>Frete Grátis</strong>Em até 2 dias úteis</span><span>Grátis</span></div><button class="ck-btn">Ir para pagamento</button><p class="ck-msg" id="pedm" role="status" hidden></p><p class="ck-msg ck-priv">Você será direcionado ao WhatsApp da loja para concluir o pagamento. Seus dados são usados apenas para atender este pedido.</p></form></section>';
    var pagto = '<section class="ck-card ck-wait ck-pgt"><h2>Pagamento</h2> <p>' + "Aguardando o preenchimento dos dados de endereço" + '</p></section>';
    box.innerHTML = '<div class="ck-grid ck-g2"><div>' + pessoais + entrega + pagto + '</div><aside class="ck-card ck-res"><a class="ck-mod" href="#carrinho">Modificar carrinho</a><h2>Resumo do pedido</h2><div class="ck-ris">' +
      c.map(function (x) { var p = P[x.id]; return '<div class="ck-ri"><span class="ck-ph"><img src="' + esc(own(x.id).img || p.thumb) + '" alt=""></span><div><p class="ck-name">' + esc(plain(p.name)) + '</p><p class="ck-un">' + x.q + ' unidade(s)' + (x.v ? " - " + esc(x.v) : "") + '</p></div><b>' + brl(p.price * x.q) + '</b></div>'; }).join("") +
      '</div><div class="ck-sum"><p class="ck-row"><span>Subtotal</span><b>' + brl(t) + '</b></p><p class="ck-row"><span>Entrega</span><b>Grátis</b></p><p class="ck-row tot"><span>Total</span><b>' + brl(t) + '</b></p></div></aside></div>';
    (ent ? ENDER : DADOS).forEach(function (k) { if (D[k]) mark(k); });
    if (ent) { if (ship) fillAddr(); else if (D.cep && !D.cidade) readCep(); }
  }
  function steps(st) {
    var n = { cart: 0, dados: 1, entrega: 2 }[st], e = document.querySelectorAll(".ck-steps>b,.ck-steps>span"), l = document.querySelectorAll(".ck-steps>i");
    [].forEach.call(e, function (x, i) { x.classList.toggle("on", i <= n); if (i === n) x.setAttribute("aria-current", "step"); else x.removeAttribute("aria-current"); });
    [].forEach.call(l, function (x, i) { x.classList.toggle("on", i < n); });
    document.body.classList.toggle("ck-adv", n > 0);
  }
  function submit(list) {
    list.forEach(function (k) { mark(k); });
    var bad = list.filter(err)[0]; if (bad) document.getElementById("f-" + bad).focus();
    return !bad;
  }
  function top() { window.scrollTo(0, document.querySelector(".ck-steps").offsetTop); }
  window.addEventListener("hashchange", function () { draw(); if (step() === "cart") window.scrollTo(0, 0); else top(); });
  box.addEventListener("focusout", function (e) { var k = e.target.dataset && e.target.dataset.k; if (k) mark(k); });
  box.addEventListener("change", function (e) { if (e.target.id === "promo") { D.promo = e.target.checked; keep(); } });

  function draw() {
    var c = Cart.get().filter(function (x) { return P[x.id]; });
    if (!c.length && done) {
      steps("cart");
      box.innerHTML = '<div class="ck-card ck-empty"><h1>Pedido nº ' + esc(done.num) + ' registrado</h1><p>Continue no WhatsApp para realizar o pagamento.</p><a class="ck-btn" href="' + esc(done.link) + '">Abrir o WhatsApp</a><a class="ck-btn alt" href="index.html">Continuar comprando</a></div>';
      return;
    }
    if (!c.length) {
      steps("cart");
      box.innerHTML = '<div class="ck-card ck-empty"><h1>Seu carrinho está vazio</h1><p>Escolha um produto e clique em Comprar.</p><a class="ck-btn" href="index.html">Ver produtos</a></div>';
      return;
    }
    var n = 0, t = 0, st = step(); c.forEach(function (x) { n += x.q; t += P[x.id].price * x.q; });
    steps(st);
    if (st !== "cart") { drawStep(c, st, n, t); photos(); return; }
    box.innerHTML = '<div class="ck-grid"><div><section class="ck-card ck-items"><h1>Meu carrinho</h1><div class="ck-th" aria-hidden="true"><span>Produto</span><span>Valor</span><span>Quantidade</span></div>' + c.map(item).join("") + '</section>' +
      '<section class="ck-card ck-ship"><h2>Calcular frete</h2><p class="ck-sub"><span class="ck-dt">*</span>Prazo de frete simulado a partir da expedição do pedido</p>' + shipHtml(n) + '</section></div>' +
      '<section class="ck-card"><h2>Resumo do pedido</h2><label class="ck-lab" for="cup">Cupom de desconto:</label>' +
      '<form class="ck-cup" id="cupf"><input id="cup" placeholder="Código" autocomplete="off" value="' + esc(coupon) + '"><button aria-label="Aplicar cupom">' + I.more + '</button></form><p class="ck-msg err" id="cupm" role="status" hidden></p>' +
      '<div class="ck-sum"><p class="ck-row"><span>Subtotal</span><b>' + brl(t) + '</b></p><p class="ck-row"><span>Frete</span><b>' + (ship ? "Grátis" : "Informe o CEP") + '</b></p>' +
      '<p class="ck-row tot"><span>Total</span><b>' + brl(t) + '</b></p></div>' +
      '<button type="button" class="ck-btn" id="fin">' + S.svg.cart + 'Finalizar compra</button><a class="ck-btn alt" href="index.html">Continuar comprando</a></section></div>';
    photos();
  }
  function photos() {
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
      if (step() === "cart") draw(); else if (!D.cep) fillAddr();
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
      else location.hash = "dados";
    }
  });
  box.addEventListener("input", function (e) {
    var k = e.target.dataset.k;
    if (k) {
      if (MASK[k]) e.target.value = MASK[k](e.target.value);
      var was = digits(D[k]); D[k] = e.target.value; keep();
      mark(k, !e.target.closest(".is-no"));
      if (k === "cep" && digits(D.cep) !== was) readCep();
    }
    if (e.target.id === "cup") { coupon = e.target.value; say("#cupm", ""); }
    if (e.target.id === "cep") { var v = e.target.value.replace(/\D/g, "").slice(0, 8); e.target.value = v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v; if (v.length === 8) lookup(v); }
  });
  box.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.target.id === "fd" && submit(DADOS)) location.hash = "entrega";
    if (e.target.id === "fe" && submit(ENDER)) { if (allOk(DADOS)) order(e.target.querySelector(".ck-btn")); else location.hash = "dados"; }
    if (e.target.id === "cepf") lookup($("#cep").value.replace(/\D/g, ""));
    if (e.target.id === "cupf") say("#cupm", coupon.trim() ? "Cupom inválido." : "Digite o código do cupom.", true);
  });
  window.addEventListener("storage", function (e) { if (e.key === "cart") draw(); });

  // Oferta de inauguração: 20% OFF sobre o preço à vista (o "valor verde"). Igual ao site.js.
  // Para ENCERRAR a promoção, defina OFERTA = 0.
  var OFERTA = 0.20;
  fetch(S.base + "products.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (l) {
    l.forEach(function (p) {
      if (OFERTA > 0 && p.pix) p.price = Math.round(p.pix * (1 - OFERTA) * 100) / 100;
      P[p.id] = p;
    });
    draw();
    var z = saved("cep"); if (z && (step() !== "cart" || $("#cep"))) lookup(z);
  }).catch(function () { box.innerHTML = '<p class="ck-load">Não foi possível carregar o carrinho. Atualize a página.</p>'; });
};

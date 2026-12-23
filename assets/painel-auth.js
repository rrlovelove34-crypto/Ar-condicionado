/* Login + 2FA (autenticador) compartilhado pelos painéis admin e do vendedor.
   Usa o Supabase (servidor). Mostra uma tela por cima da página e só libera quando:
   e-mail+senha corretos  ->  código do app autenticador (2FA/aal2)  ->  usuário autorizado na tabela do painel. */
(function () {
  "use strict";
  var A = window.LOJA_API, SB = window.supabase;
  var sb = SB.createClient(A.url, A.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "painelSessao", detectSessionInUrl: false } });
  var table = "ar_admins", label = "painel", resolveOk, factorId = null, lastSecret = "";

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  function styleOnce() {
    if (document.getElementById("pa-style")) return;
    var s = document.createElement("style"); s.id = "pa-style";
    s.textContent =
      "#pa-ovl{position:fixed;inset:0;z-index:100000;background:#0f1722;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:7vh 16px 24px;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}" +
      "#pa-ovl *{box-sizing:border-box}" +
      ".pa-card{width:100%;max-width:400px;background:#fff;border-radius:12px;padding:28px 26px;box-shadow:0 18px 50px rgba(0,0,0,.4)}" +
      ".pa-card h2{margin:0 0 6px;font-size:21px;color:#16202e}" +
      ".pa-card p.sub{margin:0 0 6px;color:#5d6b7e;font-size:14px;line-height:1.5}" +
      ".pa-card label{display:block;margin:16px 0 6px;font-weight:600;font-size:14px;color:#16202e}" +
      ".pa-card input{width:100%;height:46px;border:1px solid #c5ccd5;border-radius:7px;padding:0 12px;font-size:16px;color:#16202e}" +
      ".pa-card input:focus{outline:0;border-color:#198754;box-shadow:0 0 0 3px rgba(25,135,84,.15)}" +
      ".pa-btn{width:100%;height:48px;margin-top:20px;border:0;border-radius:8px;background:#198754;color:#fff;font-size:15px;font-weight:600;cursor:pointer}" +
      ".pa-btn:hover{background:#157347}.pa-btn:disabled{opacity:.6;cursor:default}" +
      ".pa-link{display:inline-block;margin-top:16px;background:none;border:0;color:#2563eb;font-size:14px;text-decoration:underline;cursor:pointer;padding:0}" +
      ".pa-err{margin:14px 0 0;color:#b42318;font-size:14px;line-height:1.45}.pa-err:empty{display:none}" +
      ".pa-qr{width:200px;margin:16px auto 10px;padding:10px;background:#fff;border:1px solid #e3e6ea;border-radius:10px;line-height:0}.pa-qr svg,.pa-qr img{display:block;width:100%;height:auto;margin:0}" +
      ".pa-secret{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;background:#f4f5f7;border:1px solid #e3e6ea;border-radius:7px;padding:9px 11px;color:#16202e;text-align:center}" +
      ".pa-code{letter-spacing:.4em;text-align:center;font-size:22px !important}" +
      ".pa-steps{display:flex;gap:6px;margin:0 0 18px}.pa-steps i{flex:1;height:4px;border-radius:2px;background:#e3e6ea}.pa-steps i.on{background:#198754}";
    document.head.appendChild(s);
  }

  function overlay() {
    var o = document.getElementById("pa-ovl");
    if (!o) { o = document.createElement("div"); o.id = "pa-ovl"; o.innerHTML = '<div class="pa-card"></div>'; document.body.appendChild(o); }
    return o.querySelector(".pa-card");
  }
  function steps(n) { var a = [0, 1, 2].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join(""); return '<div class="pa-steps">' + a + "</div>"; }
  function busy(on) { var b = document.querySelector("#pa-ovl .pa-btn"); if (b) { b.disabled = on; } }
  function err(m) { var e = document.querySelector("#pa-ovl .pa-err"); if (e) e.textContent = m || ""; }

  // ---- telas ----
  function screenLogin(signup, msg) {
    overlay().innerHTML = steps(0) +
      "<h2>" + (signup ? "Criar sua senha" : "Entrar no " + esc(label)) + "</h2>" +
      '<p class="sub">' + (signup ? "Primeiro acesso: defina a senha que você vai usar. Só o e-mail autorizado consegue se cadastrar." : "Acesso restrito. Entre com seu e-mail e senha.") + "</p>" +
      '<form id="pa-f"><label for="pa-em">E-mail</label><input id="pa-em" type="email" autocomplete="username" required>' +
      '<label for="pa-pw">Senha</label><input id="pa-pw" type="password" autocomplete="' + (signup ? "new-password" : "current-password") + '" minlength="8" required>' +
      '<button class="pa-btn" type="submit">' + (signup ? "Criar senha e continuar" : "Entrar") + "</button>" +
      '<p class="pa-err">' + esc(msg || "") + "</p></form>" +
      '<button class="pa-link" id="pa-sw" type="button">' + (signup ? "Já tenho senha — entrar" : "Primeiro acesso — criar minha senha") + "</button>";
    document.getElementById("pa-sw").onclick = function () { screenLogin(!signup); };
    document.getElementById("pa-f").onsubmit = function (e) {
      e.preventDefault();
      var em = document.getElementById("pa-em").value.trim(), pw = document.getElementById("pa-pw").value;
      busy(true); err("");
      (signup ? sb.auth.signUp({ email: em, password: pw }) : Promise.resolve({}))
        .then(function (r) {
          if (signup && r.error && !/already/i.test(r.error.message || "")) throw r.error;
          return sb.auth.signInWithPassword({ email: em, password: pw });
        })
        .then(function (r) { if (r.error) throw r.error; return afterLogin(); })
        .catch(function (x) {
          busy(false);
          var m = (x && x.message) || "";
          if (/not allowed|não permitido|not permitted/i.test(m)) err("Este e-mail não está autorizado a se cadastrar.");
          else if (/Invalid login/i.test(m)) err("E-mail ou senha incorretos. No primeiro acesso, use “criar minha senha”.");
          else if (/at least|mínimo|minlength|weak|password/i.test(m)) err("A senha precisa de pelo menos 8 caracteres.");
          else err("Não consegui agora. Verifique os dados e tente de novo.");
        });
    };
  }

  function screenCode(enroll) {
    overlay().innerHTML = steps(enroll ? 1 : 2) +
      "<h2>" + (enroll ? "Ative a verificação em 2 etapas" : "Código de verificação") + "</h2>" +
      '<p class="sub">' + (enroll
        ? "Abra um app autenticador (Google Authenticator, Authy…), escaneie o código e digite os 6 números que aparecem."
        : "Digite os 6 números que aparecem no seu app autenticador.") + "</p>" +
      (enroll ? '<div class="pa-qr">' + (lastQr || "") + "</div><p class=\"sub\">Não consegue escanear? Use este código no app:</p><div class=\"pa-secret\">" + esc(lastSecret) + "</div>" : "") +
      '<form id="pa-cf"><label for="pa-code">Código (6 dígitos)</label><input id="pa-code" class="pa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" required>' +
      '<button class="pa-btn" type="submit">Confirmar</button><p class="pa-err"></p></form>' +
      '<button class="pa-link" id="pa-out" type="button">Sair</button>';
    document.getElementById("pa-out").onclick = function () { sb.auth.signOut().then(function () { factorId = null; screenLogin(false); }); };
    var inp = document.getElementById("pa-code"); inp.focus();
    inp.oninput = function () { this.value = this.value.replace(/\D/g, "").slice(0, 6); };
    document.getElementById("pa-cf").onsubmit = function (e) {
      e.preventDefault(); busy(true); err("");
      sb.auth.mfa.challengeAndVerify({ factorId: factorId, code: inp.value })
        .then(function (r) { if (r.error) throw r.error; return afterLogin(); })
        .catch(function (x) {
          busy(false);
          if (enroll && x && /already|exists/i.test(x.message || "")) { return cleanupAndRetry(); }
          err("Código incorreto ou expirado. Tente o próximo código do app.");
        });
    };
  }
  var lastQr = "";

  // se sobrou um fator não verificado de uma tentativa anterior, remove e recomeça o 2FA
  function cleanupAndRetry() {
    return sb.auth.mfa.listFactors().then(function (r) {
      var all = ((r.data && r.data.all) || []).filter(function (f) { return f.status !== "verified"; });
      return Promise.all(all.map(function (f) { return sb.auth.mfa.unenroll({ factorId: f.id }); }));
    }).then(function () { factorId = null; return ensureMfa(); });
  }

  // ---- lógica ----
  function ensureMfa() {
    return sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (r) {
      if (r.error) throw r.error;
      if (r.data.currentLevel === "aal2") return true;
      return sb.auth.mfa.listFactors().then(function (lf) {
        var totp = (lf.data && lf.data.totp) || [];
        if (totp.length) { factorId = totp[0].id; screenCode(false); return "pending"; }
        return sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Painel " + Date.now() }).then(function (en) {
          if (en.error) throw en.error;
          factorId = en.data.id; lastQr = en.data.totp.qr_code; lastSecret = en.data.totp.secret;
          screenCode(true); return "pending";
        });
      });
    });
  }
  function isMember() {
    return sb.from(table).select("user_id").limit(1).then(function (r) { return !r.error && r.data && r.data.length > 0; });
  }
  function afterLogin() {
    return ensureMfa().then(function (st) {
      if (st !== true) return false; // uma tela de 2FA está aberta
      return isMember().then(function (ok) {
        if (ok) { done(); return true; }
        return sb.auth.signOut().then(function () { screenLogin(false, "Este acesso ainda não foi autorizado para este painel."); return false; });
      });
    });
  }
  function done() {
    var o = document.getElementById("pa-ovl"); if (o) o.remove();
    sb.auth.getUser().then(function (r) { if (resolveOk) resolveOk({ sb: sb, user: r.data && r.data.user }); resolveOk = null; });
  }

  window.PainelAuth = {
    sb: sb,
    signOut: function () { return sb.auth.signOut().then(function () { location.reload(); }); },
    guard: function (opts) {
      table = (opts && opts.table) || table; label = (opts && opts.label) || label;
      styleOnce(); overlay(); document.getElementById("pa-ovl").hidden = false;
      return new Promise(function (res) {
        resolveOk = res;
        sb.auth.getSession().then(function (r) {
          if (r.data && r.data.session) return afterLogin().then(function (ok) { if (!ok && !document.querySelector("#pa-ovl #pa-code") && !document.querySelector("#pa-ovl #pa-f")) screenLogin(false); });
          screenLogin(false);
        }).catch(function () { screenLogin(false); });
      });
    }
  };
})();

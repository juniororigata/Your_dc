    /* Esqueceu o PIN — recuperação SÓ do dono: o PIN existe para
       bloquear quem quer ver/mexer, então recuperar não pode ser
       aberto para qualquer pessoa. O único jeito sem o PIN é provar
       que é o dono da conta: digitar a SENHA DA CONTA, conferida no
       servidor (Supabase) na hora. Funciona mesmo depois de trocar o
       PIN, porque a prova é a conta — não o PIN antigo nem o novo.
       Sem conta neste aparelho, não há prova possível: a única
       saída é apagar os dados DESTE aparelho (o PIN sai junto, e
       quem só queria espiar não ganha acesso a nada). */
    function showPinRecovery(){
      var el = document.getElementById("pinLock");
      el.innerHTML = '<div class="pinlock-inner"><div class="pinlock-title">Recuperar acesso</div>'
        + '<div class="pinlock-sub">Verificando sua conta…</div></div>';
      function done(user){
        if(!user && entryChoiceDone()){
          /* Há conta neste aparelho, mas a sessão acabou: ainda dá
             para recuperar — pedindo e-mail E senha da conta, os
             dois conferidos no servidor antes de remover o PIN. */
          el.innerHTML = '<div class="pinlock-inner">'
            + '<div class="pinlock-title">Recuperar acesso</div>'
            + '<div class="pinlock-sub">Para provar que a conta é sua, digite o <b>e-mail e a senha da sua conta</b>. Só com os dois corretos o PIN é removido. Sem o PIN, os dados <b>deste aparelho não podem ser abertos e serão apagados</b> — eles voltam do backup da nuvem ao entrar, se houver backup.</div>'
            + '<input class="pin-rec-input" id="pinRecEmail" type="email" autocomplete="email" placeholder="E-mail da conta">'
            + '<input class="pin-rec-input" id="pinRecPass2" type="password" autocomplete="current-password" placeholder="Senha da conta">'
            + '<div class="pin-err" id="pinRecErr2" aria-live="polite"></div>'
            + '<div class="btnrow" style="margin-top:8px"><button class="btn org block" id="pinRecGo2">Remover o PIN</button></div>'
            + '<div class="btnrow"><button class="btn ghost block" id="pinRecBack3">Voltar</button></div>'
            + "</div>";
          document.getElementById("pinRecBack3").addEventListener("click", showPinLock);
          document.getElementById("pinRecGo2").addEventListener("click", function(){
            var email = fieldVal("pinRecEmail").trim();
            var pass2 = fieldVal("pinRecPass2");
            var errEl2 = document.getElementById("pinRecErr2");
            if(!email || email.indexOf("@") < 0){ errEl2.textContent = "Digite o e-mail da sua conta."; return; }
            if(!pass2){ errEl2.textContent = "Digite a senha da sua conta."; return; }
            if(!ensureSb()){ errEl2.textContent = "Sem conexão agora. Tente de novo em instantes."; return; }
            /* 0.97 (V12): trava de tentativas. */
            var r2Rem = authGuardRemainingMs();
            if(r2Rem > 0){ errEl2.textContent = "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(r2Rem) + "."; return; }
            errEl2.textContent = "";
            sb.auth.signInWithPassword({email: email, password: pass2}).then(function(res){
              if(res.error){
                var r2G = authGuardFail();
                errEl2.textContent = r2G.locked
                  ? "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(authGuardRemainingMs()) + "."
                  : "E-mail ou senha incorretos. Só o dono da conta consegue recuperar o acesso. Tentativas restantes: " + r2G.left + " de " + AUTH_MAX_TRIES + ".";
                return;
              }
              authGuardSuccess();
              if(res.data && res.data.user) cloudUser = res.data.user;
              markEntryChoice();
              /* 0.96 (V1): sem o PIN, os dados cifrados deste aparelho não
                 podem ser abertos — apagam-se. O backup da nuvem restaura
                 depois (a sincronização estava adiada pelo bloqueio). */
              wipeLocalPinAndData();
              pinGuardClearAll();
              toast("PIN removido. Os dados deste aparelho foram apagados — voltam do backup da nuvem ao entrar.");
              unlockDone();
            }, function(){ errEl2.textContent = "Não foi possível conectar. Tente de novo."; });
          });
          return;
        }
        if(user && user.email){
          el.innerHTML = '<div class="pinlock-inner">'
            + '<div class="pinlock-title">Recuperar acesso</div>'
            + '<div class="pinlock-sub">Digite a <b>senha da sua conta</b> ('+esc(user.email)+') para remover o PIN. Só quem sabe a senha da conta consegue — uma pessoa qualquer, sem a sua senha, não recupera. Funciona mesmo se você já trocou o PIN antes. Sem o PIN, os dados <b>deste aparelho não podem ser abertos e serão apagados</b> — eles voltam do backup da nuvem ao entrar, se houver backup.</div>'
            + '<input class="pin-rec-input" id="pinRecPass" type="password" autocomplete="current-password" placeholder="Senha da conta">'
            + '<div class="pin-err" id="pinRecErr" aria-live="polite"></div>'
            + '<div class="btnrow" style="margin-top:8px"><button class="btn org block" id="pinRecGo">Remover o PIN</button></div>'
            /* 0.97 (V12): quem entrou com o Google não tem senha da
               conta — a senha de login do backup serve como prova. */
            + (userIsGoogle(user) ? '<div class="btnrow"><button class="btn ghost block" id="pinRecUseBp">Usar minha senha de login (do backup)</button></div>' : '')
            + '<div class="btnrow"><button class="btn ghost block" id="pinRecBack">Voltar</button></div>'
            + "</div>";
          document.getElementById("pinRecBack").addEventListener("click", showPinLock);
          /* Prova alternativa (0.97, V12): a senha de login desembrulha
             a chave do backup — da cópia deste aparelho, do envelope
             travado ou da linha da nuvem. Sem chave embrulhada em
             nenhum lugar, não há senha de login criada para provar. */
          function showBpProofForm(){
            el.innerHTML = '<div class="pinlock-inner">'
              + '<div class="pinlock-title">Recuperar acesso</div>'
              + '<div class="pinlock-sub">Digite sua <b>senha de login</b> — a mesma que abre o backup em outro aparelho. Só ela prova que a conta é sua, sem precisar da senha da conta.</div>'
              + '<input class="pin-rec-input" id="pinRecBpPass" type="password" autocomplete="current-password" placeholder="Senha de login">'
              + '<div class="pin-err" id="pinRecBpErr" aria-live="polite"></div>'
              + '<div class="btnrow" style="margin-top:8px"><button class="btn org block" id="pinRecBpGo">Remover o PIN</button></div>'
              + '<div class="btnrow"><button class="btn ghost block" id="pinRecBpBack">Voltar</button></div>'
              + "</div>";
            document.getElementById("pinRecBpBack").addEventListener("click", function(){ done(user); });
            document.getElementById("pinRecBpGo").addEventListener("click", function(){
              var bpPass = fieldVal("pinRecBpPass");
              var bpErr = document.getElementById("pinRecBpErr");
              if(!bpPass){ bpErr.textContent = "Digite sua senha de login."; return; }
              var bpRem = authGuardRemainingMs();
              if(bpRem > 0){ bpErr.textContent = "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(bpRem) + "."; return; }
              if(!ensureSb() || !subtleOk()){ bpErr.textContent = "Sem conexão agora. Tente de novo em instantes."; return; }
              bpErr.textContent = "";
              var bpBtn = document.getElementById("pinRecBpGo");
              if(bpBtn) bpBtn.disabled = true;
              function tryUnwrap(env){
                if(!env || !env.wk) return Promise.resolve(null);
                return unwrapMasterKey(bpPass, env);
              }
              Promise.resolve(lockedEnvelope || loadDeviceKeyRec()).then(function(env){
                if(env && env.wk) return tryUnwrap(env);
                if(!ensureSb()) return null;
                return Promise.resolve(sb.from("backups").select("data").eq("user_id", user.id).maybeSingle()).then(function(res){
                  var d = (res && res.data) ? res.data.data : null;
                  if(!d || !d.wk) return null;
                  return tryUnwrap(d);
                }, function(){ return null; });
              }).then(function(k){
                if(bpBtn) bpBtn.disabled = false;
                if(!k){
                  var bpG = authGuardFail();
                  bpErr.textContent = bpG.locked
                    ? "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(authGuardRemainingMs()) + "."
                    : "Senha de login incorreta. Tentativas restantes: " + bpG.left + " de " + AUTH_MAX_TRIES + ". Se você ainda não criou uma senha de login, use a senha da conta.";
                  return;
                }
                authGuardSuccess();
                wipeLocalPinAndData();
                pinGuardClearAll();
                toast("PIN removido. Os dados deste aparelho foram apagados — voltam do backup da nuvem ao entrar.");
                unlockDone();
              }, function(){
                if(bpBtn) bpBtn.disabled = false;
                bpErr.textContent = "Não foi possível conferir agora. Tente de novo.";
              });
            });
          }
          var useBpBtn = document.getElementById("pinRecUseBp");
          if(useBpBtn) useBpBtn.addEventListener("click", showBpProofForm);
          document.getElementById("pinRecGo").addEventListener("click", function(){
            var pass = fieldVal("pinRecPass");
            var errEl = document.getElementById("pinRecErr");
            if(!pass){ errEl.textContent = "Digite a senha da sua conta."; return; }
            if(!ensureSb()){ errEl.textContent = "Sem conexão agora. Tente de novo em instantes."; return; }
            /* 0.97 (V12): trava de tentativas. */
            var rRem = authGuardRemainingMs();
            if(rRem > 0){ errEl.textContent = "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(rRem) + "."; return; }
            errEl.textContent = "";
            sb.auth.signInWithPassword({email: user.email, password: pass}).then(function(res){
              if(res.error){
                var rG = authGuardFail();
                errEl.textContent = rG.locked
                  ? "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(authGuardRemainingMs()) + "."
                  : "Senha incorreta. Confira a senha da conta e tente de novo. Tentativas restantes: " + rG.left + " de " + AUTH_MAX_TRIES + ".";
                return;
              }
              authGuardSuccess();
              if(res.data && res.data.user) cloudUser = res.data.user;
              /* 0.96 (V1): sem o PIN, os dados cifrados deste aparelho não
                 podem ser abertos — apagam-se. O backup da nuvem restaura
                 depois (a sincronização estava adiada pelo bloqueio). */
              wipeLocalPinAndData();
              pinGuardClearAll();
              toast("PIN removido. Os dados deste aparelho foram apagados — voltam do backup da nuvem ao entrar.");
              unlockDone();
            }, function(){ errEl.textContent = "Não foi possível conectar. Tente de novo."; });
          });
        } else {
          el.innerHTML = '<div class="pinlock-inner">'
            + '<div class="pinlock-title">Recuperar acesso</div>'
            + '<div class="pinlock-sub">Você não entrou com uma conta neste aparelho, então não há como conferir se quem pede é o dono — liberar sem prova abriria o app para qualquer pessoa. A única saída é <b>apagar os dados deste aparelho</b> — o PIN sai junto, e nada fica visível para quem apagar. Para ter recuperação nas próximas vezes, crie uma conta e mantenha o backup na nuvem: com ela, os dados voltam do backup ao entrar.</div>'
            + '<div class="btnrow" style="margin-top:18px"><button class="btn red-ghost block" id="pinRecWipe">Apagar dados deste aparelho</button></div>'
            + '<div class="btnrow"><button class="btn ghost block" id="pinRecBack2">Voltar</button></div>'
            + "</div>";
          document.getElementById("pinRecBack2").addEventListener("click", showPinLock);
          var wipeBtn = document.getElementById("pinRecWipe");
          wipeBtn.addEventListener("click", function(){
            if(wipeBtn.getAttribute("data-arm")){
              /* 0.96 (V1): apaga envelope, meta e texto claro — sem isso,
                 o PIN voltava na próxima abertura. */
              wipeLocalPinAndData(); pinGuardClearAll();
              pinLockActive = false;
              el.hidden = true; el.innerHTML = "";
              curTab = "inicio"; render();
              toast("Dados apagados e PIN removido.");
            } else {
              wipeBtn.setAttribute("data-arm", "1");
              wipeBtn.textContent = "Toque de novo para confirmar a exclusão";
            }
          });
        }
      }
      if(ensureSb()){
        sb.auth.getSession().then(function(res){
          done(res && res.data && res.data.session ? res.data.session.user : null);
        }, function(){ done(null); });
      } else done(null);
    }
    /* Cadastro do PIN (OPCIONAL): oferecido depois que a entrada se
       resolve (closeSheet da tela de entrada) ou direto na abertura,
       para quem já tem conta — uma vez por abertura, enquanto o PIN
       não existir. O convite tem TRÊS saídas: "Criar PIN" (cria na
       hora), "Lembrar mais tarde" (dispensa só nesta abertura; o
       convite volta numa próxima) e "Não ver de novo" (grava
       pinOfferDismissed nas configurações e o convite nunca mais
       aparece). Quem dispensou pode criar o PIN quando quiser em
       Configurações → Segurança (e, com PIN, é lá que ele é alterado
       ou desativado). Criado o PIN, a oferta nunca mais aparece, nem
       no modo convidado: quem manda é o PIN existir, não o login. */
    var pinOfferShown = false; // a oferta já apareceu nesta abertura
    var loginBackupConfirmOpen = false; // folha de confirmação de login/backup na tela
    function maybeOfferPinSetup(){
      if(pinEnabled() || pinLockActive || entrySheetOpen || welcomeOpen || pinOfferShown || loginBackupConfirmOpen) return;
      if(S.settings && S.settings.pinOfferDismissed) return;
      /* Só depois do primeiro uso: quem abre o app pela primeira vez
         (sem nenhum dado) vê só a tela de entrada; a oferta do PIN
         aparece quando já houver uso (lançamento, cliente, etc.). */
      var hasData = (S.txs && S.txs.length) || (S.clients && S.clients.length) || (S.loans && S.loans.length) || (S.bills && S.bills.length) || (S.assets && S.assets.length) || (S.cards && S.cards.length);
      if(!hasData) return;
      pinOfferShown = true;
      /* Fundo escuro e sólido em todas as larguras (ver .overlay-solid). */
      overlay.classList.add("overlay-solid");
      openSheet(sheetHead("Proteja seu app com um PIN")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Escolha seu PIN de quatro dígitos</p>'
        + '<div class="foot"><button class="btn ghost" id="pinIntroLater">Lembrar mais tarde</button><button class="btn org" id="pinIntroGo">Criar PIN</button></div>'
        + '<div style="text-align:center"><button type="button" class="pin-forgot" id="pinIntroNever" style="margin-top:6px">Não ver de novo</button></div>');
      document.getElementById("pinIntroLater").addEventListener("click", closeSheet);
      document.getElementById("pinIntroNever").addEventListener("click", function(){
        if(S.settings){ S.settings.pinOfferDismissed = true; save(); }
        closeSheet();
      });
      document.getElementById("pinIntroGo").addEventListener("click", function(){ createPinFlow(false); });
    }

    /* ================= Donut ================= */
    function donutData(){
      var mk = curMonthKey();
      var groups = {}; var total = 0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk) return;
        if(donutMode==="despesas" && t.type!=="out") return;
        if(donutMode==="entradas" && t.type!=="in") return;
        if(donutScope==="realizado" && t.status!=="realizado") return;
        if(t.status==="realizado" && t.date>todayStr()) return;
        // previsto scope includes realized + previsto
        /* O gráfico usa as informações das categorias gerenciadas na
           aba Categorias das Configurações: agrupa pelo nome atual
           da categoria (renomeações valem na exibição) e a
           subcategoria também aparece com o nome atual. */
        var gname = resolveCatName(t.type==="in"? "in":"out", t.category);
        var g = groups[gname] || (groups[gname]={total:0, subs:{}});
        g.total += t.amount; total += t.amount;
        var sk = t.subcategory? resolveSubName(t.type==="in"? "in":"out", gname, t.subcategory) : "—";
        g.subs[sk] = (g.subs[sk]||0) + t.amount;
      });
      /* Renda fixa no gráfico de entradas: o lançamento recorrente de
         salário já entra acima como lançamento previsto do mês — não
         soma de novo aqui. (Antes, o salário morava nas Configurações
         e precisava ser somado à mão; agora ele é um lançamento.) */
      /* Reanalise 20/12/2026: no escopo Previsto o donut inclui o
         a receber de parcela unica (linha virtual do Extrato, vencida
         ou do mes) e as contas a pagar em aberto — antes ele mostrava
         menos que Extrato/Projecao no mesmo mes. */
      if(donutScope==="previsto"){
        if(donutMode==="entradas"){
          extratoVirtualRows().forEach(function(t){
            if(monthKey(t.date)>mk) return;
            var gn = resolveCatName("in", t.category);
            var gg = groups[gn] || (groups[gn]={total:0, subs:{}});
            gg.total += t.amount; total += t.amount;
            gg.subs["—"] = (gg.subs["—"]||0) + t.amount;
          });
        } else {
          S.bills.forEach(function(bl){
            if(bl.paid || monthKey(bl.dueDate)>mk) return;
            var restB = Math.round((bl.amount-(bl.paidAmount||0))*100)/100;
            if(restB<=0) return;
            var gn2 = resolveCatName("out", bl.category||"Outros gastos");
            var gg2 = groups[gn2] || (groups[gn2]={total:0, subs:{}});
            gg2.total += restB; total += restB;
            gg2.subs["—"] = (gg2.subs["—"]||0) + restB;
          });
        }
      }
      var arr = Object.keys(groups).map(function(k){ return {name:k, total:groups[k].total, subs:groups[k].subs}; });
      arr.sort(function(a,b){ return b.total-a.total; });
      return {arr:arr, total:Math.round(total*100)/100};
    }
    /* Rosca (donut) de verdade, usada em todos os gráficos de anel
       do app: trilha completa ao fundo, fatias coloridas bem
       separadas por um vãozinho, furo grande e limpo no meio
       (círculo interno na cor do cartão, com borda fina) e o total
       em HTML sentado dentro do furo. Só muda o desenho — os dados
       e os valores são exatamente os mesmos de antes.
       colorFn(nome) devolve a cor de cada fatia; clickable marca as
       fatias com data-cat (comportamento que a Início já tinha). */
    function donutRingSVG(data, colorFn, clickable){
      var cx=105, cy=105, r=80, sw=26;
      var inner = r - sw/2; /* raio do furo: 67 */
      var C = 2*Math.PI*r;
      var html = '<svg class="donut-svg" viewBox="0 0 210 210" role="img" aria-label="Gráfico de rosca">'
        + '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="var(--chip)" stroke-width="'+sw+'"/>';
      if(data.total>0){
        var gap = data.arr.length>1? 3.5 : 0;
        var off = 0.25*C;
        data.arr.forEach(function(g){
          var frac = g.total/data.total;
          var len = gap? Math.max(frac*C - gap, 1) : frac*C;
          html += '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+colorFn(g.name)+'" stroke-width="'+sw+'" stroke-linecap="butt" stroke-dasharray="'+len+" "+(C-len)+'" stroke-dashoffset="'+(-off)+'"'
            + (clickable? ' style="cursor:pointer" data-cat="'+esc(g.name)+'"' : '')
            + "/>";
          off += frac*C;
        });
      }
      /* Furo do donut: disco na cor do cartão com borda fina — é ele
         que deixa o buraco bem visível e separado do anel. */
      html += '<circle cx="'+cx+'" cy="'+cy+'" r="'+(inner-1)+'" fill="var(--card)" stroke="var(--line)" stroke-width="1"/>';
      return html + "</svg>";
    }
    function donutSVG(data){
      return donutRingSVG(data, function(name){ return catColor(name); }, true);
    }
    /* ================= Limites de gasto por categoria =================
       Como Organizze/Mobills: a pessoa define quanto pode gastar em
       cada categoria de despesa no mês; o app mostra quanto já gastou
       e quanto falta, com alerta quando passa. O limite é só um teto
       de acompanhamento — não muda nenhum lançamento, saldo ou
       projeção. Guardado em settings.catLimits {nome: valor/mês}. */
    function catLimits(){
      if(!S.settings) return {};
      if(!S.settings.catLimits || typeof S.settings.catLimits!=="object") S.settings.catLimits = {};
      return S.settings.catLimits;
    }
    function catSpentThisMonth(catName){
      var mk = curMonthKey(), tot = 0;
      S.txs.forEach(function(t){
        if(t.type!=="out" || t.status!=="realizado" || monthKey(t.date)!==mk) return;
        if(resolveCatName("out", t.category)===catName) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }
    function catLimitStatus(catName){
      var lim = parseVal(catLimits()[catName]);
      if(!(lim>0)) return null;
      var spent = catSpentThisMonth(catName);
      return {name:catName, spent:spent, limit:lim,
        left:Math.round((lim-spent)*100)/100,
        pct:Math.round(spent/lim*100),
        over:spent>lim, near:!(spent>lim) && spent>=lim*0.8};
    }
    function limitsOver(){
      var out = [];
      Object.keys(catLimits()).forEach(function(n){
        var st = catLimitStatus(n);
        if(st && st.over) out.push(st);
      });
      return out;
    }
    function limitsHTML(){
      var L = catLimits();
      var rows = Object.keys(L).filter(function(n){ return parseVal(L[n])>0; })
        .map(function(n){ return catLimitStatus(n); }).filter(Boolean)
        .sort(function(a,b){ return b.pct-a.pct; });
      var html = '<div class="sec-title" id="limitesBlock" style="margin-top:14px">Limites do mês</div>';
      if(!rows.length){
        html += '<div class="empty">Nenhum limite definido.</div>'
          + '<div class="btnrow"><button class="btn ghost block" id="limitEditBtn">Definir limite</button></div>';
        return html;
      }
      html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
      rows.forEach(function(r){
        var barColor = r.over? "var(--red)" : r.near? "#ffb340" : "var(--grn)";
        var status = r.over? '<span style="color:var(--red);font-weight:700">Estourou '+fmt(Math.abs(r.left))+'</span>'
          : '<span style="color:var(--mut)">Falta '+fmt(r.left)+'</span>';
        html += '<div class="bar-row"><div class="top"><span>'+catIcon("out", r.name)+" "+esc(r.name)+'</span><span><b>'+fmt(r.spent)+'</b> de '+fmt(r.limit)+' · '+r.pct+'%</span></div>'
          + '<div class="bar-track"><div class="bar-fill" style="width:'+Math.min(100, r.pct)+'%; background:'+barColor+'"></div></div>'
          + '<div style="font-size:12.5px;margin-top:3px">'+status+'</div></div>';
      });
      html += '</div><div class="btnrow"><button class="btn ghost block" id="limitEditBtn">Definir limite</button></div>';
      return html;
    }
    function openLimitSheet(){
      var cats = allOutCats();
      var L = catLimits();
      var html = sheetHead("Limite de gasto por categoria")
        + cats.map(function(c){
            var v = parseVal(L[c.name]);
            return '<div class="field"><label>'+catIcon("out", c.name)+" "+esc(c.name)+' (R$/mês)</label>'
              + '<input type="text" inputmode="decimal" data-limit-cat="'+esc(c.name)+'" value="'+(v>0? fmtMoneyInput(v) : "")+'" placeholder="Sem limite"></div>';
          }).join("")
        + '<div class="btnrow"><button class="btn org block" id="limitSave">Salvar limites</button></div>';
      openSheet(html);
      document.getElementById("limitSave").addEventListener("click", function(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-limit-cat]"), function(inp){
          var name = inp.getAttribute("data-limit-cat");
          var v = parseVal(inp.value);
          if(v>0) L[name] = Math.round(v*100)/100; else delete L[name];
        });
        save(); closeSheet(); render(); toast("Limites salvos.");
      });
    }

    /* ================= Metas da Caixinha =================
       Como as Caixinhas do Nubank: cada meta tem nome, valor-alvo e
       prazo; a barra mostra o quanto falta para chegar lá. O
       progresso é o saldo atual da caixinha sobre o valor-alvo —
       nada é inventado, é o mesmo saldo que já aparece no app.
       Guardado em settings.caixinhaGoals [{id, name, target, deadline}]. */
    function caixinhaGoals(){
      if(!S.settings) return [];
      if(!Array.isArray(S.settings.caixinhaGoals)) S.settings.caixinhaGoals = [];
      return S.settings.caixinhaGoals;
    }
    function goalProgress(g){
      var t = parseVal(g.target);
      if(!(t>0)) return 0;
      return Math.min(100, Math.round(balances().caixinha/t*100));
    }
    function nextGoal(){
      var gs = caixinhaGoals().filter(function(g){ return parseVal(g.target)>0; });
      if(!gs.length) return null;
      gs.sort(function(a,b){
        var da = a.deadline||"9999", db = b.deadline||"9999";
        return da<db? -1 : da>db? 1 : 0;
      });
      return gs[0];
    }
    /* Linha da meta na Início: uma só meta (a de prazo mais perto),
       com a barra e quanto falta — nada de texto explicando. */
    function goalLineHTML(){
      var g = nextGoal();
      if(!g) return "";
      var bal = balances().caixinha;
      var t = parseVal(g.target);
      var left = Math.round((t-bal)*100)/100;
      var pc = goalProgress(g);
      var dl = g.deadline? " · até "+dstr(g.deadline) : "";
      var status = left>0? "Falta "+fmt(left) : "Meta batida 🎉";
      return '<button class="card" id="goalLine" style="display:block; width:100%; text-align:left; margin-top:10px">'
        + '<div class="bar-row" style="margin:0"><div class="top"><span>🎯 '+esc(g.name)+'</span><span><b>'+pc+'%</b></span></div>'
        + '<div class="bar-track"><div class="bar-fill" style="width:'+pc+'%; background:var(--grn)"></div></div>'
        + '<div style="font-size:12.5px;color:var(--mut);margin-top:3px">'+fmt(bal)+' de '+fmt(t)+' · '+status+dl+'</div></div></button>';
    }
    function goalById(id){ return caixinhaGoals().filter(function(g){ return g.id===id; })[0] || null; }
    function openGoalForm(goal){
      var isEdit = !!goal;
      var g = goal || {id:uid(), name:"", target:"", deadline:""};
      openSheet(sheetHead(isEdit? "Editar meta" : "Nova meta da caixinha")
        + '<div class="field"><label>Nome da meta</label><input id="gfName" type="text" value="'+esc(g.name)+'" placeholder="Ex.: Viagem, Emergência"></div>'
        + '<div class="field"><label>Valor-alvo (R$)</label><input id="gfTarget" type="text" inputmode="decimal" value="'+(parseVal(g.target)>0? fmtMoneyInput(parseVal(g.target)) : "")+'" placeholder="0,00"></div>'
        + '<div class="field"><label>Prazo</label><input id="gfDeadline" type="date" value="'+esc(g.deadline||"")+'"></div>'
        + '<div class="btnrow"><button class="btn org block" id="gfSave">Salvar</button></div>'
        + (isEdit? '<div class="btnrow"><button class="btn ghost danger block" id="gfDel">Excluir meta</button></div>' : ""));
      document.getElementById("gfSave").addEventListener("click", function(){
        var name = fieldVal("gfName").trim();
        if(!name){ toast("Dê um nome à meta."); return; }
        var target = parseVal(fieldVal("gfTarget"));
        if(!(target>0)){ toast("Coloque o valor-alvo da meta."); return; }
        var dl = fieldVal("gfDeadline") || "";
        if(isEdit){ g.name = name; g.target = target; g.deadline = dl; }
        else caixinhaGoals().push({id:g.id, name:name, target:target, deadline:dl});
        save(); closeSheet(); if(goalReturn==="goals") openGoalsSheet(); toast("Meta salva.");
      });
      var delBtn = document.getElementById("gfDel");
      if(delBtn) delBtn.addEventListener("click", function(){
        var gs = caixinhaGoals();
        var i = gs.indexOf(g); if(i>=0) gs.splice(i,1);
        save(); closeSheet(); if(goalReturn==="goals") openGoalsSheet(); toast("Meta excluída.");
      });
    }
    var goalReturn = "home";
    function openGoalsSheet(){
      goalReturn = "goals";
      openSheet(sheetHead("Metas da caixinha") + goalsListHTML(), true);
      var ga = document.getElementById("goalAddBtn");
      if(ga) ga.addEventListener("click", function(){ openGoalForm(null); });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-goal]"), function(el){
        el.addEventListener("click", function(){ var g = goalById(el.getAttribute("data-goal")); if(g) openGoalForm(g); });
      });
    }
    /* Lista de metas da caixinha (fora das Configurações): nome,
       valor-alvo, prazo e a barra de progresso com quanto falta. */
    function goalsListHTML(){
      var gs = caixinhaGoals();
      var bal = balances().caixinha;
      var html = '<div class="sec-title" style="margin-top:14px">Metas da caixinha</div>';
      if(!gs.length){
        html += '<div class="empty">Nenhuma meta ainda.</div>';
      } else {
        html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
        gs.forEach(function(g){
          var t = parseVal(g.target);
          var pc = goalProgress(g);
          var left = Math.round((t-bal)*100)/100;
          var dl = g.deadline? " · até "+dstr(g.deadline) : "";
          html += '<button class="goal-row" data-goal="'+g.id+'" style="display:block;width:100%;text-align:left;background:none;border:none;padding:8px 0;cursor:pointer"><div class="bar-row" style="margin:0"><div class="top"><span>🎯 '+esc(g.name)+'</span><span><b>'+pc+'%</b></span></div>'
            + '<div class="bar-track"><div class="bar-fill" style="width:'+pc+'%; background:var(--grn)"></div></div>'
            + '<div style="font-size:12.5px;color:var(--mut);margin-top:3px">'+fmt(bal)+' de '+fmt(t)+' · '+(left>0? "Falta "+fmt(left) : "Meta batida 🎉")+dl+'</div></div></button>';
        });
        html += '</div>';
      }
      html += '<div class="btnrow"><button class="btn ghost block" id="goalAddBtn">+ Adicionar meta</button></div>';
      return html;
    }

    function donutHTML(){
      var data = donutData();
      /* Realizado é o escopo padrão fixo/automático ao abrir: por isso
         NÃO há botão nem selo "Realizado" — só o botão "Previsto", que
         liga/desliga a visão com os previstos (que inclui os realizados).
         Entradas fica na frente; Despesas vem depois. A seleção inicial
         continua sendo Despesas (donutMode), só a ordem visual muda. */
      var html = '<div class="card"><div class="donut-head"><h2>Gastos e entradas</h2>'
        + '<div class="seg">'
        + '<button data-previsto-toggle class="'+(donutScope==="previsto"?"on":"")+'" aria-pressed="'+(donutScope==="previsto"?"true":"false")+'">Previsto</button>'
        + "</div></div>"
        + '<div class="seg" style="margin-top:12px; align-self:flex-start">'
        + '<button data-dmode="entradas" class="'+(donutMode==="entradas"?"on":"")+'">Entradas</button>'
        + '<button data-dmode="despesas" class="'+(donutMode==="despesas"?"on":"")+'">Despesas</button>'
        + "</div>"
        + '<div class="donut-side">'
        + '<div class="donut-box" style="position:relative">'
        + donutSVG(data)
        + '<div class="donut-center" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%)">'
        + '<div class="donut-total">'+fmt(data.total)+'</div>'
        + '<div class="donut-sub">'+(donutMode==="despesas"?"despesas":"entradas")+" de "+monthName(curMonthKey()).split(" de ")[0]+"</div>"
        + "</div></div>";
      if(data.arr.length===0){
        html += '<div class="empty">Nenhum lançamento neste mês ainda.</div></div>';
      } else {
        /* Onde foi o dinheiro: a maior categoria do mês em destaque,
           logo abaixo do donut (a lista completa vem na legenda). */
        var top = data.arr[0];
        var topPc = data.total>0 ? Math.round(top.total/data.total*100) : 0;
        html += '<div class="donut-insight">'
          + '<span class="dot" style="background:'+catColor(top.name)+'"></span>'
          + '<span class="di-main"><span class="di-lbl">'+(donutMode==="despesas" ? "Maior gasto do mês" : "Maior entrada do mês")+'</span>'
          + '<span class="di-nm" style="display:block">'+catIcon(donutMode==="entradas"?"in":"out", top.name)+" "+esc(top.name)+'</span></span>'
          + '<span class="di-vl">'+fmt(top.total)+'</span>'
          + '<span class="di-pc">'+topPc+'%</span></div>';
        /* Detalhe da fatia tocada: clicar numa fatia do donut (ou numa
           linha da legenda) mostra aqui a categoria e as subcategorias
           dela, com valor e parte de cada subcategoria no total da
           categoria. Sem seleção, fica só a dica de toque. */
        var sel = null;
        if(donutExpanded){
          for(var si=0; si<data.arr.length; si++) if(data.arr[si].name===donutExpanded) sel = data.arr[si];
        }
        if(sel){
          var selPc = data.total>0 ? Math.round(sel.total/data.total*100) : 0;
          html += '<div class="donut-detail">'
            + '<div class="dd-head"><span class="dot" style="background:'+catColor(sel.name)+'"></span>'
            + '<span class="dd-nm">'+catIcon(donutMode==="entradas"?"in":"out", sel.name)+" "+esc(sel.name)+'</span>'
            + '<span class="dd-vl">'+fmt(sel.total)+'</span></div>'
            + '<div class="dd-pc">'+selPc+'% '+(donutMode==="despesas" ? "das despesas" : "das entradas")+' do mês</div>'
            + '<div class="sub-list">';
          var subs = Object.keys(sel.subs).sort(function(a,b){ return sel.subs[b]-sel.subs[a]; });
          if(subs.length===1 && subs[0]==="—") html += '<div class="sub-row"><span>Sem subcategoria</span><b>'+fmt(sel.total)+"</b></div>";
          subs.forEach(function(sk){
            if(sk==="—" && subs.length>1) return;
            var spc = sel.total>0 ? Math.round(sel.subs[sk]/sel.total*100) : 0;
            html += '<div class="sub-row"><span>'+esc(sk)+' · '+spc+'%</span><b>'+fmt(sel.subs[sk])+"</b></div>";
          });
          html += '</div>'
            + '<button class="btn ghost block" style="margin-top:8px" data-catedit="'+esc(sel.name)+'" data-cattype="'+(donutMode==="entradas"?"in":"out")+'">Editar categoria</button>'
            + "</div>";
        }
        /* Sem seleção, não há dica de toque (0.87): as linhas da
           legenda, com ▸, abrem o mesmo detalhe da categoria. */
        html += "</div>";
        html += '<div class="legend">';
        data.arr.forEach(function(g){
          var pc = data.total>0 ? Math.round(g.total/data.total*100) : 0;
          html += '<button class="leg-row" data-cat="'+esc(g.name)+'">'
            + '<span class="dot" style="background:'+catColor(g.name)+'"></span>'
            + '<span class="nm">'+catIcon(donutMode==="entradas"?"in":"out", g.name)+" "+esc(g.name)+'</span>'
            + '<span class="pc">'+pc+'%</span>'
            + '<span class="vl">'+fmt(g.total)+'</span>'
            + '<span style="color:var(--mut)">'+(donutExpanded===g.name?"▾":"▸")+'</span></button>';
          if(donutExpanded===g.name){
            html += '<div class="sub-list">';
            var lsubs = Object.keys(g.subs).sort(function(a,b){ return g.subs[b]-g.subs[a]; });
            if(lsubs.length===1 && lsubs[0]==="—") html += '<div class="sub-row"><span>Sem subcategoria</span><b>'+fmt(g.total)+"</b></div>";
            lsubs.forEach(function(sk){
              if(sk==="—" && lsubs.length>1) return;
              html += '<div class="sub-row"><span>'+esc(sk)+'</span><b>'+fmt(g.subs[sk])+"</b></div>";
            });
            html += '<button class="btn ghost block" style="margin-top:8px" data-catedit="'+esc(g.name)+'" data-cattype="'+(donutMode==="entradas"?"in":"out")+'">Editar categoria</button>';
            html += "</div>";
          }
        });
        html += "</div>";
      }
      /* Limites de gasto por categoria: dentro do mesmo cartão do
         gráfico de despesas — o limite lê os mesmos lançamentos
         do donut, então o gasto da barra bate com o da rosca. */
      if(donutMode==="despesas") html += limitsHTML();
      return html + "</div>";
    }

    /* Economia do mês: cartão logo abaixo de "Gastos e entradas" na
       Início. Usa as MESMAS somas realizadas do mês (monthSums) dos
       cartões Receitas/Despesas/Balanço — não muda nenhum dado nem
       valor, só diz, com todas as letras, se sobrou ou faltou. */
    function economiaHTML(){
      var ms = monthSums();
      var bal = Math.round((ms.inc - ms.out)*100)/100;
      var mes = monthName(curMonthKey()).split(" de ")[0];
      var html = '<div class="card"><h2 style="font-size:19px;margin:0 0 10px;font-weight:800">Economia do mês</h2>';
      if(ms.inc===0 && ms.out===0){
        html += '<div class="empty">Nenhum lançamento realizado neste mês ainda.</div>';
        return html + "</div>";
      }
      if(bal>0){
        var pct = ms.inc>0 ? Math.round(bal/ms.inc*100) : 0;
        html += '<div class="eco-status grn">Você está economizando em '+esc(mes)+'</div>'
          + '<div class="eco-big">'+fmt(bal)+'</div>'
          + '<div class="eco-note">Sobrou de '+fmt(ms.inc)+' recebidos, com '+fmt(ms.out)+' de despesas.</div>';
        if(ms.inc>0){
          html += '<div class="bar-row" style="margin-bottom:2px"><div class="top"><span>Parte da renda que sobrou</span><span><b>'+pct+'%</b></span></div>'
            + '<div class="bar-track"><div class="bar-fill" style="width:'+Math.min(100, Math.max(0, pct))+'%; background:var(--grn)"></div></div></div>';
        }
      } else if(bal<0){
        var faltou = Math.round(-bal*100)/100;
        var pctOut = ms.inc>0 ? Math.round(ms.out/ms.inc*100) : 0;
        html += '<div class="eco-status red">Você não está economizando em '+esc(mes)+'</div>'
          + '<div class="eco-big" style="color:var(--red)">'+fmt(bal)+'</div>'
          + '<div class="eco-note">Faltou '+fmt(faltou)+': despesas de '+fmt(ms.out)+' contra '+fmt(ms.inc)+' recebidos'+(ms.inc>0 ? ' — você gastou '+pctOut+'% do que recebeu.' : '.')+'</div>';
      } else {
        html += '<div class="eco-status">Você empatou em '+esc(mes)+'</div>'
          + '<div class="eco-big">'+fmt(0)+'</div>'
          + '<div class="eco-note">Receitas e despesas realizadas ficaram iguais: '+fmt(ms.inc)+' de cada lado.</div>';
      }
      return html + "</div>";
    }

    /* ================= View: Início ================= */
    function monthSums(){
      var mk = curMonthKey(); var inc=0, out=0; var hojeMS = todayStr();
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado" || t.date>hojeMS) return;
        if(t.type==="in") inc+=t.amount; else if(t.type==="out") out+=t.amount;
      });
      return {inc:Math.round(inc*100)/100, out:Math.round(out*100)/100};
    }
    function viewInicio(){
      var b = balances();
      var disp = Math.round((b.conta + b.dinheiro)*100)/100;
      var patr = Math.round((disp + b.caixinha)*100)/100;
      // patrimônio também soma empréstimos a receber e desconta contas a pagar em aberto
      var receberTotal = 0;
      /* 0.87: dinheiro a receber de VENDAS e SERVIÇOS não é patrimônio
         — só o empréstimo concedido entra aqui. A venda a prazo (e a
         parcelada) é um recebível, não um ativo. */
      S.loans.forEach(function(l){ if(l.status!=="aberto") return; var g = originGroupOf(l.origin); if(g==="vendas" || g==="servicos") return; receberTotal += loanTotal(l); });
      var pagarTotal = 0;
      S.bills.forEach(function(bl){ if(!bl.paid) pagarTotal += (bl.amount - (bl.paidAmount||0)); });
      var patrFull = Math.round((patr + receberTotal - pagarTotal + manualAssetsTotal())*100)/100;
      var ms = monthSums();
      var bal = Math.round((ms.inc - ms.out)*100)/100;
      var od = overdueTotal();
      var html = ""
        + '<div class="saldo-label">Saldo disponível <button class="eye" id="eyeBtn" aria-label="Mostrar ou ocultar valores" title="Mostrar ou ocultar valores" aria-pressed="'+(S.settings.hideValues?"true":"false")+'">'+eyeIconHTML()+"</button></div>"
        + '<div class="saldo-big">'+fmt(disp)+"</div>"
        + '<div class="saldo-line">'+esc(contaLabel())+' <b>'+fmt(b.conta)+'</b> + Dinheiro <b>'+fmt(b.dinheiro)+"</b></div>"
        + '<div class="patr-line"><span>'+accIcon("caixinha")+' Caixinha <b>'+fmt(b.caixinha)+'</b></span><span>Patrimônio <b>'+fmt(patrFull)+"</b></span></div>";
      if(od>0) html += '<button class="vencidos" id="vencBtn">🔴 Vencidos '+fmt(od)+"</button>";
      var over = limitsOver();
      if(over.length) html += '<button class="vencidos" id="limitBtn">⚠️ Limite estourado: '+over.map(function(o){ return esc(o.name); }).join(", ")+"</button>";
      html += goalLineHTML();
      /* Celular: abaixo do saldo fica só o texto pequeno do último
         salvamento. O botão Salvar do celular fica no cabeçalho, na
         fileira das abas, abaixo da engrenagem (CSS .save-tab). */
      html += '<div class="save-status-mobile"><div class="save-status" aria-live="polite"></div></div>';
      html += '<div class="mini3">'
        + '<div class="mini"><div class="t">Receitas</div><div class="v grn">'+fmt(ms.inc)+'</div></div>'
        + '<div class="mini"><div class="t">Despesas</div><div class="v red">'+fmt(ms.out)+'</div></div>'
        + '<div class="mini"><div class="t">Balanço</div><div class="v '+(bal>=0?"grn":"red")+'">'+fmt(bal)+'</div></div>'
        + "</div>";
      /* 0.92 (decisão do dono): na tela inicial fica SÓ o botão "Lançar" —
         ele abre direto o formulário "Lançar saldo" (o mesmo lugar de
         + → "Lançar saldo"). */
      html += '<div class="btnrow" style="margin-top:2px">'
        + '<button class="btn org" id="goLancar" style="flex:1">Lançar</button></div>';
      html += donutHTML();
      html += economiaHTML();
      return html;
    }

    /* ================= View: Extrato ================= */
    function txRow(t){
      var isTr = t.type==="transfer";
      var icon = isTr ? thIcon("misc", "transfer", "🔁") : catIcon(t.type, t.category);
      var bg = isTr ? "var(--chip)" : catColor(t.category)+"33";
      var valHtml, sign="";
      if(isTr) valHtml = '<span class="tx-val">'+fmt(t.amount)+"</span>";
      else if(t.type==="in") valHtml = '<span class="tx-val" style="color:var(--grn)">+ '+fmt(t.amount)+"</span>";
      else valHtml = '<span class="tx-val" style="color:var(--red)">− '+fmt(t.amount)+"</span>";
      var meta = "";
      if(isTr) meta = accName(t.account)+" → "+accName(t.toAccount);
      else meta = esc(t.category)+(t.subcategory?" · "+esc(t.subcategory):"")+" · "+accName(t.account);
      if(t.time) meta = t.time+" · "+meta;
      var tags = "";
      if(t.status==="previsto") tags += '<span class="tag">Previsto</span>';
      if(t.kind==="loan_out") tags += '<span class="tag">Empréstimo</span>';
      if(t.kind==="loan_in") tags += '<span class="tag">Recebimento</span>';
      if(t.kind==="bill_pay") tags += '<span class="tag">Conta paga</span>';
      if(t.kind==="deposito") tags += '<span class="tag">Depósito</span>';
      if(t.kind==="caixinha_rend") tags += '<span class="tag">Rendimento</span>';
      return '<button class="tx" data-tx="'+t.id+'"><span class="tx-ic" style="background:'+bg+'">'+icon+'</span>'
        + '<span class="tx-main"><span class="tx-nm"><span class="tx-nm-t">'+esc(t.desc)+'</span>'+tags+'</span><span class="tx-meta" style="display:block">'+meta+'</span></span>'
        + valHtml + "</button>";
    }
    /* 0.92: recebíveis sem lançamento — a venda única a prazo e o
       empréstimo de parcela única não geram lançamento previsto
       (só a venda parcelada gera um por parcela), então o Extrato
       não os mostrava e divergia do Histórico do cliente. Estas
       linhas virtuais são SÓ leitura (não entram em S.txs, não
       mudam saldo, Projeção nem totais): reproduzem no Extrato os
       mesmos recebíveis do Histórico, com a mesma regra de resto
       (total − já recebido) e a mesma conta planejada. O id
       "virt:<id da dívida>" identifica a linha; tocar nela abre o
       perfil do cliente (ver openTxRow). */
    function extratoVirtualRows(){
      var rows = [];
      S.loans.forEach(function(l){
        if(l.status!=="aberto") return;
        if((l.installments||0)>1){
          /* Parcelada: parcelas previstas ja sao linhas reais; so a
             sobra (juros acumulados ate as parcelas) vira linha. */
          var sobra = loanInstallmentLeftover(l);
          if(sobra.amount<=0.005) return;
          var cP = clientById(l.clientId);
          rows.push({id:"virt:"+l.id, type:"in", kind:"loan_in",
            desc:"Juros restantes · "+(cP?cP.name:"Cliente"), amount:sobra.amount,
            category:"Recebimento de dívida", subcategory:"", account:loanReceiveAccount(l),
            date:sobra.date, time:"10:00", status:"previsto", loanId:l.id,
            splitInterest:sobra.amount, splitPrincipal:0, created:0, virt:true});
          return;
        }
        var rem = loanRemaining(l);
        if(rem<=0.005) return;
        var c = clientById(l.clientId);
        var g = originGroupOf(l.origin);
        var nm = c? c.name : "Cliente";
        var desc = g==="servicos" ? "Serviço a prazo · "+nm
          : g==="vendas" ? "Venda a prazo · "+nm
          : g==="emprestimo" ? "Empréstimo · "+nm
          : (l.desc||"A receber")+" · "+nm;
        var cat = g==="servicos" ? "Serviço extra"
          : g==="vendas" ? "Venda de produto"
          : g==="emprestimo" ? "Recebimento de dívida"
          : (l.originLabel||"Recebimento de dívida");
        rows.push({id:"virt:"+l.id, type:"in", kind:"loan_in", desc:desc, amount:rem,
          category:cat, subcategory:"", account:loanReceiveAccount(l),
          date:l.dueDate, time:"10:00", status:"previsto", loanId:l.id,
          splitInterest:0, splitPrincipal:rem, created:0, virt:true});
      });
      return rows;
    }
    /* Lista do Extrato com os filtros da tela (período, tipo, status,
       conta e calendário): a mesma lista que a tela mostra — é ela
       que a exportação usa, para o arquivo bater com a tela. */
    function extratoList(){
      var f = extratoFilter;
      var list = S.txs.concat(extratoVirtualRows()).sort(function(a,b){
        var ka=a.date+" "+(a.time||""); var kb=b.date+" "+(b.time||"");
        return kb<ka?-1:kb>ka?1:(b.created||0)-(a.created||0);
      });
      return list.filter(function(t){
        if(f.type!=="all" && t.type!==f.type) return false;
        if(f.status!=="all" && t.status!==f.status) return false;
        if(f.account!=="all" && t.account!==f.account && t.toAccount!==f.account) return false;
        if(extratoCal){
          if(extratoCal.mode==="mes" && monthKey(t.date)!==extratoCal.month) return false;
          if(extratoCal.mode==="intervalo" && (t.date<extratoCal.start || t.date>extratoCal.end)) return false;
          if(extratoCal.mode==="avulsos" && extratoCal.days.indexOf(t.date)<0) return false;
        } else {
          if(f.period==="mes" && monthKey(t.date)!==curMonthKey()) return false;
          if(f.period==="passado" && monthKey(t.date)>=curMonthKey()) return false;
          if(f.period==="futuro" && t.date<=todayStr()) return false;
        }
        return true;
      });
    }
    function viewExtrato(){
      var f = extratoFilter;
      var list = extratoList();
      var html = '<div class="filters">'
        + '<select id="fPeriod"><option value="mes"'+(f.period==="mes"?" selected":"")+'>Mês atual</option><option value="passado"'+(f.period==="passado"?" selected":"")+'>Meses passados</option><option value="futuro"'+(f.period==="futuro"?" selected":"")+'>Futuros</option><option value="todos"'+(f.period==="todos"?" selected":"")+'>Tudo</option></select>'
        + '<select id="fType"><option value="all"'+(f.type==="all"?" selected":"")+'>Entradas e saídas</option><option value="in"'+(f.type==="in"?" selected":"")+'>Entradas</option><option value="out"'+(f.type==="out"?" selected":"")+'>Saídas</option><option value="transfer"'+(f.type==="transfer"?" selected":"")+'>Transferências</option></select>'
        + '<select id="fStatus"><option value="all"'+(f.status==="all"?" selected":"")+'>Realizado e previsto</option><option value="realizado"'+(f.status==="realizado"?" selected":"")+'>Realizado</option><option value="previsto"'+(f.status==="previsto"?" selected":"")+'>Previsto</option></select>'
        + '<select id="fAccount"><option value="all"'+(f.account==="all"?" selected":"")+'>Todas as contas</option>'
        + ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(f.account===a.id?" selected":"")+">"+accName(a.id)+"</option>"; }).join("")
        + "</select>"
        + '<button class="btn '+(extratoCal?"org":"ghost")+'" id="calBtn" style="min-height:40px;padding:8px 14px;font-size:13.5px">📅 '+(extratoCal? esc(calShort(extratoCal)) : "Calendário")+"</button>"
        + '<button class="btn ghost" id="expBtn" style="min-height:40px;padding:8px 14px;font-size:13.5px">⬇ Exportar</button></div>';
      if(extratoCal){
        html += '<div class="cal-chip"><span class="txt">📅 '+esc(calSummary(extratoCal))+'</span><button id="calClear">Limpar ✕</button></div>';
      }
      if(list.length===0) return html + '<div class="card"><div class="empty">'+(extratoCal? "Nenhum lançamento nos dias selecionados." : "Nenhum lançamento por aqui ainda.")+"</div></div>";
      var lastDay = "";
      html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
      list.forEach(function(t){
        if(t.date!==lastDay){ lastDay=t.date; html += '<div class="day-lbl"><span>'+dstr(t.date)+'</span></div>'; }
        html += txRow(t);
      });
      return html + "</div>";
    }

    /* ================= Exportar o Extrato =================
       Como Inter/Minhas Finanças: um botão no Extrato exporta a
       lista que está na tela (com os filtros aplicados) em CSV
       (abre no Excel) ou em PDF (impressão). Nada muda nos dados. */
    function extratoCSV(list){
      function q(s){ var v=String(s==null?"":s); if(/^[=+\-@\t\r]/.test(v)) v="'"+v; return '"'+v.replace(/"/g,'""')+'"'; }
      var lines = ["Data;Descrição;Categoria;Subcategoria;Conta;Tipo;Valor (R$);Status"];
      list.forEach(function(t){
        var tipo = t.type==="in"? "Entrada" : t.type==="out"? "Saída" : "Transferência";
        var conta = t.type==="transfer"? accName(t.account)+" → "+accName(t.toAccount) : accName(t.account);
        lines.push([dstr(t.date), t.desc, t.category||"", t.subcategory||"", conta, tipo, String(Math.round(t.amount*100)/100).replace(".",","), t.status==="previsto"? "Previsto":"Realizado"].map(q).join(";"));
      });
      return "\ufeff" + lines.join("\r\n");
    }
    function extratoPrintHTML(list){
      var totIn = 0, totOut = 0;
      list.forEach(function(t){ if(t.type==="in") totIn += t.amount; else if(t.type==="out") totOut += t.amount; });
      var rows = list.map(function(t){
        var tipo = t.type==="in"? "Entrada" : t.type==="out"? "Saída" : "Transferência";
        var val = (t.type==="in"? "+ " : t.type==="out"? "− " : "") + fmt(t.amount);
        return '<tr><td>'+dstr(t.date)+'</td><td>'+esc(t.desc)+'</td><td>'+esc(t.category||"")+'</td><td>'+esc(t.account? accName(t.account) : "")+'</td><td>'+tipo+'</td><td style="text-align:right">'+val+'</td></tr>';
      }).join("");
      return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Extrato — Your DC</title>'
        + '<style>body{font-family:Arial,sans-serif;color:#111;margin:24px}h1{font-size:18px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border-bottom:1px solid #ccc;padding:6px 4px;text-align:left}th{background:#eee}.tot{margin:12px 0;font-size:13px}</style></head><body>'
        + '<h1>Extrato — Your DC</h1><div class="tot">Entradas: '+fmt(totIn)+' · Saídas: '+fmt(totOut)+' · Balanço: '+fmt(Math.round((totIn-totOut)*100)/100)+'</div>'
        + '<table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Conta</th><th>Tipo</th><th style="text-align:right">Valor</th></tr></thead><tbody>'+rows+'</tbody></table>'
        + '<p style="font-size:11px;color:#666">Gerado em '+dstr(todayStr())+' · Your DC</p></body></html>';
    }
    function downloadTextFile(name, content, mime){
      try{
        var blob = new Blob([content], {type:mime});
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function(){ document.body.removeChild(a); try{ URL.revokeObjectURL(url); }catch(e){} }, 500);
      }catch(e){
        /* Sem Blob/URL (navegador antigo): data URI resolve. */
        var a2 = document.createElement("a");
        a2.href = "data:"+mime+";charset=utf-8,"+encodeURIComponent(content);
        a2.download = name; document.body.appendChild(a2); a2.click();
        setTimeout(function(){ document.body.removeChild(a2); }, 500);
      }
    }
    function openExportSheet(){
      var list = extratoList();
      if(!list.length){ toast("Nada para exportar com estes filtros."); return; }
      var stamp = todayStr();
      openSheet(sheetHead("Exportar extrato")
        + '<div class="kv"><span class="k">Lançamentos</span><span class="v">'+list.length+'</span></div>'
        + '<div class="btnrow"><button class="btn org block" id="expCSV">CSV (Excel)</button></div>'
        + '<div class="btnrow"><button class="btn block" id="expPDF">PDF</button></div>');
      document.getElementById("expCSV").addEventListener("click", function(){
        downloadTextFile("extrato-yourdc-"+stamp+".csv", extratoCSV(list), "text/csv");
        closeSheet(); toast("Extrato exportado em CSV.");
      });
      document.getElementById("expPDF").addEventListener("click", function(){
        var html = extratoPrintHTML(list);
        var w = null;
        try{ w = window.open("", "_blank"); }catch(e){ w = null; }
        if(!w){ toast("O navegador bloqueou a janela do PDF. Libere pop-ups e tente de novo."); return; }
        w.document.write(html); w.document.close(); w.focus();
        try{ w.print(); }catch(e){}
        closeSheet();
      });
    }

    /* ================= Filtro de calendário do Extrato ================= */
    function capStr(s){ return s ? s.charAt(0).toUpperCase()+s.slice(1) : s; }
    function dshort(iso){ if(!iso) return ""; var p=iso.split("-"); return p[2]+"/"+p[1]+"/"+p[0].slice(2); }
    function calShort(cal){
      if(cal.mode==="mes") return capStr(monthName(cal.month));
      if(cal.mode==="intervalo") return dshort(cal.start)+" a "+dshort(cal.end);
      return cal.days.length+(cal.days.length===1?" dia":" dias");
    }
    function calSummary(cal){
      if(cal.mode==="mes") return "Mês inteiro: "+monthName(cal.month);
      if(cal.mode==="intervalo") return "De "+dstr(cal.start)+" até "+dstr(cal.end);
      return "Dias: "+cal.days.map(dshort).join(", ");
    }
    function openCalendarSheet(){
      var now = new Date();
      calTemp = { mode:"mes", viewY:now.getFullYear(), viewM:now.getMonth(),
        month:curMonthKey(), start:null, end:null, days:{} };
      if(extratoCal){
        calTemp.mode = extratoCal.mode;
        var anchor = null;
        if(extratoCal.mode==="mes"){ calTemp.month = extratoCal.month; anchor = extratoCal.month+"-01"; }
        if(extratoCal.mode==="intervalo"){ calTemp.start = extratoCal.start; calTemp.end = extratoCal.end; anchor = extratoCal.start; }
        if(extratoCal.mode==="avulsos"){
          extratoCal.days.forEach(function(d){ calTemp.days[d]=true; });
          anchor = extratoCal.days.length? extratoCal.days[0] : null;
        }
        if(anchor){ var p = anchor.split("-"); calTemp.viewY = parseInt(p[0],10); calTemp.viewM = parseInt(p[1],10)-1; }
      }
      openSheet(calSheetHTML());
      bindCalSheet();
    }
    function calViewKey(){ return calTemp.viewY+"-"+pad(calTemp.viewM+1); }
    function calDayClass(ds){
      var cls = "cal-day";
      if(calTemp.mode==="mes" && monthKey(ds)===calTemp.month) cls += " inrange";
      if(calTemp.mode==="intervalo"){
        if(ds===calTemp.start || ds===calTemp.end) cls += " sel";
        else if(calTemp.start && calTemp.end && ds>calTemp.start && ds<calTemp.end) cls += " inrange";
      }
      if(calTemp.mode==="avulsos" && calTemp.days[ds]) cls += " sel";
      if(ds===todayStr()) cls += " today";
      return cls;
    }
    function calTempSummary(){
      if(calTemp.mode==="mes") return "Mês inteiro selecionado: "+monthName(calTemp.month)+".";
      if(calTemp.mode==="intervalo"){
        if(!calTemp.start) return "Toque no dia inicial do intervalo.";
        if(!calTemp.end) return "Início em "+dstr(calTemp.start)+". Agora toque no dia final.";
        return "De "+dstr(calTemp.start)+" até "+dstr(calTemp.end)+".";
      }
      var keys = Object.keys(calTemp.days).sort();
      if(!keys.length) return "Nenhum dia selecionado ainda.";
      return keys.length+(keys.length===1?" dia selecionado: ":" dias selecionados: ")+keys.map(dshort).join(", ")+".";
    }
    function calSheetHTML(){
      var hint = calTemp.mode==="mes" ? "Use as setas para trocar de mês — vale o mês inteiro."
        : calTemp.mode==="intervalo" ? "Toque no dia inicial e depois no dia final."
        : "Toque nos dias que quer ver. Toque de novo para desmarcar.";
      var firstDow = new Date(calTemp.viewY, calTemp.viewM, 1).getDay();
      var dim = new Date(calTemp.viewY, calTemp.viewM+1, 0).getDate();
      var grid = "";
      for(var b=0;b<firstDow;b++) grid += '<span class="cal-day blank"></span>';
      for(var d=1; d<=dim; d++){
        var ds = calTemp.viewY+"-"+pad(calTemp.viewM+1)+"-"+pad(d);
        grid += '<button class="'+calDayClass(ds)+'" data-calday="'+ds+'">'+d+"</button>";
      }
      return sheetHead("Filtrar por data")
        + '<div class="cal-modes">'
        + '<button data-calmode="mes" class="'+(calTemp.mode==="mes"?"on":"")+'">Mês inteiro</button>'
        + '<button data-calmode="intervalo" class="'+(calTemp.mode==="intervalo"?"on":"")+'">De A até B</button>'
        + '<button data-calmode="avulsos" class="'+(calTemp.mode==="avulsos"?"on":"")+'">Dias avulsos</button>'
        + "</div>"
        + '<p class="cal-hint">'+hint+"</p>"
        + '<div class="cal-nav"><button id="calPrev" aria-label="Mês anterior">‹</button>'
        + '<span class="ttl">'+esc(monthName(calViewKey()))+'</span>'
        + '<button id="calNext" aria-label="Próximo mês">›</button></div>'
        + '<div class="cal-wd"><span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span></div>'
        + '<div class="cal-grid">'+grid+"</div>"
        + '<div class="cal-summary">'+esc(calTempSummary())+"</div>"
        + '<div class="foot"><button class="btn ghost" id="calLimpar">Limpar</button><button class="btn org" id="calAplicar">Aplicar</button></div>';
    }
    function renderCalSheet(){ sheetEl.innerHTML = calSheetHTML(); bindCalSheet(); }
    function bindCalSheet(){
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-calmode]"), function(el){
        el.addEventListener("click", function(){
          calTemp.mode = el.getAttribute("data-calmode");
          if(calTemp.mode==="mes") calTemp.month = calViewKey();
          renderCalSheet();
        });
      });
      var prev = document.getElementById("calPrev");
      if(prev) prev.addEventListener("click", function(){
        calTemp.viewM--; if(calTemp.viewM<0){ calTemp.viewM=11; calTemp.viewY--; }
        if(calTemp.mode==="mes") calTemp.month = calViewKey();
        renderCalSheet();
      });
      var next = document.getElementById("calNext");
      if(next) next.addEventListener("click", function(){
        calTemp.viewM++; if(calTemp.viewM>11){ calTemp.viewM=0; calTemp.viewY++; }
        if(calTemp.mode==="mes") calTemp.month = calViewKey();
        renderCalSheet();
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-calday]"), function(el){
        el.addEventListener("click", function(){
          var ds = el.getAttribute("data-calday");
          if(calTemp.mode==="mes"){ calTemp.month = monthKey(ds); }
          else if(calTemp.mode==="intervalo"){
            if(!calTemp.start || (calTemp.start && calTemp.end)){ calTemp.start = ds; calTemp.end = null; }
            else if(ds>=calTemp.start){ calTemp.end = ds; }
            else { calTemp.end = calTemp.start; calTemp.start = ds; }
          }
          else {
            if(calTemp.days[ds]) delete calTemp.days[ds]; else calTemp.days[ds] = true;
          }
          renderCalSheet();
        });
      });
      var limpar = document.getElementById("calLimpar");
      if(limpar) limpar.addEventListener("click", function(){
        extratoCal = null; calTemp = null; closeSheet(); render();
        toast("Filtro de data limpo. Mostrando tudo.");
      });
      var aplicar = document.getElementById("calAplicar");
      if(aplicar) aplicar.addEventListener("click", function(){
        if(calTemp.mode==="mes"){ extratoCal = {mode:"mes", month:calTemp.month}; }
        else if(calTemp.mode==="intervalo"){
          if(!calTemp.start){ toast("Toque em um dia para começar o intervalo."); return; }
          extratoCal = {mode:"intervalo", start:calTemp.start, end:calTemp.end||calTemp.start};
        } else {
          var keys = Object.keys(calTemp.days).sort();
          if(!keys.length){ toast("Toque nos dias que quer ver."); return; }
          extratoCal = {mode:"avulsos", days:keys};
        }
        calTemp = null; closeSheet(); render();
      });
    }

    /* ================= View: Receber ================= */
    /* Renda fixa agora é um LANÇAMENTO recorrente no Lançar saldo
       (menu +): a pessoa lança o valor como recorrente mensal
       (categoria Salário, dia 30) e ele fica recorrente automático.
       Não há mais renda no Perfil nem aba Recorrentes — o que segue
       lê o lançamento recorrente, não as Configurações.
       Tipos de renda fixa reconhecidos (os mesmos do antigo Perfil):
       Salário, Pró-labore e Aposentadoria são categorias de entrada;
       Pensão e Mesada são subcategorias de "Fixa mensal". */
    var INCOME_PROFILE_CATS = ["Salário", "Pró-labore", "Aposentadoria"];
    var INCOME_PROFILE_SUBS = ["Pensão", "Mesada", "Aposentadoria", "Pró-labore"];
    function incomeTemplateLabel(t){
      if(t.type!=="in") return null;
      if(INCOME_PROFILE_CATS.indexOf(t.category)>=0) return t.category;
      if(t.category==="Fixa mensal" && INCOME_PROFILE_SUBS.indexOf(t.subcategory)>=0) return t.subcategory;
      return null;
    }
    /* Lançamentos recorrentes de renda fixa (o "modelo" da renda):
       entrada, prevista, com repetição, na categoria do tipo de renda.
       Ordenados pela data — o primeiro é o próximo a vencer. */
    function incomeTemplateTxs(){
      return S.txs.filter(function(t){
        return t.status==="previsto" && t.repeat && t.repeat!=="none" && incomeTemplateLabel(t);
      }).sort(function(a,b){ return a.date<b.date?-1:1; });
    }
    /* IR da aposentadoria — só para a migração única do salário antigo
       (abaixo): aposentado não paga INSS sobre a aposentadoria — só IR,
       e só sobre o que passa do limite de isenção. Quem tem 65 anos ou
       mais tem uma parcela isenta extra do mesmo valor do limite, então
       a isenção dobra. A conta usa a tabela progressiva mensal vigente
       desde maio/2025 sobre a base (bruto − parcela isenta) e, na
       sequência, o redutor da Lei 15.270/2025: em 2026 o IR zera para
       renda de até R$ 5.000,00 e a redução diminui aos poucos até
       R$ 7.350,00. É uma estimativa para chegar ao líquido. */
    var APOS_ISENCAO = 2428.80;
    function calcAposIRRF(gross, over65){
      if(!(gross>0)) return 0;
      var base = gross - (over65? APOS_ISENCAO*2 : APOS_ISENCAO);
      var tax = 0;
      if(base>APOS_ISENCAO){
        if(base<=2826.65) tax = base*0.075 - 182.16;
        else if(base<=3751.05) tax = base*0.15 - 394.16;
        else if(base<=4664.68) tax = base*0.225 - 675.49;
        else tax = base*0.275 - 908.73;
      }
      if(tax<0) tax = 0;
      if(gross<=5000) tax = 0;
      else if(gross<7350) tax = Math.max(0, tax - (978.62 - 0.133145*gross));
      return Math.round(tax*100)/100;
    }
    function incomeDiscounts(st, gross){
      var t = st.incomeType || "salario";
      var d = 0;
      if(t==="salario") d = parseVal(st.salaryINSS);
      else if(t==="prolabore") d = parseVal(st.plINSS) + parseVal(st.plIRRF);
      else if(t==="pensao") d = parseVal(st.pensaoIRRF);
      else if(t==="aposentadoria") d = st.aposAutoIR? calcAposIRRF(gross, !!st.apos65) : parseVal(st.aposIRRF);
      return Math.min(d, gross);
    }
    /* Migração única (0.79): o salário que morava nas Configurações
       (líquido R$ 1.729,59, dia 30) vira um lançamento recorrente de
       salário no Lançar saldo — sem perder o dado e sem duplicar.
       Roda no início de cada render até gravar a marca (depois vira
       um não-faz-nada): se já existe um lançamento recorrente de
       renda fixa, não cria outro; se não há salário cadastrado, não
       cria nada. A data é a próxima ocorrência do dia do salário. */
    var LEGACY_INCOME_LABELS = {salario:"Salário", prolabore:"Pró-labore", pensao:"Pensão", aposentadoria:"Aposentadoria", mesada:"Mesada"};
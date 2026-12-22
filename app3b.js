    function bindClientSearch(scope, opts){
      var inp = scope.querySelector("#lClientSearch");
      var res = scope.querySelector("#lClientResults");
      function drawResults(){
        var q = clientSearchNorm(inp.value).trim();
        var qd = digitsOnly(inp.value);
        var list = S.clients.slice().sort(function(a,b){ return clientSearchNorm(a.name).localeCompare(clientSearchNorm(b.name), "pt-BR"); });
        if(q || qd){
          list = list.filter(function(c){
            if(q && clientSearchNorm(c.name).indexOf(q)>=0) return true;
            if(qd && digitsOnly(c.cpf).indexOf(qd)>=0) return true;
            return false;
          });
        }
        if(!list.length){ res.innerHTML = '<div class="cpick-none">Nenhum cliente encontrado.</div>'; return; }
        res.innerHTML = list.map(function(c){
          return '<button type="button" class="cpick-row" data-cpick="'+c.id+'"><span class="avatar">'+esc(initials(c.name))+'</span>'
            + '<span style="flex:1;min-width:0"><span class="nm">'+esc(c.name)+'</span>'
            + (pickMeta(c)? '<span class="mt">'+esc(pickMeta(c))+'</span>' : "")
            + '</span></button>';
        }).join("");
        Array.prototype.forEach.call(res.querySelectorAll("[data-cpick]"), function(b){
          b.addEventListener("click", function(){ opts.onPick(b.getAttribute("data-cpick")); });
        });
      }
      inp.addEventListener("input", drawResults);
      scope.querySelector("#lClientCancel").addEventListener("click", function(){ opts.onCancel(); });
      scope.querySelector("#lClientAdd").addEventListener("click", function(){ opts.onAdd(); });
      drawResults();
      if(inp.focus) inp.focus();
    }
    /* "Adicionar venda" sem cliente: SÓ a pesquisa primeiro (0.88).
       O dono pediu: nada do formulário antes de escolher para quem é
       a venda. Tocando no cliente, abre o formulário já com ele
       escolhido; o ✕ fecha a busca; "+ Cadastrar cliente" abre o
       cadastro (e o perfil do cliente novo reabre a venda com ele).
       prefOrigin (0.91): quando a busca foi aberta para EMPRESTAR, o
       título já diz "Emprestar dinheiro" e a origem vem
       pré-selecionada no grupo Empréstimo ao escolher o cliente. */
    function openLoanClientSearch(prefOrigin){
      var loanMode = !!(prefOrigin && isAccountId(prefOrigin));
      openSheet(sheetHead(loanMode? "Emprestar dinheiro" : "Adicionar venda") + '<div id="lSearchFirst"></div>', true);
      var box = document.getElementById("lSearchFirst");
      box.innerHTML = clientSearchPanelHTML();
      /* 0.89: na folha "só pesquisa" a lista fica no fluxo (classe
         cpick-static) — a folha cresce com a lista e a linha não fica
         cortada na borda de baixo. */
      var wrap = box.querySelector(".cpick-wrap");
      if(wrap) wrap.classList.add("cpick-static");
      bindClientSearch(box, {
        onPick: function(cid){ closeSheet(); openLoanForm(cid, prefOrigin); },
        onCancel: function(){ closeSheet(); },
        onAdd: function(){ closeSheet(); openClientForm(); }
      });
    }
    /* 0.92: aviso de saldo insuficiente — mostra ANTES de confirmar
       quando uma saída é maior que o saldo da conta de origem. Não
       bloqueia: só avisa que a conta vai ficar negativa. */
    function insufficientWarn(accId, amt){
      var bal = balances()[accId]||0;
      if(!(amt>0) || amt<=bal) return "";
      return "⚠️ Atenção: o valor é maior que o saldo de "+accName(accId)+" ("+fmtPlain(bal)+") — a conta vai ficar negativa ("+fmtPlain(Math.round((bal-amt)*100)/100)+").";
    }
    function openLoanForm(prefClient, prefOrigin){
      /* Cliente da venda: vindo do perfil do cliente (botão
         "Adicionar venda" dele), o cliente já entra escolhido — é o
         ÚNICO caminho com nome automático. De qualquer outro lugar
         (botão "Adicionar venda" da aba Clientes), ninguém vem
         escolhido: a pessoa PROCURA o cliente por nome ou CPF e toca
         nele para escolher; sem escolher, o Salvar não grava. */
      var selClientId = (prefClient && clientById(prefClient))? prefClient : null;
      /* Sem cliente escolhido, a venda abre SÓ na pesquisa (0.88):
         o formulário completo só aparece depois de tocar no cliente.
         O cadastro de cliente NÃO abre sozinho (regra da 0.86). */
      if(!selClientId){ openLoanClientSearch(prefOrigin); return; }
      /* Se o cliente tem uma origem guardada no cadastro, ela já vem
         selecionada aqui; senão, o formulário abre no grupo Vendas,
         na origem genérica "Venda", com o botão "A prazo" marcado —
         o principal agora é a venda, e o Empréstimo fica como última
         opção da lista de origens. */
      var prefClientObj = prefClient? clientById(prefClient) : null;
      /* 0.91: aberto para EMPRESTAR, a origem já vem no grupo
         Empréstimo (a conta de onde o dinheiro sai). */
      var defOrigin = (prefOrigin && isOriginId(prefOrigin))? prefOrigin
        : (prefClientObj && isOriginId(prefClientObj.origin))? prefClientObj.origin : "venda_geral";
      var loanMode = isAccountId(defOrigin);
      openSheet(sheetHead(loanMode? "Emprestar dinheiro" : "Adicionar venda")
        + '<div class="field"><label>Cliente</label><div id="lClientPick"></div></div>'
        + '<div class="field"><label>Descrição</label><input id="lDesc" type="text" maxlength="500" placeholder="'+(loanMode? "Ex.: Empréstimo" : "Ex.: Venda a prazo")+'"></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="lVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="row2" id="lDateRow"><div class="field"><label>Data da venda</label><input id="lDate" type="date" value="'+todayStr()+'"></div>'
        + '<div class="field" id="lDueWrap"><label>Vencimento</label><div class="due-wrap"><input id="lDue" type="text" inputmode="numeric" placeholder="dd/mm/aaaa" value="'+dstr(addMonths(todayStr(),1))+'"><button type="button" class="due-cal" id="lDueCal" aria-label="Abrir calendário do vencimento"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button><input id="lDuePick" type="date" class="due-pick" tabindex="-1" aria-hidden="true"></div></div></div>'
        /* Parcelas (0.87): só na venda a prazo — é aqui que a pessoa
           diz em quantas vezes vai receber. À vista não parcela. */
        + '<div class="field" id="lParcWrap" style="display:none"><label>Parcelas</label><input id="lParc" type="number" min="1" max="48" value="1"><div class="hint-val" id="lParcHint"></div></div>'
        + '<div class="switch-row" id="lJurosRow"><span>Tem juros</span><span class="switch"><input type="checkbox" id="lHasRate"><span class="tr"></span></span></div>'
        + '<div class="field" id="lRateWrap" style="display:none"><label>Juros mensal desta venda (%)</label><input id="lRate" type="text" inputmode="decimal" placeholder="Ex.: 10"><div class="hint-val" id="lPreview"></div></div>'
        + originFieldHTML("lFrom", defOrigin, "Origem da venda")
        /* 1.3.10: Novo empréstimo / Cadastrar débito só aparecem
           dentro do formulário, quando a origem é Empréstimo. */
        + '<div class="field" id="lLoanKindWrap" style="display:none"><div class="radio-cards" id="lLoanKinds" style="grid-template-columns:1fr 1fr"><label data-k="novo"><input type="radio" name="lLoanKind" value="novo" checked>Novo empréstimo</label><label data-k="debito"><input type="radio" name="lLoanKind" value="debito">Cadastrar débito</label></div></div>'
        + '<div class="field" id="lPayWrap" style="display:none"><label id="lPayLabel">Foi recebido à vista ou a prazo?</label><div class="radio-cards" id="lPayModes" style="grid-template-columns:1fr 1fr"><label data-p="avista"><input type="radio">À vista</label><label data-p="aprazo"><input type="radio">A prazo</label></div></div>'
        + '<div class="field" id="lDestWrap" style="display:none"><label>Forma de pagamento</label><select id="lDest">'+accOptionsPixDinheiro("conta")+'</select></div>'
        + '<div class="field" id="lItemWrap" style="display:none"><label id="lItemLabel">O que foi vendido</label><input id="lItem" type="text" maxlength="500" placeholder="Ex.: Camisas, Saias"></div>'
        + '<div class="field" id="lSvcDescWrap" style="display:none"><label>Descrição do serviço prestado</label><textarea id="lSvcDesc" rows="2" maxlength="500" placeholder="Descreva o que foi feito"></textarea></div>'
        + '<div class="impact" id="lImpact"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="lSave">Salvar</button></div>', true);
      /* ---- Seletor de cliente: botão "Procurar clientes" ----
         O formulário só abre com o cliente já escolhido (0.88: sem
         cliente, a venda abre na folha "só pesquisa"). Aqui dentro,
         o botão "Procurar clientes" só aparece depois de "Trocar":
         tocando nele, a busca abre por cima do formulário — a lista
         flutua sobre os campos e rola dentro dela mesma, sem descer
         Descrição, Valor e datas. A busca é a mesma da aba Clientes
         (nome sem diferenciar acento/maiúsculas, CPF só pelos
         números). Tocando no cliente, a busca fecha e o cartão dele
         aparece no lugar do botão, com "Trocar" para procurar outro.
         Nada disso mexe em dado nenhum: só define para quem a
         venda vai. */
      var pickBox = document.getElementById("lClientPick");
      var pickOpen = false;
      function renderClientPick(){
        var sel = selClientId? clientById(selClientId) : null;
        if(sel){
          pickOpen = false;
          pickBox.innerHTML = '<div class="cpick-sel"><span class="avatar">'+esc(initials(sel.name))+'</span>'
            + '<span style="flex:1;min-width:0"><span class="nm">'+esc(sel.name)+'</span>'
            + (pickMeta(sel)? '<span class="mt">'+esc(pickMeta(sel))+'</span>' : "")
            + '</span><button type="button" class="cpick-change" id="lClientChange">Trocar</button></div>';
          document.getElementById("lClientChange").addEventListener("click", function(){
            selClientId = null; pickOpen = true; renderClientPick();
            var inp = document.getElementById("lClientSearch"); if(inp) inp.focus();
          });
          return;
        }
        if(!pickOpen){
          pickBox.innerHTML = '<button type="button" class="cpick-open" id="lClientOpen">'+SEARCH_SVG+'<span>Procurar clientes</span></button>';
          document.getElementById("lClientOpen").addEventListener("click", function(){
            pickOpen = true; renderClientPick();
            var inp = document.getElementById("lClientSearch"); if(inp) inp.focus();
          });
          return;
        }
        /* Mesma busca da folha "só pesquisa" (0.88): o botão
           "+ Cadastrar cliente" fica dentro do wrap, antes da
           lista — a lista absoluta não cobre ele. */
        pickBox.innerHTML = clientSearchPanelHTML();
        bindClientSearch(pickBox, {
          onPick: function(cid){ selClientId = cid; renderClientPick(); },
          onCancel: function(){ pickOpen = false; renderClientPick(); },
          onAdd: function(){ closeSheet(); openClientForm(); }
        });
      }
      renderClientPick();
      /* Pagamento nas origens de Vendas e Serviços: o formulário
         pergunta direto nos botões — à vista (Pix ou Dinheiro,
         entrando na hora) ou a prazo (fica a receber, com a opção
         "Tem juros" e a data de vencimento). Vale para todas as
         origens dos dois grupos: a genérica "Venda", as prontas de
         Serviços, as personalizadas (Camisas, Saias...) e as criadas
         pela pessoa. */
      var payMode = "aprazo";
      var loanKind = "novo"; /* 1.3.10: novo debita; debito não debita */
      /* Quem decide à vista ou a prazo são os botões "À vista" /
         "A prazo" (payMode), nos grupos Vendas e Serviços — nenhum
         seletor decide isso. Os ramos "venda"/"fiado" abaixo são só
         uma trava de segurança para ids antigos, que não aparecem
         mais no seletor de Vendas. */
      function effPayMode(from){
        var g = (from && from!=="__new__")? originGroupOf(from) : "";
        if(g==="vendas" || g==="servicos") return payMode;
        if(from==="venda") return "avista";
        if(from==="fiado") return "aprazo";
        return payMode;
      }
      function preview(){
        var amt = parseVal(fieldVal("lVal")); var r = parseVal(fieldVal("lRate"));
        var el = document.getElementById("lPreview");
        if(amt>0 && r>0 && document.getElementById("lHasRate").checked) el.textContent = "Juros do 1º ciclo: "+fmtPlain(Math.round(amt*r)/100)+" · Total: "+fmtPlain(Math.round(amt*(100+r))/100);
        else el.textContent = "";
        /* Prévia da origem, com a regra de cada tipo:
           - Empréstimo (origem é uma conta): o valor sai da conta na
             hora e vira UMA saída no extrato do mês da dívida — nos
             meses seguintes ela não se repete; o que entra depois são
             só os recebimentos.
           - Vendas e Serviços À VISTA: o valor ENTRA na hora pela
             forma escolhida em "Forma de pagamento" — Pix cai na
             Conta Corrente, Dinheiro cai em Dinheiro — e já nasce
             quitado: nada fica para receber.
           - Vendas e Serviços A PRAZO (botão "A prazo" marcado):
             não entra dinheiro agora — o valor, com o que foi
             vendido ou qual serviço foi feito, fica como a receber
             na projeção futura, até o vencimento.
           - Outras origens: nenhum dinheiro sai de conta nenhuma;
             fica só a dívida para receber. */
        var imp = document.getElementById("lImpact");
        var from = fieldVal("lFrom");
        var grp = (from && from!=="__new__")? originGroupOf(from) : "";
        var isVS = grp==="vendas" || grp==="servicos";
        var pm = effPayMode(from);
        var payWrap = document.getElementById("lPayWrap");
        var destWrap = document.getElementById("lDestWrap");
        var itemWrap = document.getElementById("lItemWrap");
        /* Os botões à vista/a prazo aparecem em TODAS as origens de
           Vendas e Serviços: é neles que a pessoa toca direto, sem
           abrir seletor nenhum para escolher a forma. */
        if(payWrap) payWrap.style.display = isVS? "block" : "none";
        if(destWrap) destWrap.style.display = (isVS && pm==="avista")? "block" : "none";
        /* Venda À VISTA já nasce quitada: "Tem juros" e "Vencimento"
           não fazem sentido e somem do formulário (a Data da venda
           ocupa a fileira inteira). Na venda A PRAZO os dois voltam:
           é ali que a pessoa diz se tem juros ou não e escolhe a
           data de vencimento. Nos demais grupos, os dois campos
           continuam sempre visíveis, como sempre foram. */
        var hideJR = (grp==="vendas" && pm==="avista");
        var jurosRow = document.getElementById("lJurosRow");
        var rateWrap = document.getElementById("lRateWrap");
        var dueWrap = document.getElementById("lDueWrap");
        var dateRow = document.getElementById("lDateRow");
        if(jurosRow) jurosRow.style.display = hideJR? "none" : "flex";
        if(rateWrap) rateWrap.style.display = (!hideJR && document.getElementById("lHasRate").checked)? "block" : "none";
        if(dueWrap) dueWrap.style.display = hideJR? "none" : "";
        if(dateRow) dateRow.style.gridTemplateColumns = hideJR? "1fr" : "";
        /* Parcelas (0.87): só em Vendas/Serviços a prazo. O vencimento
           escolhido é o da 1ª parcela; as seguintes vencem um mês
           depois cada uma. */
        var parcWrap = document.getElementById("lParcWrap");
        var showParc = (isVS && pm==="aprazo");
        if(parcWrap) parcWrap.style.display = showParc? "block" : "none";
        var nP = showParc? Math.min(48, Math.max(1, parseInt(fieldVal("lParc"),10)||1)) : 1;
        var parcHint = document.getElementById("lParcHint");
        if(parcHint){
          if(showParc && amt>0 && nP>1){
            var centsP = Math.round(amt*100);
            var perP = Math.floor(centsP/nP)/100;
            parcHint.textContent = nP+" × "+fmtPlain(perP)+" (a última parcela ajusta os centavos)";
          } else parcHint.textContent = "";
        }
        if(itemWrap){
          /* Campo que discrimina a origem: em Vendas, "O que foi
             vendido"; em Serviços, "Qual serviço foi prestado?" —
             é ele que diz o que foi vendido/feito (Camisas, Saias,
             Frete...), em vez de ficar só "venda" ou "serviço". */
          itemWrap.style.display = isVS? "block" : "none";
          var itemLbl = document.getElementById("lItemLabel");
          var itemInp = document.getElementById("lItem");
          if(grp==="servicos"){ if(itemLbl) itemLbl.textContent = "Qual serviço foi prestado?"; if(itemInp) itemInp.placeholder = "Ex.: Frete, Manutenção"; }
          else { if(itemLbl) itemLbl.textContent = "O que foi vendido"; if(itemInp) itemInp.placeholder = "Ex.: Camisas, Saias"; }
        }
        /* Descrição do serviço prestado: campo próprio do grupo
           Serviços, para descrever o que foi feito além de dizer
           qual serviço foi (o campo de cima). */
        var loanKindWrap = document.getElementById("lLoanKindWrap");
        var isLoan = grp==="emprestimo";
        if(loanKindWrap) loanKindWrap.style.display = isLoan? "block" : "none";
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#lLoanKinds label"), function(lb){
          var on = lb.getAttribute("data-k")===loanKind;
          lb.classList.toggle("sel", on);
          var rd = lb.querySelector("input[type=radio]"); if(rd) rd.checked = on;
        });
        /* Cadastrar débito: dinheiro já saiu antes, conta de origem
           não se aplica — esconde o seletor de conta. */
        var fromSel = document.getElementById("lFrom");
        if(fromSel) fromSel.style.display = (isLoan && loanKind==="debito")? "none" : "";
        var fromLbl = document.getElementById("lFromLabel");
        if(fromLbl && isLoan) fromLbl.textContent = loanKind==="debito"? "Origem da venda" : "De onde saiu o dinheiro";
        var svcDescWrap = document.getElementById("lSvcDescWrap");
        if(svcDescWrap) svcDescWrap.style.display = (grp==="servicos")? "block" : "none";
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#lPayModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-p")===pm);
        });
        if(amt>0 && from!=="__new__"){
          var dt = fieldVal("lDate")||todayStr();
          imp.className = "impact show";
          if(isAccountId(from) && loanKind==="debito"){
            imp.innerHTML = "Cadastrar débito: <b>não sai dinheiro agora</b> — os saldos não mudam e não entra saída no extrato. Fica só o débito de <b>"+fmtPlain(amt)+"</b> para receber.";
          } else if(isAccountId(from)){
            var bal = balances()[from]||0;
            imp.innerHTML = "Sai de <b>"+accName(from)+"</b>: <b>"+fmtPlain(bal)+" → "+fmtPlain(Math.round((bal-amt)*100)/100)+"</b><br>Entra como <b>saída no extrato de "+esc(monthName(monthKey(dt)))+"</b> — só nesse mês, não se repete nos seguintes.";
            /* 0.92: aviso de saldo insuficiente — não bloqueia, só avisa. */
            if(amt>bal) imp.innerHTML += "<br>"+insufficientWarn(from, amt);
          } else if(isVS && pm==="avista"){
            var dest = fieldVal("lDest")||"conta";
            var balD = balances()[dest]||0;
            var payName = dest==="dinheiro"? "Dinheiro" : "Pix";
            imp.innerHTML = "À vista ("+payName+"): o valor <b>entra na hora</b> em <b>"+accName(dest)+"</b>: <b>"+fmtPlain(balD)+" → "+fmtPlain(Math.round((balD+amt)*100)/100)+"</b><br>Entra como <b>entrada no extrato de "+esc(monthName(monthKey(dt)))+"</b> e já nasce <b>quitado</b> — nada fica para receber.";
          } else if(isVS){
            if(nP>1){
              var centsI = Math.round(amt*100);
              var perI = Math.floor(centsI/nP)/100;
              imp.innerHTML = "A prazo em <b>"+nP+" parcelas</b> de <b>"+fmtPlain(perI)+"</b>: <b>não entra dinheiro agora</b> — cada parcela cai como <b>a receber na projeção do mês dela</b>.";
            } else {
              imp.innerHTML = "A prazo: <b>não entra dinheiro agora</b> — o valor de <b>"+fmtPlain(amt)+"</b> fica como <b>a receber na projeção futura</b>, para receber até o vencimento.";
            }
          } else {
            imp.innerHTML = "Origem: <b>"+esc(originLabel(from)||"Outra origem")+"</b> — <b>não sai dinheiro de nenhuma conta</b>: os saldos não mudam e não entra saída no extrato. Fica só a dívida de <b>"+fmtPlain(amt)+"</b> para receber.";
          }
        } else { imp.className = "impact"; imp.innerHTML = ""; }
      }
      document.getElementById("lHasRate").addEventListener("change", function(){
        document.getElementById("lRateWrap").style.display = this.checked? "block":"none"; preview();
      });
      document.getElementById("lVal").addEventListener("input", preview);
      document.getElementById("lRate").addEventListener("input", preview);
      document.getElementById("lDest").addEventListener("change", preview);
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#lPayModes label"), function(lb){
        lb.addEventListener("click", function(){ payMode = lb.getAttribute("data-p"); preview(); });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#lLoanKinds label"), function(lb){
        lb.addEventListener("click", function(){ loanKind = lb.getAttribute("data-k"); preview(); });
      });
      bindOriginField("lFrom", preview);
      document.getElementById("lDate").addEventListener("change", preview);
      document.getElementById("lParc").addEventListener("input", preview);
      /* 0.91: máscara dd/mm/aaaa no Vencimento — a pessoa digita só
         os números e as barras entram sozinhas. */
      var dueEl = document.getElementById("lDue");
      if(dueEl) dueEl.addEventListener("input", function(){
        var dig = dueEl.value.replace(/\D/g,"").slice(0,8);
        var out = dig;
        if(dig.length>4) out = dig.slice(0,2)+"/"+dig.slice(2,4)+"/"+dig.slice(4);
        else if(dig.length>2) out = dig.slice(0,2)+"/"+dig.slice(2);
        dueEl.value = out;
      });
      bindDueCalendar("lDue","lDueCal","lDuePick");
      preview();
      document.getElementById("lSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("lVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        var cid = selClientId; var client = cid? clientById(cid) : null;
        if(!client){ toast("Toque em “Procurar clientes”, busque pelo nome ou CPF e toque no cliente para escolher."); return; }
        var hasRate = document.getElementById("lHasRate").checked;
        var rate = hasRate? clampRate(fieldVal("lRate")) : 0;
        var start = fieldVal("lDate")||todayStr();
        var origin = fieldVal("lFrom");
        if(origin==="__new__"){ toast("Toque em Adicionar para criar a nova origem, ou escolha uma da lista."); return; }
        var isDebit = originGroupOf(origin)==="emprestimo" && loanKind==="debito";
        var fromAcc = (isAccountId(origin) && !isDebit)? origin : null;
        /* Em Vendas e Serviços, o campo de discriminação (o que foi
           vendido / qual serviço foi prestado) vira a descrição da
           dívida quando preenchido — é ele que diz do que se trata. */
        var sGrp = originGroupOf(origin);
        var sIsVS = sGrp==="vendas" || sGrp==="servicos";
        var sItem = sIsVS? fieldVal("lItem").trim().slice(0,500) : "";
        /* Descrição do serviço prestado (só Serviços): entra junto na
           descrição da dívida, depois de qual serviço foi. */
        var sSvcDesc = sGrp==="servicos"? fieldVal("lSvcDesc").trim().slice(0,500) : "";
        var sDescParts = [];
        if(sItem || fieldVal("lDesc").trim()) sDescParts.push(sItem||fieldVal("lDesc").trim().slice(0,500));
        if(sSvcDesc) sDescParts.push(sSvcDesc);
        /* 0.91: o Vencimento é texto dd/mm/aaaa — converte para ISO.
           0.97 (V17): data digitada inválida NÃO é corrigida em
           silêncio para +1 mês — avisa e não salva. Só o campo vazio
           usa o padrão de sempre (1 mês depois da data). */
        var dueRaw = fieldVal("lDue").trim();
        var dueISO = dueRaw ? parseDateBR(dueRaw) : "";
        if(dueRaw && !dueISO){ toast("Vencimento inválido: use uma data real no formato dd/mm/aaaa."); return; }
        if(!dueISO) dueISO = addMonths(start,1);
        var loan = {id:uid(), clientId:cid, desc:sDescParts.join(" · ").slice(0,500)||(originLabel(origin)||"Empréstimo"), principal:amt, accrued:0,
          rate:rate, startDate:start, cycleStart:start, dueDate:dueISO, status:"aberto",
          origin:isDebit? "outra" : origin, originLabel:isDebit? "Débito" : originLabel(origin), fromAccount:fromAcc};
        S.loans.push(loan);
        /* 0.87 — venda A PRAZO parcelada: cada parcela é um lançamento
           previsto no mês dela (mesmo padrão do parcelamento de
           cartão: total dividido em centavos, a última absorve o que
           sobra). A 1ª parcela vence na data de vencimento escolhida;
           as seguintes, um mês depois cada uma. A projeção lê esses
           lançamentos, então a dívida em si não entra de novo lá (ver
           projSeries). */
        var nParc = (sIsVS && effPayMode(origin)==="aprazo")? Math.min(48, Math.max(1, parseInt(fieldVal("lParc"),10)||1)) : 1;
        if(nParc>1){
          loan.installments = nParc;
          var due0 = dueISO;
          var centsT = Math.round(amt*100);
          var perCents = Math.floor(centsT/nParc);
          for(var k=0;k<nParc;k++){
            var pCents = (k===nParc-1)? centsT - perCents*(nParc-1) : perCents;
            S.txs.push({id:uid(), type:"in", kind:"loan_in", desc:(sGrp==="servicos"? "Serviço a prazo · " : "Venda a prazo · ")+client.name+" — parcela "+(k+1)+"/"+nParc,
              amount:Math.round(pCents)/100, category:(sGrp==="servicos"? "Serviço extra" : "Venda de produto"), subcategory:"", account:"conta",
              date:addMonths(due0,k), time:nowTime(), status:"previsto", loanId:loan.id, splitInterest:0, splitPrincipal:Math.round(pCents)/100, created:Date.now()});
          }
        }
        /* Só dinheiro emprestado gera a saída na conta de origem. Nas
           origens sem dinheiro (serviço, venda a prazo, outra) nenhum
           lançamento é criado: nenhum saldo muda e a dívida fica aberta
           como valor a receber. */
        if(fromAcc){
          S.txs.push({id:uid(), type:"out", kind:"loan_out", desc:"Empréstimo · "+client.name, amount:amt, category:"Empréstimo concedido", subcategory:"", account:fromAcc, date:start, time:nowTime(), status:"realizado", loanId:loan.id, created:Date.now()});
        }
        /* À vista (Vendas e Serviços): o dinheiro entra NA HORA pela
           forma escolhida — Pix na Conta Corrente, Dinheiro em
           Dinheiro. Grava a entrada como um recebimento integral (o
           mesmo formato do Receber: apagar essa entrada depois reabre
           a dívida, como em qualquer recebimento) e já nasce quitado —
           nada fica para receber nem entra na projeção. A prazo, nada
           entra agora: fica aberto como a receber na projeção. */
        var cashSale = sIsVS && effPayMode(origin)==="avista";
        if(cashSale){
          var dest = fieldVal("lDest")||"conta";
          S.txs.push({id:uid(), type:"in", kind:"loan_in", desc:(sGrp==="servicos"? "Serviço à vista · " : "Venda à vista · ")+client.name, amount:amt, category:(sGrp==="servicos"? "Serviço extra" : "Venda de produto"), subcategory:"", account:dest, date:start, time:nowTime(), status:"realizado", loanId:loan.id, splitInterest:0, splitPrincipal:amt, created:Date.now()});
          loan.principal = 0;
          loan.status = "quitado";
        }
        save(); closeSheet(); render(); toast(isDebit? "Débito cadastrado." : fromAcc? "Empréstimo registrado." : (cashSale? (sGrp==="servicos"? "Serviço registrado — o valor já entrou." : "Venda registrada — o valor já entrou.") : (nParc>1? "Venda registrada em "+nParc+" parcelas." : "Venda adicionada.")));
      });
    }


    /* 1.3.9: calendário do vencimento — clicar abre o calendário
       nativo e preenche o campo texto dd/mm/aaaa; digitar continua. */
    function bindDueCalendar(textId, btnId, pickId){
      var t=document.getElementById(textId), b=document.getElementById(btnId), pk=document.getElementById(pickId);
      if(!t||!b||!pk) return;
      b.addEventListener("click", function(){
        var iso=parseDateBR(t.value.trim()); if(iso) pk.value=iso;
        try{ if(pk.showPicker) pk.showPicker(); else pk.click(); }catch(e){ try{pk.click();}catch(e2){} }
      });
      pk.addEventListener("change", function(){ if(pk.value) t.value=dstr(pk.value); });
    }
    function dueFieldHTML(id, label, isoVal){
      return '<div class="field"><label>'+label+'</label><div class="due-wrap"><input id="'+id+'" type="text" inputmode="numeric" placeholder="dd/mm/aaaa" value="'+dstr(isoVal)+'"><button type="button" class="due-cal" id="'+id+'Cal" aria-label="Abrir calendário do vencimento"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></button><input id="'+id+'Pick" type="date" class="due-pick" tabindex="-1" aria-hidden="true"></div></div>';
    }
    function bindDueMask(id){
      var el=document.getElementById(id); if(!el) return;
      el.addEventListener("input", function(){
        var dig=el.value.replace(/\D/g,"").slice(0,8), out=dig;
        if(dig.length>4) out=dig.slice(0,2)+"/"+dig.slice(2,4)+"/"+dig.slice(4);
        else if(dig.length>2) out=dig.slice(0,2)+"/"+dig.slice(2);
        el.value=out;
      });
      bindDueCalendar(id, id+"Cal", id+"Pick");
    }

    /* 1.3.9 — Cadastrar débito: dívida antiga que já existe. Cadastra
       cliente, valor, data que pegou, vencimento e juros SEM debitar
       do saldo (o dinheiro já saiu antes): entra só como a receber. */
    function openDebitForm(prefClient){
      var selClientId=(prefClient && clientById(prefClient))? prefClient : null;
      if(!selClientId){
        openSheet(sheetHead("Cadastrar débito")+'<div id="dSearchFirst"></div>', true);
        var box=document.getElementById("dSearchFirst");
        box.innerHTML=clientSearchPanelHTML();
        var wrap=box.querySelector(".cpick-wrap"); if(wrap) wrap.classList.add("cpick-static");
        bindClientSearch(box,{
          onPick:function(cid){ closeSheet(); openDebitForm(cid); },
          onCancel:function(){ closeSheet(); },
          onAdd:function(){ closeSheet(); openClientForm(); }
        });
        return;
      }
      var sel=clientById(selClientId);
      openSheet(sheetHead("Cadastrar débito")
        + '<div class="field"><label>Cliente</label><div class="cpick-sel"><span class="avatar">'+esc(initials(sel.name))+'</span><span style="flex:1;min-width:0"><span class="nm">'+esc(sel.name)+'</span></span></div></div>'
        + '<div class="field"><label>Descrição</label><input id="dDesc" type="text" maxlength="500" placeholder="Ex.: Empréstimo"></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="dVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="row2"><div class="field"><label>Data que pegou</label><input id="dDate" type="date" value="'+todayStr()+'"></div>'
        + dueFieldHTML("dDue","Vencimento",addMonths(todayStr(),1)) + '</div>'
        + '<div class="switch-row"><span>Tem juros</span><span class="switch"><input type="checkbox" id="dHasRate"><span class="tr"></span></span></div>'
        + '<div class="field" id="dRateWrap" style="display:none"><label>Juros mensal (%)</label><input id="dRate" type="text" inputmode="decimal" placeholder="Ex.: 10"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="dSave">Salvar</button></div>', true);
      bindDueMask("dDue");
      document.getElementById("dHasRate").addEventListener("change", function(){
        document.getElementById("dRateWrap").style.display=this.checked?"block":"none";
      });
      document.getElementById("dSave").addEventListener("click", function(){
        var amt=parseVal(fieldVal("dVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        var start=fieldVal("dDate")||todayStr();
        var dueRaw=fieldVal("dDue").trim();
        var dueISO=dueRaw? parseDateBR(dueRaw) : "";
        if(dueRaw && !dueISO){ toast("Vencimento inválido: use uma data real no formato dd/mm/aaaa."); return; }
        if(!dueISO) dueISO=addMonths(start,1);
        var hasRate=document.getElementById("dHasRate").checked;
        var rate=hasRate? clampRate(fieldVal("dRate")) : 0;
        /* Sem lançamento de saída: saldo não muda, fica só a receber. */
        S.loans.push({id:uid(), clientId:selClientId, desc:fieldVal("dDesc").trim().slice(0,500)||"Débito", principal:amt, accrued:0,
          rate:rate, startDate:start, cycleStart:start, dueDate:dueISO, status:"aberto",
          origin:"outra", originLabel:"Débito", fromAccount:null});
        save(); closeSheet(); render(); toast("Débito cadastrado.");
      });
    }

    /* ---- Conta a pagar ---- */
    function openBillForm(){
      openSheet(sheetHead("Conta a pagar")
        + '<div class="field"><label>Descrição</label><input id="bDesc" type="text" maxlength="500" placeholder="Ex.: Aluguel"></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="bVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="row2"><div class="field"><label>Categoria</label><select id="bCat">'+catOptions("out","Moradia")+'</select></div>'
        + '<div class="field"><label>Vencimento</label><input id="bDue" type="date" value="'+todayStr()+'"></div></div>'
        + '<div class="field"><label>Repetição</label><select id="bRepeat">'
        + NR_REPEATS.map(function(r){ return '<option value="'+r.id+'">'+r.label+"</option>"; }).join("")
        + '</select></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="bSave">Salvar</button></div>');
      document.getElementById("bSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("bVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        S.bills.push({id:uid(), desc:fieldVal("bDesc").trim().slice(0,500)||fieldVal("bCat"), amount:amt, paidAmount:0, category:fieldVal("bCat"), dueDate:fieldVal("bDue")||todayStr(), paid:false, paidDate:null, repeat:fieldVal("bRepeat")||"none"});
        save(); closeSheet(); render(); toast("Conta adicionada.");
      });
    }

    /* 0.87 — consumir as parcelas previstas de uma dívida: quando a
       pessoa recebe parte do principal, as parcelas previstas mais
       antigas somem (ou diminuem) na mesma medida — o que já entrou
       não projeta mais. Só mexe nos lançamentos previstos; a dívida
       em si já foi abatida por quem chamou. */
    function consumePlannedReceipts(loanId, principalAmt){
      var left = Math.round(principalAmt*100)/100;
      if(left<=0) return;
      var planned = S.txs.filter(function(t){ return t.kind==="loan_in" && t.loanId===loanId && t.status==="previsto"; })
        .sort(function(a,b){ return a.date<b.date? -1 : a.date>b.date? 1 : (a.created||0)-(b.created||0); });
      planned.forEach(function(t){
        if(left<=0) return;
        if(t.amount<=left+0.009){ left = Math.round((left-t.amount)*100)/100; S.txs = S.txs.filter(function(x){ return x.id!==t.id; }); }
        else { t.amount = Math.round((t.amount-left)*100)/100; t.splitPrincipal = t.amount; left = 0; }
      });
    }
    /* ---- Receber de cliente ---- */
    function openReceiveSheet(loanIds){
      var loans = loanIds.map(loanById).filter(function(l){ return l && l.status==="aberto"; });
      if(!loans.length) return;
      loans.forEach(refreshLoan);
      var totJ = 0, totP = 0;
      loans.forEach(function(l){ totJ += l.accrued; totP += l.principal; });
      totJ = Math.round(totJ*100)/100; totP = Math.round(totP*100)/100;
      var tot = Math.round((totJ+totP)*100)/100;
      var mode = totJ>0? "juros":"total";
      openSheet(sheetHead("Receber")
        + '<div class="kv"><span class="k">Juros devidos</span><span class="v">'+fmtPlain(totJ)+'</span></div>'
        + '<div class="kv"><span class="k">Principal</span><span class="v">'+fmtPlain(totP)+'</span></div>'
        + '<div class="kv total"><span class="k">Total</span><span class="v">'+fmtPlain(tot)+'</span></div>'
        + '<div class="field" style="margin-top:14px"><label>Quanto recebeu</label><div class="radio-cards" id="rModes">'
        + (totJ>0? '<label data-m="juros"><input type="radio">Só juros</label>' : "")
        + '<label data-m="total"><input type="radio">Total</label>'
        + '<label data-m="outro"><input type="radio">Outro valor</label></div></div>'
        + '<div class="field" id="rValWrap" style="display:none"><label>Valor (R$)</label><input id="rVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="field"><label>Como você recebeu — onde o dinheiro entra</label><select id="rDest">'+accOptionsReceive("conta")+'</select></div>'
        + '<div class="hint-val" id="rSplit" style="font-size:13.5px;color:var(--mut)"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn grn" id="rConfirm">Confirmar</button></div>');
      function chosenAmount(){
        if(mode==="juros") return totJ;
        if(mode==="total") return tot;
        return parseVal(fieldVal("rVal"));
      }
      function syncSplit(){
        var amt = chosenAmount();
        var j = Math.min(amt, totJ); var p = Math.round((amt-j)*100)/100;
        document.getElementById("rSplit").textContent = amt>0? ("Vai abater: juros "+fmtPlain(j)+" · principal "+fmtPlain(p)+" · entra em "+accName(fieldVal("rDest"))) : "";
        document.getElementById("rValWrap").style.display = mode==="outro"? "block":"none";
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#rModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-m")===mode);
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#rModes label"), function(lb){
        lb.addEventListener("click", function(){ mode = lb.getAttribute("data-m"); syncSplit(); });
      });
      document.getElementById("rVal").addEventListener("input", syncSplit);
      document.getElementById("rDest").addEventListener("change", syncSplit);
      syncSplit();
      document.getElementById("rConfirm").addEventListener("click", function(){
        var amt = chosenAmount();
        if(amt<=0){ toast("Escolha um valor para receber."); return; }
        if(amt>tot) amt = tot;
        var rest = amt;
        loans.forEach(function(l){
          if(rest<=0) return;
          var j = Math.min(rest, l.accrued); rest = Math.round((rest-j)*100)/100;
          var p = Math.min(rest, l.principal); rest = Math.round((rest-p)*100)/100;
          if(j+p<=0) return;
          l.accrued = Math.round((l.accrued-j)*100)/100;
          l.principal = Math.round((l.principal-p)*100)/100;
          var c = clientById(l.clientId);
          S.txs.push({id:uid(), type:"in", kind:"loan_in", desc:"Recebimento · "+(c?c.name:"Cliente"), amount:Math.round((j+p)*100)/100,
            category: j>0 && p===0? "Recebimento de juros":"Recebimento de dívida", subcategory:"", account:fieldVal("rDest"),
            date:todayStr(), time:nowTime(), status:"realizado", loanId:l.id, splitInterest:j, splitPrincipal:p, created:Date.now()});
          /* 0.87: o principal recebido consome as parcelas previstas
             desta dívida — o que já entrou não projeta mais. */
          consumePlannedReceipts(l.id, p);
          if(l.principal<=0 && l.accrued<=0){ l.principal=0; l.accrued=0; l.status="quitado"; }
        });
        save(); closeSheet(); render(); toast("Recebimento registrado.");
      });
    }

    /* ---- Pagar conta ---- */
    function openPayBillSheet(bill){
      var rest = Math.round((bill.amount-(bill.paidAmount||0))*100)/100;
      openSheet(sheetHead("Pagar conta")
        + '<div class="kv"><span class="k">'+esc(bill.desc)+'</span><span class="v">'+fmtPlain(rest)+'</span></div>'
        + '<div class="field" style="margin-top:12px"><label>Valor (R$)</label><input id="pVal" type="text" inputmode="decimal" value="'+fmtMoneyInput(rest)+'" placeholder="0,00"></div>'
        + '<div class="field"><label>De onde sai o dinheiro</label><div class="radio-cards" id="pModes">'
        + '<label data-a="conta"><input type="radio">Conta Corrente</label>'
        + '<label data-a="dinheiro"><input type="radio">Dinheiro em mãos</label>'
        + '<label data-a="caixinha"><input type="radio">Caixinha</label></div></div>'
        + '<div class="hint-val" id="pWarn" style="margin:2px 0 0"></div>'
        + '<div class="foot"><button class="btn ghost" id="pNot">Não paguei</button><button class="btn org" id="pConfirm">Paguei</button></div>');
      /* A conta escolhida é de onde o valor sai de verdade: o
         lançamento do pagamento nasce nela, e como os saldos são
         calculados dos lançamentos, o valor desce da conta certa —
         Conta Corrente, Dinheiro em mãos ou Caixinha — e o extrato
         e os gráficos leem esse mesmo lançamento. */
      var payFrom = "conta";
      /* 0.92: aviso de saldo insuficiente antes de confirmar. */
      function pWarnSync(){
        var el = document.getElementById("pWarn"); if(!el) return;
        el.textContent = insufficientWarn(payFrom, parseVal(fieldVal("pVal")));
      }
      function syncPayFrom(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#pModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-a")===payFrom);
        });
        pWarnSync();
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#pModes label"), function(lb){
        lb.addEventListener("click", function(){ payFrom = lb.getAttribute("data-a"); syncPayFrom(); });
      });
      syncPayFrom();
      var pValEl = document.getElementById("pVal");
      if(pValEl) pValEl.addEventListener("input", pWarnSync);
      document.getElementById("pNot").addEventListener("click", closeSheet);
      document.getElementById("pConfirm").addEventListener("click", function(){
        var amt = parseVal(fieldVal("pVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        if(amt>rest) amt = rest;
        bill.paidAmount = Math.round(((bill.paidAmount||0)+amt)*100)/100;
        if(bill.paidAmount>=bill.amount){ bill.paid=true; bill.paidDate=todayStr(); }
        S.txs.push({id:uid(), type:"out", kind:"bill_pay", desc:bill.desc, amount:amt, category:bill.category||"Outros gastos", subcategory:"", account:payFrom, date:todayStr(), time:nowTime(), status:"realizado", billId:bill.id, created:Date.now()});
        save(); closeSheet(); render(); toast("Pagamento registrado.");
      });
    }

    /* ---- Opções de UMA dívida (a partir do perfil do cliente) ----
       Tocar numa dívida do perfil abre esta folha com os detalhes
       dela e o que dá para fazer com ela: Receber (quando aberta),
       Editar dívida e Voltar ao perfil. Nada aqui muda dado nenhum —
       só as ações que a pessoa escolher mudam. */
    function openDebtOptions(loanId){
      var l = loanById(loanId); if(!l) return;
      refreshLoan(l);
      var c = clientById(l.clientId);
      var t0 = todayStr();
      var over = l.status==="aberto" && l.dueDate<t0;
      var quit = l.status==="quitado";
      var daysOver = over? Math.round((Date.parse(t0)-Date.parse(l.dueDate))/86400000) : 0;
      var badge = quit? '<span class="status-badge done">Quitada</span>'
        : over? '<span class="status-badge over">Atrasada'+(daysOver>0? " · há "+daysOver+(daysOver===1? " dia":" dias") : "")+"</span>"
        : '<span class="status-badge okb">Em dia</span>';
      openSheet(sheetHead("Dívida"+(c? " de "+c.name : ""))
        + '<div class="kv"><span class="k">Descrição</span><span class="v">'+esc(l.desc)+'</span></div>'
        + (loanOriginText(l)? '<div class="kv"><span class="k">Origem</span><span class="v">'+esc(loanOriginText(l).replace(/^Origem: /,""))+'</span></div>' : "")
        + '<div class="kv"><span class="k">Principal</span><span class="v">'+fmtPlain(l.principal)+'</span></div>'
        + '<div class="kv"><span class="k">Juros acumulados</span><span class="v">'+fmtPlain(l.accrued||0)+'</span></div>'
        + '<div class="kv total"><span class="k">Total</span><span class="v">'+fmtPlain(loanTotal(l))+'</span></div>'
        + '<div class="kv"><span class="k">Feita em</span><span class="v">'+dstr(l.startDate)+'</span></div>'
        + '<div class="kv"><span class="k">Vencimento</span><span class="v">'+dstr(l.dueDate)+'</span></div>'
        + '<div class="kv"><span class="k">Juros</span><span class="v">'+((l.rate||0)>0? esc(String(l.rate).replace(".",","))+"%/mês" : "Sem juros")+'</span></div>'
        + '<div style="margin-top:10px">'+badge+'</div>'
        + '<div style="margin-top:8px">'
        + (l.status==="aberto"? '<button class="menu-item" id="dOptRecv"><span class="ic">💰</span>Receber</button>' : "")
        + '<button class="menu-item" id="dOptEdit"><span class="ic">✏️</span>Editar dívida</button>'
        + '<button class="menu-item" id="dOptBack"><span class="ic">←</span>Voltar ao perfil</button>'
        + '</div>');
      var rc = document.getElementById("dOptRecv");
      if(rc) rc.addEventListener("click", function(){ openReceiveSheet([l.id]); });
      document.getElementById("dOptEdit").addEventListener("click", function(){ openLoanEditForm(l.id); });
      document.getElementById("dOptBack").addEventListener("click", function(){ openClientProfile(l.clientId); });
    }

    /* ---- Editar UMA dívida (a partir das opções da dívida) ----
       Edita descrição, vencimento e — enquanto a dívida está aberta —
       o principal restante e os juros dela. Se a dívida nasceu de um
       empréstimo (tem lançamento de saída), a diferença do principal
       acompanha aquele lançamento, para o extrato e os saldos
       continuarem batendo com a dívida. Dívida quitada só muda
       descrição e vencimento: valor e juros ficam como estão. */
    function openLoanEditForm(loanId){
      var l = loanById(loanId); if(!l) return;
      refreshLoan(l);
      var quit = l.status==="quitado";
      openSheet(sheetHead("Editar dívida")
        + '<div class="field"><label>Descrição</label><input id="leDesc" type="text" maxlength="500" value="'+esc(l.desc)+'"></div>'
        + (quit
          ? '<div class="kv"><span class="k">Valor</span><span class="v">'+fmtPlain(loanTotal(l))+'</span></div>'
            + '<div class="form-note" style="margin:10px 0">Dívida <b>quitada</b>: o valor e os juros não mudam — só a descrição e o vencimento.</div>'
          : '<div class="field"><label>Valor — principal restante (R$)</label><input id="leVal" type="text" inputmode="decimal" value="'+fmtMoneyInput(l.principal)+'" placeholder="0,00"></div>'
            + '<div class="switch-row"><span>Tem juros</span><span class="switch"><input type="checkbox" id="leHasRate"'+((l.rate||0)>0? " checked":"")+'><span class="tr"></span></span></div>'
            + '<div class="field" id="leRateWrap" style="display:'+((l.rate||0)>0? "block":"none")+'"><label>Juros mensal desta dívida (%)</label><input id="leRate" type="text" inputmode="decimal" value="'+esc(String(l.rate||"").replace(".",","))+'" placeholder="Ex.: 10"></div>')
        + '<div class="field"><label>Vencimento</label><input id="leDue" type="date" value="'+esc(l.dueDate||"")+'"></div>'
        + '<div class="foot"><button class="btn ghost" id="leCancel">Cancelar</button><button class="btn org" id="leSave">Salvar</button></div>', true);
      var hr = document.getElementById("leHasRate");
      if(hr) hr.addEventListener("change", function(){ document.getElementById("leRateWrap").style.display = this.checked? "block":"none"; });
      document.getElementById("leCancel").addEventListener("click", function(){ openDebtOptions(l.id); });
      document.getElementById("leSave").addEventListener("click", function(){
        var desc = fieldVal("leDesc").trim().slice(0,500);
        if(!desc){ toast("Coloque a descrição da dívida."); return; }
        var due = fieldVal("leDue");
        if(!due){ toast("Escolha o vencimento."); return; }
        if(!quit){
          var nv = parseVal(fieldVal("leVal"));
          if(nv<=0){ toast("Coloque um valor maior que zero."); return; }
          var delta = Math.round((nv - l.principal)*100)/100;
          if(delta!==0){
            /* Acompanha a saída do empréstimo (quando existe), para
               extrato e saldos continuarem batendo com a dívida. */
            var outTx = null;
            S.txs.forEach(function(t){ if(t.kind==="loan_out" && t.loanId===l.id) outTx = t; });
            if(outTx && Math.round((outTx.amount+delta)*100)/100 > 0) outTx.amount = Math.round((outTx.amount+delta)*100)/100;
            l.principal = nv;
          }
          l.rate = document.getElementById("leHasRate").checked? clampRate(fieldVal("leRate")) : 0;
        }
        l.desc = desc;
        l.dueDate = due;
        /* 0.87: dívida parcelada editada — as parcelas previstas são
           refeitas com o valor restante e o vencimento novos, na
           quantidade de parcelas que ainda faltam receber (a 1ª vence
           no vencimento novo; as seguintes, um mês depois cada uma).
           Sem isso, a projeção ficaria com as parcelas velhas. */
        if(!quit && (l.installments||0)>1){
          var remParc = S.txs.filter(function(t){ return t.kind==="loan_in" && t.loanId===l.id && t.status==="previsto"; });
          if(remParc.length){
            S.txs = S.txs.filter(function(t){ return !(t.kind==="loan_in" && t.loanId===l.id && t.status==="previsto"); });
            var nE = remParc.length;
            var centsE = Math.round(l.principal*100);
            var perE = Math.floor(centsE/nE);
            var cE = clientById(l.clientId);
            var gE = originGroupOf(l.origin);
            for(var kE=0;kE<nE;kE++){
              var pcE = (kE===nE-1)? centsE - perE*(nE-1) : perE;
              S.txs.push({id:uid(), type:"in", kind:"loan_in", desc:(gE==="servicos"? "Serviço a prazo · " : "Venda a prazo · ")+(cE?cE.name:"Cliente")+" — parcela "+(kE+1)+"/"+nE,
                amount:Math.round(pcE)/100, category:(gE==="servicos"? "Serviço extra" : "Venda de produto"), subcategory:"", account:"conta",
                date:addMonths(due,kE), time:nowTime(), status:"previsto", loanId:l.id, splitInterest:0, splitPrincipal:Math.round(pcE)/100, created:Date.now()});
            }
          }
        }
        save(); render(); toast("Dívida salva.");
        openClientProfile(l.clientId);
      });
    }

    /* ---- Recebimentos do cliente (0.89): o Histórico do perfil e o
       diálogo de exclusão usam a MESMA lista, então os dois concordam.
       São os lançamentos loan_in ligados às dívidas dele (previstos e
       realizados) + o que falta receber das dívidas a prazo de parcela
       única, que NÃO têm lançamento: a projeção lê essas dívidas pelo
       loan (ver projSeries — parcelas usam os lançamentos, parcela
       única usa a dívida), então uma venda a prazo de 1 parcela sumia
       do Histórico. O que falta é o total da dívida menos o que já tem
       lançamento (recebido ou previsto); para a parcelada os
       lançamentos previstos já cobrem tudo, então não entra nada a
       mais. Empréstimo aberto sem lançamento entra aqui também: é
       dinheiro a receber, com vencimento na data da dívida. */
    /* 0.92: conta planejada para receber uma dívida em aberto — a de
       onde o dinheiro saiu (empréstimo), a dos recebimentos já
       lançados, ou a padrão de recebimento (Conta Corrente), que é a
       mesma que o formulário "Receber" já sugere. É ela que o
       Histórico e o Extrato mostram em "A receber em ...". */
    function loanReceiveAccount(l){
      var acc = loanOutAccount(l);
      if(!acc) S.txs.forEach(function(t){ if(!acc && t.kind==="loan_in" && t.loanId===l.id) acc = t.account; });
      if(!acc) acc = "conta";
      return acc;
    }
    function clientReceipts(cid){
      var myLoans = S.loans.filter(function(l){ return l.clientId===cid; });
      var ids = myLoans.map(function(l){ return l.id; });
      var rows = [];
      S.txs.forEach(function(t){
        if(t.kind==="loan_in" && ids.indexOf(t.loanId)>=0) rows.push({date:t.date, account:t.account, amount:t.amount, id:t.id, status:t.status});
      });
      myLoans.forEach(function(l){
        if(l.status!=="aberto") return;
        if((l.installments||0)>1){
          var sobraH = loanInstallmentLeftover(l);
          if(sobraH.amount>0.005) rows.push({date:sobraH.date, account:loanReceiveAccount(l), amount:sobraH.amount, id:l.id, loan:true, status:"previsto"});
          return;
        }
        var rem = loanRemaining(l);
        /* 0.92: a linha do que falta receber também carrega a conta
           (rótulo padronizado com as parcelas: "A receber em Conta
           Corrente") — ver loanReceiveAccount. */
        if(rem>0.005) rows.push({date:l.dueDate, account:loanReceiveAccount(l), amount:rem, id:l.id, loan:true, status:"previsto"});
      });
      return rows;
    }

    /* ---- Perfil do cliente ---- */
    function openClientProfile(cid){
      var c = clientById(cid); if(!c) return;
      refreshAllLoans();
      var tt = clientTotals(cid);
      var myLoans = S.loans.filter(function(l){ return l.clientId===cid; });
      var open = myLoans.filter(function(l){ return l.status==="aberto"; });
      var hist = clientReceipts(cid);
      /* Cabeçalho do perfil com os TRÊS PONTINHOS: é só por ele que
         se edita ou exclui o cliente. O perfil em si é só leitura —
         mostra o CPF (e os demais dados) para a pessoa CONFIRMAR,
         sem nenhum campo editável aqui. */
      var cpfOk = !!(c.cpf && isValidCPF(c.cpf));
      var html = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">'
        + '<button type="button" class="set-back" style="flex:0 0 auto" onclick="closeSheet()" aria-label="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Voltar</button>'
        + '<h3 style="flex:1;min-width:0;margin:2px 0">'+esc(c.name)+'</h3>'
        + '<span class="client-menu-wrap">'
        + '<button class="client-menu-btn" id="cMenuBtn" aria-label="Mais opções de '+esc(c.name)+'" aria-haspopup="true" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>'
        + '<span class="client-menu" id="cMenu" role="menu" hidden>'
        + '<button class="client-menu-item" role="menuitem" id="cMenuEdit">Editar cliente</button>'
        + '<button class="client-menu-item danger" role="menuitem" id="cMenuDel">Excluir cliente</button>'
        + '</span></span>'
        + '<button class="gear" style="width:40px;height:40px;flex:0 0 auto" onclick="closeSheet()" aria-label="Fechar">✕</button></div>'
        + '<div class="kv"><span class="k">Total a receber</span><span class="v">'+fmtPlain(tt.total)+'</span></div>'
        + '<div class="kv"><span class="k">Principal</span><span class="v">'+fmtPlain(tt.principal)+'</span></div>'
        + '<div class="kv"><span class="k">Juros acumulados</span><span class="v">'+fmtPlain(tt.juros)+'</span></div>'
        + '<div class="sec-title" style="margin-top:14px">Dados do cliente</div>'
        + '<div class="kv"><span class="k">CPF</span><span class="v">'+(c.cpf? esc(formatCPF(c.cpf)) : "Não cadastrado")+(cpfOk? ' <span class="status-badge okb">Confirmado</span>' : "")+'</span></div>'
        + (c.phone? '<div class="kv"><span class="k">Telefone</span><span class="v">'+esc(formatPhoneBR(c.phone))+'</span></div>' : "")
        + (c.dob? '<div class="kv"><span class="k">Nascimento</span><span class="v">'+dstr(c.dob)+'</span></div>' : "")
        + (c.address? '<div class="kv"><span class="k">Endereço</span><span class="v">'+esc(c.address)+'</span></div>' : "");
      /* 0.91: venda à vista (já paga) NÃO é dívida — a dívida que
         nasce quitada com valor zero (principal 0) não aparece aqui.
         Uma dívida real quitada depois (valor > 0) continua aparecendo
         como "Quitada". */
      var dispLoans = myLoans.filter(function(l){ return !(l.status==="quitado" && loanTotal(l)===0); });
      html += '<div class="sec-title" style="margin-top:8px">Dívidas</div>';
      if(dispLoans.length===0) html += '<div class="empty">Nenhuma dívida.</div>';
      /* Cada dívida em cartão próprio: do que se trata (descrição e
         origem), valor, vencimento e o status em selo bem diferenciado
         (Atrasada / Em dia / Quitada). A ordem é só de exibição —
         atrasadas primeiro, depois em dia, por último quitadas — e
         nenhum dado ou valor muda. */
      var t0 = todayStr();
      dispLoans.sort(function(a,b){
        function rank(l){ if(l.status==="quitado") return 2; return (l.dueDate<t0)? 0 : 1; }
        var r = rank(a)-rank(b);
        if(r!==0) return r;
        return String(a.dueDate||"").localeCompare(String(b.dueDate||""));
      });
      dispLoans.forEach(function(l){
        var over = l.status==="aberto" && l.dueDate<t0;
        var quit = l.status==="quitado";
        var daysOver = over? Math.round((Date.parse(t0)-Date.parse(l.dueDate))/86400000) : 0;
        var badge = quit? '<span class="status-badge done">Quitada</span>'
          : over? '<span class="status-badge over">Atrasada'+(daysOver>0? " · há "+daysOver+(daysOver===1? " dia":" dias") : "")+"</span>"
          : '<span class="status-badge okb">Em dia</span>';
        html += '<div class="debt-card tap" data-debt="'+l.id+'" role="button" tabindex="0" aria-label="Opções da dívida '+esc(l.desc)+'">'
          + '<div class="d-top"><span class="d-desc">'+esc(l.desc)+'</span><span class="d-val">'+fmtPlain(loanTotal(l))+"</span></div>"
          + (loanOriginText(l)? '<div class="d-meta">'+esc(loanOriginText(l))+"</div>" : "")
          + '<div class="d-meta">Feita em '+dstr(l.startDate)+" · Vence em "+dstr(l.dueDate)+"</div>"
          + ((l.rate||0)>0
              ? '<div class="d-meta">Juros de '+esc(String(l.rate).replace(".",","))+"%/mês · Juros acumulados "+fmtPlain(l.accrued||0)+"</div>"
              : '<div class="d-meta">Sem juros</div>')
          + '<div class="d-foot">'+badge
          + '<span class="d-open">Opções ›</span>'
          + "</div></div>";
      });
      if(hist.length){
        html += '<div class="sec-title">Histórico de recebimentos</div>';
        /* 0.91: previsto NÃO é recebido — só o que já entrou aparece
           como "Entrou em"; o que falta receber aparece como
           "A receber" (com a conta quando ela é conhecida). Ordem
           cronológica decrescente (a mais recente primeiro). */
        hist.slice().sort(function(a,b){ return a.date<b.date? 1 : a.date>b.date? -1 : 0; }).forEach(function(t){
          var recv = t.status==="realizado";
          var lbl = dstr(t.date)+" · "+(recv? "Entrou em "+accName(t.account) : "A receber"+(t.account? " em "+accName(t.account) : ""));
          html += '<div class="kv"><span class="k">'+lbl+'</span><span class="v">'+fmtPlain(t.amount)+"</span></div>";
        });
      }
      html += '<div class="btnrow">'
        + (open.length? '<button class="btn grn" id="cRecvAll">Receber tudo</button>' : "")
        + '<button class="btn org" id="cAddLoan">Adicionar venda</button>'
        /* 0.92 (revisão do dono, 16:14): o "Emprestar" FICA no perfil do
           cliente — só o "Emprestar dinheiro" do menu do + saiu. */
        + '<button class="btn org" id="cAddLoan2">Emprestar</button></div>';
      openSheet(html, true);
      /* Três pontinhos do perfil: abre/fecha o menu (Editar cliente /
         Excluir cliente). Editar os dados do cliente é SÓ por aqui. */
      var menuBtn = document.getElementById("cMenuBtn");
      var menuEl = document.getElementById("cMenu");
      if(menuBtn && menuEl) menuBtn.addEventListener("click", function(e){
        if(e && e.stopPropagation) e.stopPropagation();
        var willOpen = !!menuEl.hidden;
        menuEl.hidden = !willOpen;
        menuBtn.setAttribute("aria-expanded", willOpen? "true":"false");
      });
      document.getElementById("cMenuEdit").addEventListener("click", function(){ openClientEditForm(cid); });
      document.getElementById("cMenuDel").addEventListener("click", function(){ openClientDeleteConfirm(cid); });
      /* Tocar numa dívida abre as opções dela (receber, editar...). */
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-debt]"), function(el){
        el.addEventListener("click", function(){ openDebtOptions(el.getAttribute("data-debt")); });
        el.addEventListener("keydown", function(ev){ if(ev.key==="Enter" || ev.key===" "){ ev.preventDefault(); openDebtOptions(el.getAttribute("data-debt")); } });
      });
      var ra = document.getElementById("cRecvAll");
      if(ra) ra.addEventListener("click", function(){ openReceiveSheet(open.map(function(l){ return l.id; })); });
      document.getElementById("cAddLoan").addEventListener("click", function(){ openLoanForm(cid); });
      document.getElementById("cAddLoan2").addEventListener("click", function(){ openLoanForm(cid, "conta"); });
    }

    /* ---- Detalhe do lançamento ---- */
    /* 0.92: tocar numa linha virtual do Extrato ("virt:<id da dívida>")
       abre o perfil do cliente — a linha não é um lançamento, é o
       recebível da dívida, e o lugar dele é o Histórico do cliente. */
    function openTxRow(id){
      if(id && id.indexOf("virt:")===0){
        var l = loanById(id.slice(5));
        if(l) openClientProfile(l.clientId);
        return;
      }
      openTxDetail(id);
    }
    function openTxDetail(id){
      var t = null; S.txs.forEach(function(x){ if(x.id===id) t=x; });
      if(!t) return;
      /* Saída do empréstimo e recebimento do cliente NÃO passam pelo
         formulário genérico de lançamento: eles são as duas pontas da
         dívida (saiu de uma conta ao emprestar, entra em outra ao
         receber). Editar valor/conta por fora quebraria essa ligação,
         então cada um tem sua tela de detalhe, com apagar que desfaz
         os dois lados juntos. */
      if(t.kind==="loan_out"){
        var lo = t.loanId? loanById(t.loanId) : null;
        var cl = lo? clientById(lo.clientId) : null;
        openSheet(sheetHead("Empréstimo concedido")
          + '<div class="kv"><span class="k">Descrição</span><span class="v">'+esc(t.desc)+'</span></div>'
          + '<div class="kv"><span class="k">Valor</span><span class="v">'+fmtPlain(t.amount)+'</span></div>'
          + '<div class="kv"><span class="k">Saiu de</span><span class="v">'+accName(t.account)+'</span></div>'
          + '<div class="kv"><span class="k">Data</span><span class="v">'+dstr(t.date)+'</span></div>'
          + (lo? '<div class="kv"><span class="k">Dívida atual do cliente</span><span class="v">'+fmtPlain(loanTotal(lo))+'</span></div>' : "")
          + '<div class="form-note" style="margin-top:12px">Esta é a <b>saída do empréstimo</b>: ela fica no extrato de <b>'+esc(monthName(monthKey(t.date)))+'</b> e não se repete nos meses seguintes. O que entra depois são os recebimentos, na conta escolhida ao tocar em Receber.</div>'
          + (cl? '<div class="btnrow"><button class="btn org block" id="tdClient">Abrir cliente</button></div>' : "")
          + '<div class="btnrow"><button class="btn red-ghost block" id="tdDel">Apagar empréstimo</button></div>');
        var bc = document.getElementById("tdClient");
        if(bc && cl) bc.addEventListener("click", function(){ openClientProfile(cl.id); });
        document.getElementById("tdDel").addEventListener("click", function(){ deleteTx(t.id); });
        return;
      }
      if(t.kind==="loan_in"){
        openSheet(sheetHead("Recebimento de cliente")
          + '<div class="kv"><span class="k">Descrição</span><span class="v">'+esc(t.desc)+'</span></div>'
          + '<div class="kv"><span class="k">Valor</span><span class="v">'+fmtPlain(t.amount)+'</span></div>'
          + '<div class="kv"><span class="k">Entrou em</span><span class="v">'+accName(t.account)+'</span></div>'
          + '<div class="kv"><span class="k">Data</span><span class="v">'+dstr(t.date)+'</span></div>'
          + ((t.splitInterest||t.splitPrincipal)? '<div class="kv"><span class="k">Juros</span><span class="v">'+fmtPlain(t.splitInterest||0)+'</span></div><div class="kv"><span class="k">Principal</span><span class="v">'+fmtPlain(t.splitPrincipal||0)+'</span></div>' : "")
          + '<div class="btnrow"><button class="btn red-ghost block" id="tdDel">Apagar recebimento</button></div>');
        document.getElementById("tdDel").addEventListener("click", function(){ deleteTx(t.id); });
        return;
      }
      if(t.type==="transfer"){
        openSheet(sheetHead("Transferência")
          + '<div class="kv"><span class="k">Valor</span><span class="v">'+fmtPlain(t.amount)+'</span></div>'
          + '<div class="kv"><span class="k">De</span><span class="v">'+accName(t.account)+'</span></div>'
          + '<div class="kv"><span class="k">Para</span><span class="v">'+accName(t.toAccount)+'</span></div>'
          + '<div class="kv"><span class="k">Data</span><span class="v">'+dstr(t.date)+'</span></div>'
          + '<div class="btnrow"><button class="btn red-ghost block" id="tdDel">Apagar</button></div>');
        document.getElementById("tdDel").addEventListener("click", function(){ deleteTx(t.id); });
        return;
      }
      openTxForm(t.type, t);
    }

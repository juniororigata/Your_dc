    /* ---- Adicionar venda (dentro do perfil do cliente) ---- */
    function openLoanForm(prefClient){
      /* Cliente da venda: vindo do perfil do cliente (botão
         "Adicionar venda" dele), o cliente já entra escolhido — é o
         ÚNICO caminho com nome automático. De qualquer outro lugar
         (botão "Adicionar venda" da aba Clientes), ninguém vem
         escolhido: a pessoa PROCURA o cliente por nome ou CPF e toca
         nele para escolher; sem escolher, o Salvar não grava. */
      var selClientId = (prefClient && clientById(prefClient))? prefClient : null;
      /* Se o cliente tem uma origem guardada no cadastro, ela já vem
         selecionada aqui; senão, o formulário abre no grupo Vendas,
         na origem genérica "Venda", com o botão "A prazo" marcado —
         o principal agora é a venda, e o Empréstimo fica como última
         opção da lista de origens. */
      var prefClientObj = prefClient? clientById(prefClient) : null;
      var defOrigin = (prefClientObj && isOriginId(prefClientObj.origin))? prefClientObj.origin : "venda_geral";
      openSheet(sheetHead("Adicionar venda")
        + '<div class="field"><label>Cliente</label><div id="lClientPick"></div></div>'
        + '<div class="field"><label>Descrição</label><input id="lDesc" type="text" placeholder="Ex.: Venda a prazo"></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="lVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="row2" id="lDateRow"><div class="field"><label>Data da venda</label><input id="lDate" type="date" value="'+todayStr()+'"></div>'
        + '<div class="field" id="lDueWrap"><label>Vencimento</label><input id="lDue" type="date" value="'+addMonths(todayStr(),1)+'"></div></div>'
        + '<div class="switch-row" id="lJurosRow"><span>Tem juros</span><span class="switch"><input type="checkbox" id="lHasRate"><span class="tr"></span></span></div>'
        + '<div class="field" id="lRateWrap" style="display:none"><label>Juros mensal desta venda (%)</label><input id="lRate" type="text" inputmode="decimal" placeholder="Ex.: 10"><div class="hint-val" id="lPreview"></div></div>'
        + originFieldHTML("lFrom", defOrigin, "Origem da venda")
        + '<div class="field" id="lPayWrap" style="display:none"><label id="lPayLabel">Foi recebido à vista ou a prazo?</label><div class="radio-cards" id="lPayModes" style="grid-template-columns:1fr 1fr"><label data-p="avista"><input type="radio">À vista</label><label data-p="aprazo"><input type="radio">A prazo</label></div></div>'
        + '<div class="field" id="lDestWrap" style="display:none"><label>Forma de pagamento</label><select id="lDest">'+accOptionsPixDinheiro("conta")+'</select></div>'
        + '<div class="field" id="lItemWrap" style="display:none"><label id="lItemLabel">O que foi vendido</label><input id="lItem" type="text" placeholder="Ex.: Camisas, Saias"></div>'
        + '<div class="field" id="lSvcDescWrap" style="display:none"><label>Descrição do serviço prestado</label><textarea id="lSvcDesc" rows="2" placeholder="Descreva o que foi feito"></textarea></div>'
        + '<div class="impact" id="lImpact"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="lSave">Salvar</button></div>', true);
      /* ---- Seletor de cliente: botão "Procurar clientes" ----
         Sem cliente escolhido, o campo é SÓ o botão "Procurar
         clientes" — nenhuma lista mora no formulário, então nenhum
         campo abaixo (Descrição, Valor, datas...) desce, tenha a
         lista o tamanho que tiver. Tocando no botão, a busca abre
         por cima do formulário: a lista flutua sobre os campos e
         rola dentro dela mesma. A busca é a mesma da aba Clientes
         (nome sem diferenciar acento/maiúsculas, CPF só pelos
         números). Tocando no cliente, a busca fecha e o cartão dele
         aparece no lugar do botão, com "Trocar" para procurar outro.
         Nada disso mexe em dado nenhum: só define para quem a
         venda vai. */
      var pickBox = document.getElementById("lClientPick");
      var pickOpen = false;
      var SEARCH_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>';
      function pickMeta(c){
        var m = [];
        if(c.cpf) m.push("CPF "+formatCPF(c.cpf));
        if(c.phone) m.push(formatPhoneBR(c.phone));
        return m.join(" · ");
      }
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
        pickBox.innerHTML = '<div class="cpick-wrap"><div class="client-search cpick-search">'+SEARCH_SVG
          + '<input id="lClientSearch" type="search" autocomplete="off" placeholder="Buscar por nome ou CPF" aria-label="Buscar cliente por nome ou CPF">'
          + '<button type="button" class="cpick-cancel" id="lClientCancel" aria-label="Fechar busca de clientes">✕</button></div>'
          + '<div class="cpick-list" id="lClientResults"></div></div>';
        document.getElementById("lClientCancel").addEventListener("click", function(){
          pickOpen = false; renderClientPick();
        });
        var inp = document.getElementById("lClientSearch");
        var res = document.getElementById("lClientResults");
        function drawResults(){
          var q = clientSearchNorm(inp.value).trim();
          var qd = digitsOnly(inp.value);
          var list = S.clients.slice().sort(function(a,b){ return String(a.name||"").localeCompare(String(b.name||""), "pt-BR"); });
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
            b.addEventListener("click", function(){ selClientId = b.getAttribute("data-cpick"); renderClientPick(); });
          });
        }
        inp.addEventListener("input", drawResults);
        drawResults();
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
        var svcDescWrap = document.getElementById("lSvcDescWrap");
        if(svcDescWrap) svcDescWrap.style.display = (grp==="servicos")? "block" : "none";
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#lPayModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-p")===pm);
        });
        if(amt>0 && from!=="__new__"){
          var dt = fieldVal("lDate")||todayStr();
          imp.className = "impact show";
          if(isAccountId(from)){
            var bal = balances()[from]||0;
            imp.innerHTML = "Sai de <b>"+esc(accName(from))+"</b>: <b>"+fmtPlain(bal)+" → "+fmtPlain(Math.round((bal-amt)*100)/100)+"</b><br>Entra como <b>saída no extrato de "+esc(monthName(monthKey(dt)))+"</b> — só nesse mês, não se repete nos seguintes.";
          } else if(isVS && pm==="avista"){
            var dest = fieldVal("lDest")||"conta";
            var balD = balances()[dest]||0;
            var payName = dest==="dinheiro"? "Dinheiro" : "Pix";
            imp.innerHTML = "À vista ("+payName+"): o valor <b>entra na hora</b> em <b>"+esc(accName(dest))+"</b>: <b>"+fmtPlain(balD)+" → "+fmtPlain(Math.round((balD+amt)*100)/100)+"</b><br>Entra como <b>entrada no extrato de "+esc(monthName(monthKey(dt)))+"</b> e já nasce <b>quitado</b> — nada fica para receber.";
          } else if(isVS){
            imp.innerHTML = "A prazo: <b>não entra dinheiro agora</b> — o valor de <b>"+fmtPlain(amt)+"</b> fica como <b>a receber na projeção futura</b>, para receber até o vencimento.";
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
      bindOriginField("lFrom", preview);
      document.getElementById("lDate").addEventListener("change", preview);
      preview();
      document.getElementById("lSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("lVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        var cid = selClientId; var client = cid? clientById(cid) : null;
        if(!client){ toast("Toque em “Procurar clientes”, busque pelo nome ou CPF e toque no cliente para escolher."); return; }
        var hasRate = document.getElementById("lHasRate").checked;
        var rate = hasRate? parseVal(fieldVal("lRate")) : 0;
        var start = fieldVal("lDate")||todayStr();
        var origin = fieldVal("lFrom");
        if(origin==="__new__"){ toast("Toque em Adicionar para criar a nova origem, ou escolha uma da lista."); return; }
        var fromAcc = isAccountId(origin)? origin : null;
        /* Em Vendas e Serviços, o campo de discriminação (o que foi
           vendido / qual serviço foi prestado) vira a descrição da
           dívida quando preenchido — é ele que diz do que se trata. */
        var sGrp = originGroupOf(origin);
        var sIsVS = sGrp==="vendas" || sGrp==="servicos";
        var sItem = sIsVS? fieldVal("lItem").trim() : "";
        /* Descrição do serviço prestado (só Serviços): entra junto na
           descrição da dívida, depois de qual serviço foi. */
        var sSvcDesc = sGrp==="servicos"? fieldVal("lSvcDesc").trim() : "";
        var sDescParts = [];
        if(sItem || fieldVal("lDesc").trim()) sDescParts.push(sItem||fieldVal("lDesc").trim());
        if(sSvcDesc) sDescParts.push(sSvcDesc);
        var loan = {id:uid(), clientId:cid, desc:sDescParts.join(" · ")||(originLabel(origin)||"Empréstimo"), principal:amt, accrued:0,
          rate:rate, startDate:start, cycleStart:start, dueDate:fieldVal("lDue")||addMonths(start,1), status:"aberto",
          origin:origin, originLabel:originLabel(origin), fromAccount:fromAcc};
        S.loans.push(loan);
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
        save(); closeSheet(); render(); toast(cashSale? (sGrp==="servicos"? "Serviço registrado — o valor já entrou." : "Venda registrada — o valor já entrou.") : "Venda adicionada.");
      });
    }

    /* ---- Conta a pagar ---- */
    function openBillForm(){
      openSheet(sheetHead("Conta a pagar")
        + '<div class="field"><label>Descrição</label><input id="bDesc" type="text" placeholder="Ex.: Aluguel"></div>'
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
        S.bills.push({id:uid(), desc:fieldVal("bDesc").trim()||fieldVal("bCat"), amount:amt, paidAmount:0, category:fieldVal("bCat"), dueDate:fieldVal("bDue")||todayStr(), paid:false, paidDate:null, repeat:fieldVal("bRepeat")||"none"});
        save(); closeSheet(); render(); toast("Conta adicionada.");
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
        + '<div class="foot"><button class="btn ghost" id="pNot">Não paguei</button><button class="btn org" id="pConfirm">Paguei</button></div>');
      /* A conta escolhida é de onde o valor sai de verdade: o
         lançamento do pagamento nasce nela, e como os saldos são
         calculados dos lançamentos, o valor desce da conta certa —
         Conta Corrente, Dinheiro em mãos ou Caixinha — e o extrato
         e os gráficos leem esse mesmo lançamento. */
      var payFrom = "conta";
      function syncPayFrom(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#pModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-a")===payFrom);
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#pModes label"), function(lb){
        lb.addEventListener("click", function(){ payFrom = lb.getAttribute("data-a"); syncPayFrom(); });
      });
      syncPayFrom();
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
        + '<div class="field"><label>Descrição</label><input id="leDesc" type="text" value="'+esc(l.desc)+'"></div>'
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
        var desc = fieldVal("leDesc").trim();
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
          l.rate = document.getElementById("leHasRate").checked? parseVal(fieldVal("leRate")) : 0;
        }
        l.desc = desc;
        l.dueDate = due;
        save(); render(); toast("Dívida salva.");
        openClientProfile(l.clientId);
      });
    }

    /* ---- Perfil do cliente ---- */
    function openClientProfile(cid){
      var c = clientById(cid); if(!c) return;
      refreshAllLoans();
      var tt = clientTotals(cid);
      var myLoans = S.loans.filter(function(l){ return l.clientId===cid; });
      var open = myLoans.filter(function(l){ return l.status==="aberto"; });
      var hist = S.txs.filter(function(t){ return t.kind==="loan_in" && open.concat(myLoans).some(function(l){ return l.id===t.loanId; }); });
      /* Cabeçalho do perfil com os TRÊS PONTINHOS: é só por ele que
         se edita ou exclui o cliente. O perfil em si é só leitura —
         mostra o CPF (e os demais dados) para a pessoa CONFIRMAR,
         sem nenhum campo editável aqui. */
      var cpfOk = !!(c.cpf && isValidCPF(c.cpf));
      var html = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">'
        + '<h3 style="flex:1;min-width:0;margin:2px 0 14px">'+esc(c.name)+'</h3>'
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
      html += '<div class="sec-title" style="margin-top:8px">Dívidas</div>';
      if(myLoans.length===0) html += '<div class="empty">Nenhuma dívida.</div>';
      /* Cada dívida em cartão próprio: do que se trata (descrição e
         origem), valor, vencimento e o status em selo bem diferenciado
         (Atrasada / Em dia / Quitada). A ordem é só de exibição —
         atrasadas primeiro, depois em dia, por último quitadas — e
         nenhum dado ou valor muda. */
      var t0 = todayStr();
      var dispLoans = myLoans.slice().sort(function(a,b){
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
              ? '<div class="d-meta">Juros de '+esc(String(l.rate).replace(".",","))+"%/mês · Juros acumulados "+fmtPlain(l.accrued>0? l.accrued : Math.round(l.principal*l.rate)/100)+"</div>"
              : '<div class="d-meta">Sem juros</div>')
          + '<div class="d-foot">'+badge
          + '<span class="d-open">Opções ›</span>'
          + "</div></div>";
      });
      if(hist.length){
        html += '<div class="sec-title">Histórico de recebimentos</div>';
        hist.slice().reverse().forEach(function(t){
          html += '<div class="kv"><span class="k">'+dstr(t.date)+" · Entrou em "+esc(accName(t.account))+'</span><span class="v">'+fmtPlain(t.amount)+"</span></div>";
        });
      }
      html += '<div class="btnrow">'
        + (open.length? '<button class="btn grn" id="cRecvAll">Receber tudo</button>' : "")
        + '<button class="btn org" id="cAddLoan">Adicionar venda</button></div>';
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
    }

    /* ---- Detalhe do lançamento ---- */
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
          + '<div class="kv"><span class="k">Saiu de</span><span class="v">'+esc(accName(t.account))+'</span></div>'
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
          + '<div class="kv"><span class="k">Entrou em</span><span class="v">'+esc(accName(t.account))+'</span></div>'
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

    /* ================= Páginas legais ================= */
    var LEGAL_CONTACT = "mano.bang@hotmail.com";
    function openPrivacidade(){
      var html = sheetHead("Política de Privacidade") + '<div class="legal">'
        + '<p class="upd">Última atualização: dezembro de 2026</p>'
        + '<p>Esta política explica, de forma simples, quais dados o Your DC guarda, onde eles ficam e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).</p>'
        + '<h4>1. Quais dados o app guarda</h4>'
        + '<p>Somente os dados que você mesmo digita no app:</p>'
        + '<ul>'
        + '<li>Seus lançamentos financeiros: receitas, despesas, valores, datas, categorias e contas (conta corrente, dinheiro e caixinha);</li>'
        + '<li>Contas a pagar e valores a receber, com vencimentos;</li>'
        + '<li>Investimentos e bens que você cadastra na aba de ativos;</li>'
        + '<li>Dados dos clientes que você cadastra: nome e, apenas se você preencher, CPF, data de nascimento, endereço e telefone;</li>'
        + '<li>Suas configurações: nome, tipo de renda (salário, pró-labore, pensão, aposentadoria ou mesada), valor e dia da renda, os impostos do tipo escolhido (INSS, FGTS ou IRRF), rendimento da caixinha e tema do app.</li>'
        + '</ul>'
        + '<h4>2. Onde os dados ficam</h4>'
        + '<p>Por padrão, todos os dados ficam guardados <b>somente no seu aparelho</b>, no armazenamento local do navegador ou do programa. Se você criar uma conta e entrar no app, uma cópia dos seus dados também fica guardada em um <b>backup na nuvem</b>, vinculada ao seu e-mail, para que você possa recuperar tudo ao trocar de aparelho. Esse backup sobe <b>criptografado</b>: os dados são embaralhados no seu aparelho, com uma chave só sua, antes de sair dele — nem quem acessar o banco de dados da nuvem consegue ler o conteúdo. Quem não cria conta continua usando o app só no aparelho, e nada é enviado para a internet.</p>'
        + '<h4>3. Compartilhamento com terceiros</h4>'
        + '<p>Seus dados <b>não são compartilhados, vendidos ou enviados a terceiros</b>. O app não exibe anúncios, não usa rastreadores e não coleta estatísticas de uso.</p>'
        + '<h4>4. Seus direitos (LGPD)</h4>'
        + '<p>Como os dados ficam no seu aparelho, você tem controle total sobre eles: pode ver, corrigir e apagar qualquer informação a qualquer momento, direto no app, sem precisar pedir autorização a ninguém. Você também pode pedir informações sobre o tratamento dos seus dados pelo contato no fim desta página.</p>'
        + '<h4>5. Como apagar os dados</h4>'
        + '<p>Para apagar tudo de uma vez: abra as <b>Configurações</b> (ícone de engrenagem no topo), na seção <b>Apagar dados</b>, toque em <b>“Apagar todos os dados”</b> e confirme. Você também pode limpar os dados do site nas configurações do seu navegador. A exclusão é definitiva: como os dados só existem no seu aparelho, depois de apagados não há como recuperá-los.</p>'
        + '<h4>6. Segurança</h4>'
        + '<p>Seus dados ficam protegidos pelo bloqueio do seu próprio aparelho e, na nuvem, pela criptografia feita no próprio aparelho antes do envio: a chave que abre o backup fica com você e é protegida pela senha da sua conta. Recomendamos usar senha, PIN ou biometria no celular ou computador. Se você perder o aparelho sem ter uma cópia dos dados, eles não poderão ser recuperados.</p>'
        + '<h4>7. Contato</h4>'
        + '<p>Dúvidas sobre privacidade e seus dados: <a href="mailto:'+LEGAL_CONTACT+'">'+LEGAL_CONTACT+'</a></p>'
        + '</div>';
      openSheet(html, true);
    }
    function openTermos(){
      var html = sheetHead("Termos de Uso") + '<div class="legal">'
        + '<p class="upd">Última atualização: dezembro de 2026</p>'
        + '<h4>1. O que é o Your DC</h4>'
        + '<p>O Your DC é uma ferramenta pessoal de organização financeira: ele ajuda você a registrar receitas, despesas, contas a pagar, valores a receber e investimentos. Ao usar o app, você concorda com estes termos.</p>'
        + '<h4>2. O app não movimenta dinheiro</h4>'
        + '<p>O Your DC é apenas uma ferramenta de registro e organização. Ele não é um banco nem uma instituição financeira, não movimenta dinheiro de verdade, não faz pagamentos e não substitui a orientação de um profissional de finanças.</p>'
        + '<h4>3. Sua responsabilidade</h4>'
        + '<p>Você é responsável pelos dados que lança no app e pelo uso que faz dele. Confira sempre os valores: cálculos, projeções, juros e saldos exibidos são estimativas feitas a partir dos dados que você informou e das configurações que você definiu.</p>'
        + '<h4>4. Seus dados</h4>'
        + '<p>Os dados ficam guardados somente no seu aparelho, como explicado na Política de Privacidade. Fazer cópias de segurança e proteger o aparelho é responsabilidade sua.</p>'
        + '<h4>5. Propriedade</h4>'
        + '<p>© 2026 Your DC — Todos os direitos reservados. O app, o nome Your DC e o seu visual pertencem ao seu criador. Não é permitido copiar, revender ou redistribuir o app sem autorização.</p>'
        + '<h4>6. Alterações</h4>'
        + '<p>Estes termos podem ser atualizados em novas versões do app. A versão vigente é sempre a exibida dentro do próprio app.</p>'
        + '<h4>7. Contato</h4>'
        + '<p>Dúvidas sobre estes termos: <a href="mailto:'+LEGAL_CONTACT+'">'+LEGAL_CONTACT+'</a></p>'
        + '</div>';
      openSheet(html, true);
    }

    /* ================= Configurações =================
       Quatro abas, uma por assunto: "Geral" (Conta e backup, Contas,
       Contato, Privacidade e termos, Apagar dados), "Aparência" (tema
       + ocultar valores), "Perfil" — o perfil financeiro da pessoa,
       reunindo a renda (tipo escolhido pela pessoa, com os impostos
       daquele tipo) e a caixinha (juros/rendimento e IR) — e
       "Categorias", o único lugar onde se gerencia categorias,
       subcategorias, ícones e as opções das origens. Cada assunto
       no seu cartão e sem
       repetição. O login mora SOMENTE na seção "Conta e backup" da
       aba Geral — nenhum outro botão ou seção fala de entrar/sair da
       conta. As três abas ficam no DOM ao mesmo tempo (só muda a
       visibilidade), então o botão Salvar lê todos os campos de uma
       vez, esteja a pessoa na aba que estiver. */
    function openSettings(tab){
      var st = S.settings;
      var b = balances();
      function sec(title, inner){
        return '<div class="set-sec"><div class="set-sec-h">'+title+'</div><div class="set-card">'+inner+"</div></div>";
      }
      /* 1 — Conta e backup: o único lugar do login em todo o app. */
      var contaInner = "";
      if(cloudUser){
        var contaNome = accountDisplayName(cloudUser) || String(st.userName || "").trim();
        contaInner = (contaNome ? '<div class="kv"><span class="k">'+esc(contaNome)+'</span><span class="v"></span></div>' : "")
          + '<div class="kv"><span class="k">'+esc(cloudUser.email || "")+'</span><span class="v" style="color:var(--grn)">Backup ativo</span></div>'
          + '<div class="btnrow"><button class="btn red-ghost block" id="sOut">Sair da conta</button></div>';
      } else if(cloudConfigPresent()){
        contaInner = '<div class="kv"><span class="k">Backup em nuvem</span><span class="v">Desligado</span></div>'
          + '<div class="btnrow"><button class="btn org block" id="sLogin">Entrar / Criar conta</button></div>';
      } else {
        contaInner = '<div class="kv"><span class="k">Backup em nuvem</span><span class="v">Em ativação</span></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="sLogin">Entrar / Criar conta</button></div>';
      }
      /* 2 — Perfil: nome e a RENDA da pessoa. Ela escolhe o tipo de
         renda (Salário, Pró-labore, Pensão, Aposentadoria ou Mesada)
         e aparecem só os impostos daquele tipo: Salário → INSS e FGTS;
         Pró-labore → INSS e IRRF; Pensão → IRRF; Aposentadoria →
         só IRRF, sem INSS (aposentado não paga INSS sobre a
         aposentadoria), manual ou calculado acima do limite de
         isenção; Mesada → nenhum. Todos os blocos de impostos ficam no
         DOM ao mesmo tempo (só muda a visibilidade), então o Salvar
         lê tudo de uma vez e trocar de tipo não apaga o que já foi
         digitado nos outros tipos. NÃO há mais campo de "renda extra
         mensal": renda extra não é recorrente, então não é tratada
         como renda mensal fixa — os valores antigos de
         extraIncomeAmount/extraIncomeDay ficam guardados intocados. */
      var salInfoSt = salaryInfo();
      var incType = incomeType();
      var incT = INCOME_TYPES[incType];
      function moneyField(id, label, val){
        return '<div class="field"><label>'+label+'</label><input id="'+id+'" type="text" inputmode="decimal" value="'+(val? fmtMoneyInput(parseVal(val)):"")+'" placeholder="0,00"></div>';
      }
      function incTaxBlock(type, inner){
        return '<div data-inctax="'+type+'"'+(incType===type? "" : ' style="display:none"')+">"+inner+"</div>";
      }
      var perfilInner = '<div class="field"><label>Seu nome</label><input id="sName" type="text" value="'+esc(st.userName)+'" placeholder="Nome"></div>'
        + '<div class="field"><label>Tipo de renda</label><select id="sIncType">'
        + Object.keys(INCOME_TYPES).map(function(k){
            return '<option value="'+k+'"'+(incType===k? " selected":"")+">"+INCOME_TYPES[k].label+"</option>";
          }).join("") + "</select></div>"
        + '<div class="row2"><div class="field"><label id="sSalLbl">'+incT.label+' mensal (R$)</label><input id="sSal" type="text" inputmode="decimal" value="'+(st.salaryAmount? fmtMoneyInput(parseVal(st.salaryAmount)):"")+'" placeholder="0,00"></div>'
        + '<div class="field"><label id="sDayLbl">'+incT.dayLabel+'</label><input id="sDay" type="number" min="1" max="31" value="'+(st.salaryDay||30)+'"></div></div>'
        + incTaxBlock("salario",
            '<div class="row2">'+moneyField("sINSS", "INSS (R$)", st.salaryINSS)
            + moneyField("sFGTS", "FGTS (R$)", st.salaryFGTS)+"</div>")
        + incTaxBlock("prolabore",
            '<div class="row2">'+moneyField("sPlINSS", "INSS (R$)", st.plINSS)
            + moneyField("sPlIRRF", "IRRF (R$)", st.plIRRF)+"</div>")
        + incTaxBlock("pensao", moneyField("sPenIRRF", "IRRF (R$)", st.pensaoIRRF))
        + incTaxBlock("aposentadoria",
            /* Aposentado não paga INSS sobre a aposentadoria: o bloco
               só tem IR. No modo manual (o de sempre), a pessoa digita
               o IRRF; ligando "Recebo acima do limite de isenção", o
               campo manual some e o IR passa a ser CALCULADO do valor
               da aposentadoria (calcAposIRRF), com o interruptor de
               65 anos ou mais para a parcela isenta extra. O valor
               manual guardado (aposIRRF) nunca é apagado: desligar a
               opção volta a usá-lo exatamente como estava. */
            '<div class="switch-row"><span>Recebo acima do limite de isenção</span><span class="switch"><input type="checkbox" id="sAposAuto"'+(st.aposAutoIR?" checked":"")+'><span class="tr"></span></span></div>'
            + '<div id="aposManual"'+(st.aposAutoIR?' style="display:none"':"")+">"+moneyField("sAposIRRF", "IRRF (R$)", st.aposIRRF)+"</div>"
            + '<div id="aposAutoBox"'+(st.aposAutoIR?"":' style="display:none"')+">"
            + '<div class="switch-row"><span>Tenho 65 anos ou mais</span><span class="switch"><input type="checkbox" id="sApos65"'+(st.apos65?" checked":"")+'><span class="tr"></span></span></div>'
            + '<div class="kv"><span class="k">IR calculado</span><span class="v" id="aposIRVal">'+fmtPlain(calcAposIRRF(parseVal(st.salaryAmount), !!st.apos65))+"</span></div>"
            + "</div>")
        + incTaxBlock("mesada", "")
        + '<div id="incNet">'
        + (salInfoSt.gross>0 && salInfoSt.discounts>0? '<div class="kv"><span class="k">'+incT.label+' líquido (após os descontos)</span><span class="v">'+fmtPlain(salInfoSt.net)+"</span></div>" : "")
        + "</div>";
      /* 3 — Contas: mostra os saldos e o BANCO da conta corrente.
         Saldo NÃO se edita aqui — ele só muda por lançamento (entrada,
         saída, depósito ou transferência). O que se edita é só o banco:
         escolhendo um, o nome da conta corrente passa a mostrar o
         banco ("Banco Inter - Conta Corrente") em todo o app. */
      var contasInner = '<div class="field"><label>Banco da conta corrente</label><select id="sBank">'
        + '<option value="">Conta Corrente (sem banco)</option>'
        + BANKS.map(function(bk){ return '<option value="'+esc(bk)+'"'+(bankName()===bk? " selected":"")+">"+esc(bk)+"</option>"; }).join("")
        + "</select></div>"
        + ACCOUNTS.map(function(a){
          return '<div class="kv"><span class="k">'+oi(accIcon(a.id))+accName(a.id)+'</span><span class="v">'+fmtPlain(b[a.id])+"</span></div>";
        }).join("");
      /* 4 — Caixinha. */
      var rate = parseVal(st.caixinhaRate); var ir = parseVal(st.caixinhaIR);
      var bruto = b.caixinha*rate/100; var liq = bruto*(1-ir/100);
      var caixinhaInner = '<div class="field"><label>Juros da caixinha (% ao mês)</label><input id="sCxRate" type="text" inputmode="decimal" value="'+(st.caixinhaRate===""?"":String(st.caixinhaRate).replace(".",","))+'" placeholder="Em branco"></div>'
        + '<div class="field"><label>Imposto de renda (%)</label><input id="sCxIR" type="text" inputmode="decimal" value="'+(st.caixinhaIR? String(st.caixinhaIR).replace(".",","):"0")+'" placeholder="0"></div>'
        + '<div class="kv"><span class="k">Saldo na caixinha</span><span class="v">'+fmtPlain(b.caixinha)+'</span></div>'
        + '<div class="kv"><span class="k">Rendimento bruto no mês</span><span class="v">'+fmtPlain(Math.round(bruto*100)/100)+'</span></div>'
        + '<div class="kv total"><span class="k">Rendimento líquido no mês</span><span class="v">'+fmtPlain(Math.round(liq*100)/100)+"</span></div>";
      /* 5 — Aparência: exatamente como já era (tema + ocultar valores). */
      var curId = themeId(); var curTh = THEMES[curId];
      var aparenciaInner = '<div class="field"><label>Tema do app</label><div class="theme-picker">'
        + '<button type="button" class="theme-field" id="themeField" aria-haspopup="listbox" aria-expanded="false">'
        + '<span class="theme-field-nm" id="themeFieldNm">'+curTh.name+'</span>'
        + '<span class="theme-chev" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>'
        + '</button>'
        + '<div class="theme-list" id="themeList" role="listbox" aria-label="Temas">'
        + THEME_ORDER.map(function(id){
            var th = THEMES[id]; var on = curId===id;
            return '<button type="button" class="theme-row" role="option" aria-selected="'+(on?"true":"false")+'" data-theme="'+id+'">'
              + '<span class="theme-nm">'+th.name+'</span>'
              + '<span class="theme-check" data-check="'+id+'">'+(on?"✓":"")+'</span></button>';
          }).join("") + "</div></div></div>"
        + '<div class="switch-row"><span>Ocultar valores</span><span class="switch"><input type="checkbox" id="sHide"'+(st.hideValues?" checked":"")+'><span class="tr"></span></span></div>';
      /* 6 — Contato: fica aqui, na aba Geral — é onde a pessoa
         procura ajuda (nos grandes apps, a ajuda também mora nas
         configurações/perfil). Uma entrada só: "Contate-nos" abre a
         tela de ajuda, onde moram JUNTOS as perguntas frequentes, o
         formulário de Sugestões e Reclamações, as mensagens já
         enviadas e o e-mail — tudo no mesmo lugar, sem espalhar
         pedaços de contato por outras telas. */
      var contatoInner = '<button class="menu-item" id="sContato"><span class="ic">💬</span>Contate-nos<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
      /* 7 — Privacidade e termos. */
      var legalInner = '<button class="menu-item" id="sPriv">Política de Privacidade<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>'
        + '<button class="menu-item" id="sTermos">Termos de Uso<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
      /* 8 — Apagar dados. */
      var apagarInner = '<button class="btn red-ghost block" id="sWipe">Apagar todos os dados</button>';
      openSheet(sheetHead("Configurações")
        + '<div class="set-tabs" role="tablist" aria-label="Abas das configurações">'
        + '<button type="button" class="on" data-settab="geral" role="tab" aria-selected="true">Geral</button>'
        + '<button type="button" data-settab="aparencia" role="tab" aria-selected="false">Aparência</button>'
        + '<button type="button" data-settab="perfil" role="tab" aria-selected="false">Perfil</button>'
        + '<button type="button" data-settab="categorias" role="tab" aria-selected="false">Categorias</button></div>'
        + '<div class="set-panel on" data-setpanel="geral" role="tabpanel">'
        + sec("Conta e backup", contaInner)
        + sec("Contas", contasInner)
        + sec("Contato", contatoInner)
        + sec("Privacidade e termos", legalInner)
        + sec("Apagar dados", apagarInner)
        + '</div>'
        + '<div class="set-panel" data-setpanel="aparencia" role="tabpanel">'
        + '<div class="set-sec"><div class="set-card">'+aparenciaInner+"</div></div>"
        + '</div>'
        + '<div class="set-panel" data-setpanel="perfil" role="tabpanel">'
        + sec("Perfil — Renda", perfilInner)
        + sec("Caixinha", caixinhaInner)
        + '</div>'
        /* Aba Categorias: o ÚNICO lugar onde se gerencia categorias,
           subcategorias, ícones e as opções das origens (Vendas,
           Serviços, Outras origens, Empréstimo). O conteúdo é montado
           por catPanelHTML() e ligado por bindCatPanel() logo abaixo. */
        + '<div class="set-panel" data-setpanel="categorias" role="tabpanel"><div id="catPanel"></div></div>'
        + '<div class="foot"><button class="btn org" id="sSave">Salvar</button></div>', true);
      /* Abas das Configurações: só troca a visibilidade dos painéis —
         nada é remontado, então o que foi digitado numa aba continua
         lá ao voltar, e o Salvar enxerga os campos das três. */
      var setTabBtns = sheetEl.querySelectorAll("[data-settab]");
      var setPanels = sheetEl.querySelectorAll("[data-setpanel]");
      Array.prototype.forEach.call(setTabBtns, function(btn){
        btn.addEventListener("click", function(){
          var key = btn.getAttribute("data-settab");
          Array.prototype.forEach.call(setTabBtns, function(x){
            var on = x===btn;
            x.classList.toggle("on", on);
            x.setAttribute("aria-selected", on? "true":"false");
          });
          Array.prototype.forEach.call(setPanels, function(p){
            p.classList.toggle("on", p.getAttribute("data-setpanel")===key);
          });
        });
      });
      /* Aba Categorias: monta o painel e, quando openSettings é
         chamado com "categorias", já abre direto nela — é o caminho
         de volta dos editores de categoria/subcategoria/origem. */
      var catPanelEl = document.getElementById("catPanel");
      if(catPanelEl){ catPanelEl.innerHTML = catPanelHTML(); bindCatPanel(); }
      if(tab==="categorias"){
        var catTabBtn = sheetEl.querySelector('[data-settab="categorias"]');
        if(catTabBtn) catTabBtn.click();
      }
      var sLogin = document.getElementById("sLogin");
      if(sLogin) sLogin.addEventListener("click", openLoginSheet);
      var sOut = document.getElementById("sOut");
      if(sOut) sOut.addEventListener("click", cloudSignOut);
      var sContato = document.getElementById("sContato");
      if(sContato) sContato.addEventListener("click", openContatoSheet);
      var sPriv = document.getElementById("sPriv");
      if(sPriv) sPriv.addEventListener("click", openPrivacidade);
      var sTermos = document.getElementById("sTermos");
      if(sTermos) sTermos.addEventListener("click", openTermos);
      var themeField = document.getElementById("themeField");
      var themeList = document.getElementById("themeList");
      if(themeField && themeList){
        themeField.addEventListener("click", function(){
          var open = themeList.classList.toggle("open");
          themeField.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-theme]"), function(el){
        el.addEventListener("click", function(){
          var id = el.getAttribute("data-theme");
          S.settings.theme = id;
          save(); render();
          var th = THEMES[id];
          var nmEl = document.getElementById("themeFieldNm");
          if(nmEl) nmEl.textContent = th.name;
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-theme]"), function(r){
            var rid = r.getAttribute("data-theme");
            r.setAttribute("aria-selected", rid===id ? "true" : "false");
            var chk = r.querySelector("[data-check]");
            if(chk) chk.textContent = rid===id ? "✓" : "";
          });
          if(themeList) themeList.classList.remove("open");
          if(themeField) themeField.setAttribute("aria-expanded","false");
          toast("Tema aplicado: "+th.name);
        });
      });
      /* Tipo de renda do Perfil: ao trocar o tipo, aparecem só os
         impostos daquele tipo, os rótulos de valor/dia acompanham o
         tipo e a linha do líquido recalcula na hora a partir do que
         está digitado nos campos (sem salvar nada ainda). */
      var incTypeSel = document.getElementById("sIncType");
      function refreshIncNet(){
        var box = document.getElementById("incNet");
        if(!box || !incTypeSel) return;
        var t = incTypeSel.value;
        var meta = INCOME_TYPES[t] || INCOME_TYPES.salario;
        var aposAutoEl = document.getElementById("sAposAuto");
        var apos65El = document.getElementById("sApos65");
        var draft = {
          incomeType: t,
          salaryINSS: fieldVal("sINSS"), salaryFGTS: fieldVal("sFGTS"),
          plINSS: fieldVal("sPlINSS"), plIRRF: fieldVal("sPlIRRF"),
          pensaoIRRF: fieldVal("sPenIRRF"), aposIRRF: fieldVal("sAposIRRF"),
          aposAutoIR: !!(aposAutoEl && aposAutoEl.checked),
          apos65: !!(apos65El && apos65El.checked)
        };
        var gross = parseVal(fieldVal("sSal"));
        var irCalcEl = document.getElementById("aposIRVal");
        if(irCalcEl) irCalcEl.textContent = fmtPlain(calcAposIRRF(gross, draft.apos65));
        var d = incomeDiscounts(draft, gross);
        var net = Math.round((gross-d)*100)/100;
        box.innerHTML = (gross>0 && d>0)
          ? '<div class="kv"><span class="k">'+meta.label+' líquido (após os descontos)</span><span class="v">'+fmtPlain(net)+"</span></div>"
          : "";
      }
      if(incTypeSel){
        incTypeSel.addEventListener("change", function(){
          var t = incTypeSel.value;
          var meta = INCOME_TYPES[t] || INCOME_TYPES.salario;
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-inctax]"), function(el){
            el.style.display = el.getAttribute("data-inctax")===t ? "" : "none";
          });
          var salLbl = document.getElementById("sSalLbl");
          if(salLbl) salLbl.textContent = meta.label+" mensal (R$)";
          var dayLbl = document.getElementById("sDayLbl");
          if(dayLbl) dayLbl.textContent = meta.dayLabel;
          refreshIncNet();
        });
        ["sSal","sINSS","sFGTS","sPlINSS","sPlIRRF","sPenIRRF","sAposIRRF"].forEach(function(id){
          var el = document.getElementById(id);
          if(el) el.addEventListener("input", refreshIncNet);
        });
      }
      /* Aposentadoria: o interruptor "Recebo acima do limite de
         isenção" troca o IRRF digitado à mão pelo IR calculado na
         hora; o de 65+ liga a parcela isenta extra no cálculo. Os
         dois só mudam a tela e a prévia do líquido — nada é salvo
         até tocar em Salvar, e o IRRF manual guardado não é tocado. */
      var aposAutoSw = document.getElementById("sAposAuto");
      var apos65Sw = document.getElementById("sApos65");
      function syncAposMode(){
        var on = !!(aposAutoSw && aposAutoSw.checked);
        var man = document.getElementById("aposManual");
        var box = document.getElementById("aposAutoBox");
        if(man) man.style.display = on? "none":"";
        if(box) box.style.display = on? "":"none";
        refreshIncNet();
      }
      if(aposAutoSw) aposAutoSw.addEventListener("change", syncAposMode);
      if(apos65Sw) apos65Sw.addEventListener("change", refreshIncNet);
      syncAposMode();
      document.getElementById("sSave").addEventListener("click", function(){
        /* As três abas estão no DOM ao mesmo tempo: salva todos os
           campos presentes de uma vez (nome, tipo de renda, valor,
           dia, impostos de todos os tipos, caixinha e ocultar
           valores). Nenhum campo de saldo entra aqui — saldo só
           muda por lançamento. Os valores antigos de renda extra
           (extraIncomeAmount/extraIncomeDay) NÃO são tocados: o
           campo saiu da tela, mas o dado guardado continua o mesmo. */
        st.userName = fieldVal("sName").trim();
        st.bankName = fieldVal("sBank");
        st.incomeType = incTypeSel && INCOME_TYPES[incTypeSel.value] ? incTypeSel.value : incomeType();
        st.salaryAmount = fieldVal("sSal");
        st.salaryDay = Math.min(31, Math.max(1, parseInt(fieldVal("sDay"),10)||30));
        st.salaryINSS = fieldVal("sINSS");
        st.salaryFGTS = fieldVal("sFGTS");
        st.plINSS = fieldVal("sPlINSS");
        st.plIRRF = fieldVal("sPlIRRF");
        st.pensaoIRRF = fieldVal("sPenIRRF");
        st.aposIRRF = fieldVal("sAposIRRF");
        var sAposAutoEl = document.getElementById("sAposAuto");
        var sApos65El = document.getElementById("sApos65");
        st.aposAutoIR = !!(sAposAutoEl && sAposAutoEl.checked);
        st.apos65 = !!(sApos65El && sApos65El.checked);
        st.caixinhaRate = fieldVal("sCxRate");
        st.caixinhaIR = parseVal(fieldVal("sCxIR"));
        var sh = document.getElementById("sHide");
        if(sh) st.hideValues = sh.checked;
        save(); closeSheet(); render(); toast("Configurações salvas.");
      });
      var wipe = document.getElementById("sWipe");
      if(wipe) wipe.addEventListener("click", function(){
        if(wipe.getAttribute("data-arm")){
          S = blankState(); save(); closeSheet(); curTab="inicio"; render(); toast("Tudo apagado. App zerado.");
        } else { wipe.setAttribute("data-arm","1"); wipe.textContent = "Toque de novo para confirmar"; }
      });
    }

    /* ================= Categorias: aba das Configurações =================
       Um só lugar para gerenciar tudo: categorias de Receitas e de
       Despesas (com subcategorias, ícone e cor) e as opções das
       origens da venda (Vendas, Serviços, Outras origens e as contas
       do Empréstimo). Toda tela de editar ou excluir diz com todas as
       letras O QUE está sendo alterado e DE ONDE: o nome do item e o
       grupo a que ele pertence. Nada disso muda lançamentos, dívidas
       ou valores já gravados — só as listas de escolha. */
    var catTab = "in";          // in | out | origens (sub-abas do painel)
    var catExpanded = null;     // "tipo:Nome" da categoria expandida
    var catReturn = "settings"; // para onde o editor de categoria volta
    var catDetailCtx = null;    // {type, name} aberto a partir de um gráfico
    var grafMonth = null;       // mês exibido na aba Gráficos
    var evoPeriod = "dia";      // período da Evolução: dia | semana | mes | ano

    function typeLabel(type){ return type==="in"? "Receitas" : "Despesas"; }
    function catCircleHTML(type, c, sm){
      return '<span class="cat-circ'+(sm? " sm":"")+'" style="background:'+catColor(c.name)+'">'+catIcon(type, c.name)+"</span>";
    }
    function subCircleHTML(type, catName, sub){
      var m = subMetaFor(type, catName, sub);
      var col = m.color || catColor(catName);
      var ic = m.icon || "🏷️";
      return '<span class="cat-circ sm" style="background:'+col+'">'+esc(ic)+"</span>";
    }
    function catMonthTotal(type, name, mk){
      var tot = 0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado") return;
        if(type==="in" && t.type!=="in") return;
        if(type==="out" && t.type!=="out") return;
        if(resolveCatName(type, t.category)===name) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }
    function subMonthTotal(type, catName, sub, mk){
      var tot = 0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado" || !t.subcategory) return;
        if(type==="in" && t.type!=="in") return;
        if(type==="out" && t.type!=="out") return;
        if(resolveCatName(type, t.category)!==catName) return;
        if(resolveSubName(type, catName, t.subcategory)===sub) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }

    function catRowHTML(type, c){
      var mk = curMonthKey();
      var tot = catMonthTotal(type, c.name, mk);
      var expanded = catExpanded === type + ":" + c.name;
      var html = '<div class="cat-block"><div class="cat-top">'
        + '<button class="cat-head" data-catexp="'+esc(c.name)+'" data-ctype="'+type+'">'
        + catCircleHTML(type, c)
        + '<span style="flex:1;min-width:0"><span class="nm" style="display:block">'+esc(c.name)+(c.builtin? "" : '<span class="pill-tag">Criada por você</span>')+'</span>'
        + '<span class="mt" style="display:block">'+fmt(tot)+" em "+monthName(mk).split(" de ")[0]+"</span></span>"
        + '<span class="chev">'+(expanded? "▾":"▸")+"</span></button>"
        + '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções da categoria '+esc(c.name)+'" aria-expanded="false">⋮</button>'
        + '<div class="kebab-menu" hidden>'
        + '<button class="kebab-item" data-catact="edit" data-name="'+esc(c.name)+'" data-type="'+type+'">Editar</button>'
        + '<button class="kebab-item" data-catact="newsub" data-name="'+esc(c.name)+'" data-type="'+type+'">Nova subcategoria</button>'
        + '<button class="kebab-item danger" data-catact="del" data-name="'+esc(c.name)+'" data-type="'+type+'">Excluir</button>'
        + "</div></div></div>";
      if(expanded){
        html += '<div class="cat-subs">';
        if(!c.subs.length) html += '<div style="color:var(--mut);font-size:13.5px;padding:6px 0">Sem subcategorias.</div>';
        c.subs.forEach(function(s){
          html += '<div class="sub-block">'+subCircleHTML(type, c.name, s)
            + '<span class="nm">'+esc(s)+'</span><span class="vl">'+fmt(subMonthTotal(type, c.name, s, mk))+"</span>"
            + '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções da subcategoria '+esc(s)+'" aria-expanded="false">⋮</button>'
            + '<div class="kebab-menu" hidden>'
            + '<button class="kebab-item" data-subact="edit" data-cat="'+esc(c.name)+'" data-sub="'+esc(s)+'" data-type="'+type+'">Editar</button>'
            + '<button class="kebab-item danger" data-subact="del" data-cat="'+esc(c.name)+'" data-sub="'+esc(s)+'" data-type="'+type+'">Excluir</button>'
            + "</div></div></div>";
        });
        html += '<button class="cat-add-sub" data-subnew="'+esc(c.name)+'" data-type="'+type+'">+ Nova subcategoria</button>';
        html += "</div>";
      }
      return html + "</div>";
    }

    function originRowHTML(group, id, label, tag, manageable){
      var html = '<div class="cat-block"><div class="cat-top">'
        + '<div class="cat-head" style="cursor:default"><span class="cat-circ sm" style="background:var(--chip);color:var(--txt)">🏷️</span>'
        + '<span style="flex:1;min-width:0"><span class="nm" style="display:block">'+esc(label)+(tag? '<span class="pill-tag">'+tag+"</span>" : "")+"</span></span></div>";
      if(manageable){
        html += '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções de '+esc(label)+'" aria-expanded="false">⋮</button>'
          + '<div class="kebab-menu" hidden>'
          + '<button class="kebab-item" data-orgact="edit" data-id="'+esc(id)+'" data-group="'+group+'">Editar</button>'
          + '<button class="kebab-item danger" data-orgact="del" data-id="'+esc(id)+'" data-group="'+group+'">Excluir</button>'
          + "</div></div>";
      }
      return html + "</div></div>";
    }
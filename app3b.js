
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

    /* ================= Quem somos =================
       Folha discreta do criador, aberta pelo item "Quem somos" no fim
       da aba Geral das Configurações: foto do LinkedIn, nome completo
       e o link do perfil. Nenhum dado do app é tocado. */
    function openQuemSomos(){
      var html = sheetHead("Quem somos") + '<div class="quem-box">'
        + '<img class="quem-photo" src="data:image/jpeg;base64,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" alt="Foto de Irenildo Raimundo de Sales Pereira Junior">'
        + '<div class="quem-name">Irenildo Raimundo de Sales Pereira Junior</div>'
        + '<div class="quem-desc">Criador do Your DC — desenvolvedor de apps, análise de dados e marketing digital.</div>'
        + '<a class="quem-link" href="https://www.linkedin.com/in/irenildojunior" target="_blank" rel="noopener noreferrer">Ver perfil no LinkedIn <span aria-hidden="true">›</span></a>'
        + '</div>';
      openSheet(html);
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
      /* 9 — Quem somos: um item discreto no fim da aba Geral, no mesmo
         padrão dos itens de Privacidade/Termos. Ao clicar, abre a
         folha do criador (foto, nome e link do LinkedIn) — nenhum
         dado do app muda. */
      var quemInner = '<button class="menu-item" id="sQuem">Quem somos<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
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
        + sec("Quem somos", quemInner)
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
      var sQuem = document.getElementById("sQuem");
      if(sQuem) sQuem.addEventListener("click", openQuemSomos);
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

    function migrateSalaryToRecurring(){
      if(S.settings.salaryMigrated) return;
      var st = S.settings;
      var gross = parseVal(st.salaryAmount);
      var net = Math.round((gross - incomeDiscounts(st, gross))*100)/100;
      if(net>0 && incomeTemplateTxs().length===0){
        var day = parseInt(st.salaryDay,10)||30;
        var now = new Date();
        var dim = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate();
        var date = now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(Math.min(day, dim));
        if(now.getDate() > Math.min(day, dim)) date = addMonths(date, 1);
        /* Se o salário deste mês já foi recebido, o modelo começa no
           mês que vem — senão o mês atual teria o previsto e o
           recebido ao mesmo tempo. */
        var gotThisMonth = S.txs.some(function(t){ return t.kind==="salario" && monthKey(t.date)===curMonthKey() && t.status==="realizado"; });
        if(gotThisMonth && monthKey(date)===curMonthKey()) date = addMonths(date, 1);
        var label = LEGACY_INCOME_LABELS[st.incomeType] || "Salário";
        var cat = INCOME_PROFILE_CATS.indexOf(label)>=0 ? label : "Fixa mensal";
        var sub = cat==="Fixa mensal" ? label : "";
        S.txs.push({id:uid(), type:"in", kind:"salario", desc:label, amount:net,
          category:cat, subcategory:sub, account:"conta", date:date, time:nowTime(), status:"previsto",
          repeat:"mensal", multiGroup:null, loanId:null, billId:null, created:Date.now()});
      }
      S.settings.salaryMigrated = true;
      save();
    }
    /* Próxima ocorrência de renda fixa ainda por receber neste mês:
       lê o lançamento recorrente (a data dele é a próxima ocorrência).
       Já recebeu neste mês (recibo ligado ao modelo, ou lançamento
       realizado de salário) → não há pendência. Sem lançamento
       recorrente de renda fixa, não há nada a receber. */
    function salaryPending(){
      var mk = curMonthKey();
      var list = incomeTemplateTxs();
      for(var i=0;i<list.length;i++){
        var t = list[i];
        var days = grafOccDays(t.date, t.repeat, mk);
        if(!days.length) continue;
        var due = mk+"-"+pad(days[0]);
        var got = S.txs.some(function(x){
          if(x.status!=="realizado" || monthKey(x.date)!==mk) return false;
          if(x.templateId===t.id) return true;
          return t.kind==="salario" && x.kind==="salario";
        });
        if(got) continue;
        return {amount:t.amount, dueDate:due, label:incomeTemplateLabel(t)||t.category, txId:t.id};
      }
      return null;
    }
    /* Cartão da renda fixa ainda por receber (salário, pró-labore
       etc.), com Recebi / Não recebi. Fica no topo da aba Clientes,
       para a confirmação da renda continuar a um toque. Os botões
       guardam os mesmos ids (salaryGot / salaryNot) que o bindView
       já liga. Só valor e vencimento: sem bruto, sem INSS, sem FGTS,
       sem IR — a renda agora é o valor líquido lançado. */
    function salaryPendingCardHTML(){
      var sp = salaryPending();
      if(!sp) return "";
      return '<div class="sec-title">A receber</div><div class="card" style="padding-top:6px;padding-bottom:6px">'
        + '<div class="person"><span class="avatar" style="background:var(--grn)">'+catIcon("in",sp.label)+'</span>'
        + '<span class="tx-main"><span class="nm" style="font-size:16px;font-weight:700">'+esc(sp.label)+'</span><div class="mt" style="color:var(--mut);font-size:13px">Vence '+dstr(sp.dueDate)+'</div></span>'
        + '<span class="vl"><span class="a">'+fmt(sp.amount)+'</span><div class="src">'+esc(sp.label)+'</div></span></div>'
        + '<div class="btnrow"><button class="btn grn" id="salaryGot">Recebi</button><button class="btn ghost" id="salaryNot">Não recebi</button></div>'
        + "</div>";
    }
    /* Confirmar o recebimento da renda fixa: a pessoa digita QUANTO
       recebeu (o valor pode ser diferente do previsto) e confirma.
       Grava a entrada realizada na Conta Corrente, ligada ao modelo
       (templateId), e avança o modelo recorrente para o mês que vem —
       sem o avanço, o mês atual teria o previsto e o recebido ao
       mesmo tempo (duplicaria). */
    function openSalaryGotSheet(){
      var sp = salaryPending(); if(!sp) return;
      openSheet(
        '<h3>Receber '+esc(sp.label)+'</h3>'
        + '<div class="kv"><span class="k">Previsto</span><span class="v">'+fmt(sp.amount)+'</span></div>'
        + '<div class="field"><label>Quanto você recebeu? (R$)</label><input id="salGotAmt" type="text" inputmode="decimal" value="'+fmtMoneyInput(sp.amount)+'"></div>'
        + '<div class="btnrow"><button class="btn grn" id="salGotOk">Confirmar recebimento</button><button class="btn ghost" id="salGotCancel">Cancelar</button></div>'
      );
      var amtEl = document.getElementById("salGotAmt");
      if(amtEl && amtEl.focus) amtEl.focus();
      document.getElementById("salGotCancel").addEventListener("click", closeSheet);
      document.getElementById("salGotOk").addEventListener("click", function(){
        var amt = parseVal(amtEl? amtEl.value : "");
        if(!(amt>0)){ toast("Coloque o valor recebido."); return; }
        var tpl = null;
        S.txs.forEach(function(x){ if(x.id===sp.txId) tpl = x; });
        S.txs.push({id:uid(), type:"in", kind:"salario", desc:sp.label, amount:Math.round(amt*100)/100,
          category:tpl? tpl.category : sp.label, subcategory:tpl? (tpl.subcategory||"") : "", account:"conta",
          date:todayStr(), time:nowTime(), status:"realizado", templateId:sp.txId, created:Date.now()});
        /* Avança o modelo para o próximo mês (o vencimento que vem):
           o modelo é sempre a PRÓXIMA ocorrência. */
        if(tpl) tpl.date = addMonths(sp.dueDate, 1);
        save(); closeSheet(); render();
        toast("Recebimento de "+sp.label+" registrado na Conta Corrente.");
      });
    }
    /* ================= View: Clientes =================
       Lista de TODOS os clientes cadastrados (com ou sem dívida), em
       ordem alfabética — é só a ordem de exibição, nenhum dado muda.
       Tocar no nome/avatar abre o perfil do cliente, como nas outras
       abas — é só pelo perfil (ou pela busca acima) que se adiciona
       dívida ou juros a um cliente. Editar e Excluir ficam dentro do
       menu dos três pontos, no canto de cada cartão:
       - Editar abre o formulário com nome e dados do cliente (o juros
         não mora no cliente: é escolhido em cada dívida);
       - Excluir pede confirmação e apaga junto as dívidas e os
         recebimentos daquele cliente (ver deleteClient).
       A busca filtra a lista por nome (sem diferenciar acento ou
       maiúsculas) ou por CPF (só os números, com ou sem pontuação) —
       é só exibição: nenhum dado muda. */
    function clientSearchNorm(v){
      return String(v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    function viewClientes(){
      /* A busca fica no topo da aba, logo abaixo do título e antes de
         qualquer outra coisa: está sempre visível (inclusive quando a
         lista está vazia ou a busca não encontra ninguém), filtrando
         por nome ou CPF. */
      var html = salaryPendingCardHTML()
        + '<div class="sec-title">Clientes</div>'
        + '<div class="client-search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>'
        + '<input id="clientSearchInput" type="search" autocomplete="off" placeholder="Buscar por nome ou CPF" value="'+esc(clientSearch)+'" aria-label="Buscar cliente por nome ou CPF"></div>'
        + '<div class="btnrow"><button class="btn ghost" id="addDebtBtn" style="flex:1">+ Adicionar venda</button><button class="btn ghost" id="addClientBtn" style="flex:1">+ Adicionar cliente</button></div>';
      if(S.clients.length===0){
        html += '<div class="card"><div class="empty">Nenhum cliente ainda.</div></div>';
        return html;
      }
      var q = clientSearchNorm(clientSearch).trim();
      var qDigits = digitsOnly(clientSearch);
      var list = S.clients.slice().sort(function(a,b){ return clientSearchNorm(a.name).localeCompare(clientSearchNorm(b.name), "pt-BR"); });
      if(q || qDigits){
        list = list.filter(function(c){
          if(q && clientSearchNorm(c.name).indexOf(q)>=0) return true;
          if(qDigits && digitsOnly(c.cpf).indexOf(qDigits)>=0) return true;
          return false;
        });
      }
      if(list.length===0){
        html += '<div class="card"><div class="empty">Nenhum cliente encontrado para \u201c'+esc(clientSearch)+'\u201d.</div></div>';
        return html;
      }
      html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
      list.forEach(function(c, i){
        /* 1.3.11: na lista só nome e status (Atrasada/Em dia).
           Valor e quantidade de dívidas só ao clicar no cliente. */
        var hasOver = S.loans.some(function(l){ return l.clientId===c.id && l.status==="aberto" && l.dueDate<todayStr(); });
        html += '<div class="client-block"><div class="client-top">'
          + '<button class="client-head" data-client="'+c.id+'"><span class="avatar'+(i%2?" alt":"")+'">'+esc(initials(c.name))+'</span>'
          + '<span class="tx-main"><span class="nm">'+esc(c.name)+'</span></span>'
          + '<span class="vl">'+(hasOver
              ? '<span class="status-badge over">Atrasada</span>'
              : '<span class="status-badge okb">Em dia</span>')
          + "</span></button>"
          + '<span class="client-menu-wrap">'
          + '<button class="client-menu-btn" data-client-menu="'+c.id+'" aria-label="Mais opções de '+esc(c.name)+'" aria-haspopup="true" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button>'
          + '<span class="client-menu" role="menu" hidden>'
          + '<button class="client-menu-item" role="menuitem" data-client-edit="'+c.id+'">Editar</button>'
          + '<button class="client-menu-item danger" role="menuitem" data-client-del="'+c.id+'">Excluir</button>'
          + "</span></span>"
          + "</div></div>";
      });
      html += "</div>";
      return html;
    }
    function initials(name){
      var p = String(name||"?").trim().split(/\s+/);
      return (p[0].charAt(0) + (p.length>1?p[p.length-1].charAt(0):"")).toUpperCase();
    }

    /* ================= View: Pagar =================
       Divisões da aba, nesta ordem:
       - Atrasadas: contas que venceram e não foram pagas, com o
         selo "Atrasada · há X dias" bem visível na linha;
       - Contas a pagar: as que ainda vão vencer — contas normais
         e recorrentes juntas, como sempre;
       - Contas pagas: as já pagas, fora da lista de contas a
         pagar. Conta paga também não entra em nenhum total de
         contas a pagar (Início, Projeção e Gráficos só somam as
         não pagas, pelo que falta pagar).
       É só a exibição dos mesmos dados: nenhum valor muda. */
    function viewPagar(){
      var open = S.bills.filter(function(b){ return !b.paid; });
      var paid = S.bills.filter(function(b){ return b.paid; });
      var invoices = cardInvoices();
      var addContaBtn = '<div style="margin:4px 0 12px"><button class="btn org block" data-addconta="1">Adicionar conta</button></div>';
      if(S.bills.length===0 && !invoices.length) return '<div class="sec-title">Contas a pagar</div>' + addContaBtn + '<div class="card"><div class="empty">Nenhuma conta por aqui.</div></div>';
      var t0 = todayStr();
      function billRow(b){
        var rest = Math.round((b.amount-(b.paidAmount||0))*100)/100;
        var over = !b.paid && b.dueDate<t0;
        var daysOver = over? Math.round((Date.parse(t0)-Date.parse(b.dueDate))/86400000) : 0;
        return '<div class="person"><span class="tx-ic" style="background:'+catColor(b.category||"Outros gastos")+'33">'+catIcon("out", b.category||"Outros gastos")+'</span>'
          + '<span class="tx-main"><span class="nm" style="font-size:15.5px">'+esc(b.desc)+'</span><div class="mt">'+(b.paid? "Paga em "+dstr(b.paidDate||b.dueDate) : "Vence "+dstr(b.dueDate))+((b.repeat && b.repeat!=="none")? " · Repetição: "+nrRepeatLabel(b.repeat) : "")+'</div>'
          + (over? '<div style="margin-top:5px"><span class="status-badge over">Atrasada'+(daysOver>0? " · há "+daysOver+(daysOver===1? " dia":" dias") : "")+'</span></div>' : "")
          + '</span>'
          + '<span class="vl"><span class="a">'+fmt(b.paid? b.amount : rest)+'</span>'
          + (b.paid? "" : '<div style="margin-top:6px"><button class="btn org" style="min-height:38px;padding:7px 16px" data-paybill="'+b.id+'">Pagar</button></div>')
          + "</span></div>";
      }
      var byDue = function(a,b){ return a.dueDate<b.dueDate?-1:1; };
      var overdue = open.filter(function(b){ return b.dueDate<t0; });
      var upcoming = open.filter(function(b){ return b.dueDate>=t0; });
      var html = addContaBtn;
      if(invoices.length){
        html += '<div class="sec-title">Faturas de cartão</div><div class="card" style="padding-top:6px;padding-bottom:6px">';
        invoices.forEach(function(iv){
          var card = cardById(iv.cardId);
          var over = iv.dueDate<t0;
          html += '<div class="tx"><span class="tx-dot out"></span>'
            + '<span class="tx-main"><span class="nm" style="font-size:15.5px">Fatura '+(card? esc(card.name) : "Cartão")+' · '+esc(monthName(iv.mk))+'</span><div class="mt">Vence '+dstr(iv.dueDate)+'</div>'
            + (over? '<div style="margin-top:5px"><span class="status-badge over">Atrasada</span></div>' : "")
            + '</span>'
            + '<span class="vl"><span class="a">'+fmt(iv.amount)+'</span>'
            + '<div style="margin-top:6px"><button class="btn org" style="min-height:38px;padding:7px 16px" data-paycardinv="'+iv.cardId+'" data-inv-mk="'+iv.mk+'">Pagar</button></div>'
            + '</span></div>';
        });
        html += "</div>";
      }
      if(overdue.length){
        html += '<div class="sec-title">Atrasadas</div><div class="card" style="padding-top:6px;padding-bottom:6px">';
        overdue.sort(byDue).forEach(function(b){ html += billRow(b); });
        html += "</div>";
      }
      html += '<div class="sec-title">Contas a pagar</div>';
      if(upcoming.length){
        html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
        upcoming.sort(byDue).forEach(function(b){ html += billRow(b); });
        html += "</div>";
      } else {
        html += '<div class="card"><div class="empty">'+(overdue.length? "Nenhuma outra conta a pagar." : "Nenhuma conta a pagar. Tudo em dia.")+'</div></div>';
      }
      if(paid.length){
        html += '<div class="sec-title">Contas pagas</div><div class="card" style="padding-top:6px;padding-bottom:6px">';
        paid.slice(-8).reverse().forEach(function(b){ html += billRow(b); });
        html += "</div>";
      }
      return html;
    }

    /* ================= View: Ativos ================= */
    /* Corpo de uma categoria: a lista de itens dela (clientes com
       dívida, saldo da caixinha ou os bens cadastrados, com valores). */
    function assetCatBodyHTML(cat){
      var html = "";
      if(cat.id==="clientes"){
        var withLoans = S.clients.filter(function(c){ return clientTotals(c.id).total>0; });
        var pend = pendingIncomeTxs();
        if(!withLoans.length && !pend.length) html += '<div class="empty">Nenhum valor a receber.</div>';
        withLoans.forEach(function(c, i){
          var tt = clientTotals(c.id);
          var meta = "Principal "+fmtPlain(tt.principal)+(tt.juros>0? " · Juros "+fmtPlain(tt.juros):"");
          html += '<button class="asset-item" data-client="'+c.id+'"><span class="avatar'+(i%2?" alt":"")+'" style="width:38px;height:38px;font-size:14px">'+esc(initials(c.name))+'</span>'
            + '<span class="main"><span class="nm">'+esc(c.name)+'</span><span class="mt" style="display:block">'+meta+'</span></span>'
            + '<span class="vl">'+fmt(tt.total)+'</span></button>';
        });
        /* Entradas ainda por receber (lançamentos Previsto, como a
           venda que ficou para receber): aparecem aqui no grupo
           A receber, junto das dívidas dos clientes, e o valor delas
           já está somado no total do grupo (não entra no Total em
           ativos). Tocar numa linha abre o lançamento. */
        pend.forEach(function(t){
          var meta2 = esc(t.category||"Entrada")+" · Previsto · "+dstr(t.date);
          html += '<button class="asset-item" data-tx="'+t.id+'"><span class="avatar" style="background:var(--grn);width:38px;height:38px;font-size:14px">'+catIcon("in", t.category||"")+'</span>'
            + '<span class="main"><span class="nm">'+esc(t.desc||t.category||"Entrada")+'</span><span class="mt" style="display:block">'+meta2+'</span></span>'
            + '<span class="vl">'+fmt(t.amount)+'</span></button>';
        });
      } else if(cat.id==="caixinha" || cat.id==="conta" || cat.id==="dinheiro"){
        var b = balances();
        var bv = cat.id==="caixinha"? b.caixinha : cat.id==="conta"? b.conta : b.dinheiro;
        html += '<div class="asset-item"><span class="main"><span class="nm">'+esc(cat.name)+'</span><span class="mt" style="display:block">Saldo atual</span></span><span class="vl">'+fmt(bv)+'</span></div>';
      } else {
        var items = assetsByCategory(cat.id);
        if(!items.length) html += '<div class="empty">Nenhum item.</div>';
        /* Itens agrupados pelo TIPO dentro da categoria: cada tipo
           vira uma subseção com o nome do tipo e o subtotal dele, e os
           itens daquele tipo embaixo — em Automóveis, Moto com as
           motos e Carro com os carros; em Imóveis, Casa, Casa de
           praia, Apartamento, Fazenda, Sítio, Chácara, Terreno...; em
           Finanças e Outros bens, o tipo de cada item manda. A ordem
           das subseções é a ordem dos tipos da categoria; tipo fora da
           lista vai depois dos listados. Quando a categoria só tem um
           tipo (ou nenhum item tem tipo), a lista fica como sempre,
           sem subseção. É só exibição: nenhum dado ou valor muda. */
        var types = ASSET_TYPES[cat.id] || [];
        var byType = {}, order = [];
        items.forEach(function(a){
          var key = a.type || "";
          if(!byType[key]){ byType[key] = []; order.push(key); }
          byType[key].push(a);
        });
        var keys = types.filter(function(t){ return !!byType[t]; })
          .concat(order.filter(function(k){ return k && types.indexOf(k)<0; }))
          .concat(order.indexOf("")>=0? [""] : []);
        var grouped = keys.length>1 || (keys.length===1 && keys[0]!=="");
        keys.forEach(function(key){
          if(grouped && key){
            var sub = 0;
            byType[key].forEach(function(a){ sub += assetValue(a); });
            html += '<div class="asset-type-head"><span>'+esc(key)+'</span><span>'+fmt(Math.round(sub*100)/100)+'</span></div>';
          }
          byType[key].forEach(function(a){
            var meta = "";
            if(!grouped && a.type) meta = esc(a.type);
            if(cat.id==="acoes" && a.qty) meta = (meta? meta+" · ":"") + esc(String(a.qty).replace(".",","))+" × "+fmtPlain(a.unitValue||0);
            if(a.obs) meta = meta? meta+" · "+esc(a.obs) : esc(a.obs);
            html += '<button class="asset-item" data-assetitem="'+a.id+'"><span class="main"><span class="nm">'+esc(a.name)+'</span>'
              + (meta? '<span class="mt" style="display:block">'+meta+'</span>' : "")
              + '</span><span class="vl">'+fmt(assetValue(a))+'</span></button>';
          });
        });
      }
      return html;
    }
    /* Grupo da aba Ativos (A receber, Finanças, Automóveis, Imóveis, Outros bens):
       o cabeçalho é um botão com SÓ o nome do grupo e o valor total —
       sem linha nem rótulo de "total" a mais. Começa recolhido; ao
       clicar, abre e mostra TODAS as categorias do grupo, com os itens
       e os valores na hora (a fazenda em Imóveis, a moto em
       Automóveis). Categoria zerada aparece também, com R$ 0,00 e a
       lista vazia — nada fica escondido. Clicar de novo recolhe. É só
       exibição: nenhum dado ou valor muda. O grupo A receber mostra
       o valor, mas não entra no Total em ativos (0.90) — dinheiro
       a receber não está na mão. */
    function assetGroupHTML(group){
      var gt = assetGroupTotal(group);
      var open = !!assetsGroupOpen[group.id];
      var html = '<button type="button" class="asset-group-head" data-assetgroup="'+group.id+'" aria-expanded="'+(open?"true":"false")+'">'
        + '<span class="g-ic" aria-hidden="true">'+assetGroupIcon(group)+'</span>'
        + '<span class="g-nm">'+esc(group.name)+'</span>'
        + '<span class="g-vl">'+fmt(gt)+'</span>'
        + '<span class="g-chev" aria-hidden="true">'+(open?"▾":"▸")+'</span></button>';
      if(open){
        group.cats.forEach(function(cid){
          var cat = null;
          for(var i=0;i<ASSET_CATS.length;i++) if(ASSET_CATS[i].id===cid) cat = ASSET_CATS[i];
          if(!cat) return;
          html += '<div class="card asset-cat"><div class="asset-subhead">'
            + '<span class="asset-ic">'+assetIcon(cat)+'</span><span class="nm">'+esc(cat.name)+'</span>'
            + '<span class="vl">'+fmt(categoryTotal(cat.id))+'</span></div>'
            + '<div class="asset-body">'+assetCatBodyHTML(cat)+'</div></div>';
        });
      }
      return html;
    }
    function viewAtivos(){
      var total = totalAssets();
      var html = '<div class="card asset-total-card"><div class="asset-total-label">Total em ativos</div>'
        + '<div class="asset-total-val">'+fmt(total)+'</div></div>'
        + '<div class="btnrow"><button class="btn org block" id="addAssetBtn">+ Adicionar ativo</button></div>';
      /* Grupos recolhíveis, todos no mesmo estilo de linha simples:
         A receber, Finanças, Automóveis, Imóveis e Outros
         bens — clicar abre e mostra o conteúdo do grupo. */
      ASSET_GROUPS.forEach(function(group){
        html += assetGroupHTML(group);
      });
      return html;
    }

    /* ================= View: Análise ================= */
    function viewAnalise(){
      var html = donutHTML();
      // evolução 6 meses
      var months = [];
      var now = new Date();
      for(var i=5;i>=0;i--){
        var d = new Date(now.getFullYear(), now.getMonth()-i, 1);
        months.push(d.getFullYear()+"-"+pad(d.getMonth()+1));
      }
      var maxV = 1;
      var sums = months.map(function(mk){
        var inc=0, out=0;
        S.txs.forEach(function(t){ if(monthKey(t.date)===mk && t.status==="realizado"){ if(t.type==="in") inc+=t.amount; else if(t.type==="out") out+=t.amount; } });
        maxV = Math.max(maxV, inc, out);
        return {mk:mk, inc:inc, out:out};
      });
      html += '<div class="card"><h2 style="font-size:19px;margin:0 0 4px">Evolução dos últimos meses</h2><div class="evo">';
      sums.forEach(function(s){
        html += '<div class="col"><div class="bars"><div class="b1" style="height:'+Math.round(s.inc/maxV*88)+'px"></div><div class="b2" style="height:'+Math.round(s.out/maxV*88)+'px"></div></div><div class="ml">'+s.mk.split("-")[1]+"/"+s.mk.split("-")[0].slice(2)+"</div></div>";
      });
      html += '</div><div style="display:flex;gap:16px;font-size:13px;color:var(--mut)"><span><span style="color:var(--grn)">■</span> Entradas</span><span><span style="color:var(--red)">■</span> Saídas</span></div></div>';
      // fixas x variáveis
      var mk = curMonthKey(); var fixas=0, variaveis=0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.type!=="out" || t.status!=="realizado") return;
        if(["Moradia"].indexOf(t.category)>=0) fixas+=t.amount; else variaveis+=t.amount;
      });
      var tot = fixas+variaveis;
      if(tot>0){
        html += '<div class="card"><h2 style="font-size:19px;margin:0 0 6px">Despesas do mês</h2>'
          + barRow("Fixas (moradia)", fixas, tot) + barRow("Variáveis", variaveis, tot) + "</div>";
      }
      return html;
    }
    function barRow(label, val, total){
      var pc = total>0? Math.round(val/total*100):0;
      return '<div class="bar-row"><div class="top"><span>'+esc(label)+'</span><span><b>'+fmt(val)+'</b> · '+pc+'%</span></div><div class="bar-track"><div class="bar-fill" style="width:'+pc+'%"></div></div></div>';
    }

    /* ================= Projeção: série mensal, gráfico e detalhes ================= */
    function projPeriodLabel(n){
      return n===1? "próximo mês" : n===12? "12 meses" : "próximos "+n+" meses";
    }
    /* 1.3.0: recorrência sem duplicar — modelo previsto + lançamento
       realizado da mesma recorrência (ex.: salário) projetam UMA vez. */
    function recurringTemplates(){
      var seen={}, out=[];
      var sorted=S.txs.filter(function(x){return x.type!=="transfer"&&x.repeat&&x.repeat!=="none";})
        .sort(function(a,b){return (a.status==="previsto"?0:1)-(b.status==="previsto"?0:1);});
      sorted.forEach(function(x){
        var key=[x.templateId||x.id||"",x.kind||"",x.type,x.category||"",x.amount,x.repeat].join("|");
        if(seen[key]) return; seen[key]=1; out.push(x);
      });
      return out;
    }
    function projSeries(n){
      var count = (n===1||n===6||n===9||n===12)? n : projPeriod;
      var b = balances();
      var run = Math.round((b.conta+b.dinheiro)*100)/100;
      var t = todayStr();
      var now = new Date();
      var series = [];
      for(var idx=0; idx<count; idx++){
        var d = new Date(now.getFullYear(), now.getMonth()+idx, 1);
        var mk = d.getFullYear()+"-"+pad(d.getMonth()+1);
        var isCur = idx===0;
        var ins = [], outs = [];
        S.txs.forEach(function(x){
          if(x.type==="transfer") return;
          /* Previsto sempre; realizado so se a data ainda nao chegou
             (recorrencia agendada) — o saldo de hoje nao o inclui. */
          if(x.status!=="previsto" && !(x.status==="realizado" && x.date>t)) return;
          /* Gasto no cartão: projeta pelo VENCIMENTO da fatura, não
             pela data da compra — o dinheiro só sai no vencimento. */
          var xMk = (x.kind==="cartao" && x.dueDate)? monthKey(x.dueDate) : monthKey(x.date);
          var xDate = (x.kind==="cartao" && x.dueDate)? x.dueDate : x.date;
          if(xMk!==mk && !(isCur && xDate<t)) return;
          /* Renda fixa já recebida neste mês: o modelo previsto não
             conta junto com o recebido (não duplica). */
          if(x.type==="in" && x.repeat && x.repeat!=="none" && incomeTemplateLabel(x)){
            var gotIt = S.txs.some(function(y){ return y.status==="realizado" && monthKey(y.date)===mk && (y.templateId===x.id || (x.kind==="salario" && y.kind==="salario")); });
            if(gotIt) return;
          }
          var it = {kind:"tx", id:x.id, desc:x.desc, date:xDate, amount:x.amount, meta:x.category||""};
          if(x.type==="in") ins.push(it); else if(x.type==="out") outs.push(it);
        });
        /* Lançamentos recorrentes (ex.: salário mensal lançado no +):
           o lançamento previsto vale para o mês dele; as ocorrências
           dos meses seguintes entram aqui, como já entram no gráfico
           (grafProjected). Sem isso, um salário recorrente só
           aparecia no mês do lançamento. */
        recurringTemplates().forEach(function(x){
          if(monthKey(x.date) >= mk) return;
          grafOccDays(x.date, x.repeat, mk).forEach(function(day){
            var occ = mk+"-"+pad(day);
            var it = {kind:"tx", id:x.id, desc:x.desc, date:occ, amount:x.amount, meta:x.category||""};
            if(x.type==="in") ins.push(it); else if(x.type==="out") outs.push(it);
          });
        });
        var received = [];
        if(isCur){
          /* Salário do mês já recebido: não some com ele — aparece no
             detalhe como "já recebido neste mês", sem somar nas
             entradas (o dinheiro já está no saldo). O valor é o do
             lançamento realizado, não o previsto. */
          S.txs.forEach(function(x){
            if(x.type!=="in" || x.status!=="realizado" || monthKey(x.date)!==mk) return;
            if(!(x.kind==="salario" || incomeTemplateLabel(x))) return;
            received.push({kind:"salary-paid", desc:incomeTemplateLabel(x)||x.category, date:x.date, amount:x.amount, meta:""});
          });
        }
        S.loans.forEach(function(l){
          if(l.status!=="aberto") return;
          /* 0.87: venda parcelada projeta pelas parcelas (lançamentos
             previstos da dívida) — a dívida não entra aqui de novo,
             senão o total contaria duas vezes. Reanalise 20/12/2026:
             a SOBRA de juros da parcelada entra no mes da ultima
             parcela; parcela unica entra com juros ate o vencimento
             (vencida: juros ate hoje, pois projeta receber agora). */
          if(l.installments>1){
            var sobraP = loanInstallmentLeftover(l);
            if(sobraP.amount<=0.005) return;
            if(monthKey(sobraP.date)!==mk && !(isCur && sobraP.date<t)) return;
            var cP2 = clientById(l.clientId);
            ins.push({kind:"loan", id:l.id, clientId:l.clientId, desc:(cP2?cP2.name:"Cliente")+" · Juros restantes", date:sobraP.date, amount:sobraP.amount, meta:""});
            return;
          }
          if(monthKey(l.dueDate)!==mk && !(isCur && l.dueDate<t)) return;
          var remL = loanProjectedRemaining(l, l.dueDate<t ? t : l.dueDate);
          if(remL<=0.005) return;
          var c = clientById(l.clientId);
          ins.push({kind:"loan", id:l.id, clientId:l.clientId, desc:(c?c.name:"Cliente")+" · "+l.desc, date:l.dueDate, amount:remL, meta:""});
        });
        S.bills.forEach(function(bl){
          if(bl.paid) return;
          if(monthKey(bl.dueDate)===mk || (isCur && bl.dueDate<t)){
            outs.push({kind:"bill", id:bl.id, desc:bl.desc, date:bl.dueDate, amount:Math.round((bl.amount-(bl.paidAmount||0))*100)/100, meta:""});
          } else if(monthKey(bl.dueDate)<mk && bl.repeat && bl.repeat!=="none"){
            /* Conta recorrente: meses seguintes pelo valor CHEIO
               (o pago parcial vale so para o mes do vencimento) —
               igual ao grafico; antes a Projecao ignorava. */
            grafOccDays(bl.dueDate, bl.repeat, mk).forEach(function(day){
              outs.push({kind:"bill", id:bl.id, desc:bl.desc, date:mk+"-"+pad(day), amount:bl.amount, meta:""});
            });
          }
        });
        /* 1.3.12: rendimento futuro da caixinha NÃO entra nas
           entradas nem no saldo projetado — ele fica na caixinha
           (reserva separada do saldo disponível conta+dinheiro que
           esta série projeta). Vai à parte em caixinhaYield, só para
           o detalhe mostrar quanto a reserva rende no mês. */
        var cy = caixinhaYieldForMonth(mk);
        var byDate = function(a,b){ return a.date<b.date? -1 : a.date>b.date? 1 : 0; };
        ins.sort(byDate); outs.sort(byDate);
        var inc=0, out=0;
        ins.forEach(function(it){ inc+=it.amount; });
        outs.forEach(function(it){ out+=it.amount; });
        inc = Math.round(inc*100)/100; out = Math.round(out*100)/100;
        var entry = {mk:mk, start:run, inc:inc, out:out, closing:Math.round((run+inc-out)*100)/100, ins:ins, outs:outs, received:received, caixinhaYield:cy};
        run = entry.closing;
        series.push(entry);
      }
      return series;
    }
    function projChartHTML(series, hoje){
      var vals = [hoje].concat(series.map(function(s){ return s.closing; }));
      var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      var range = max-min; if(range<=0) range = Math.max(1, Math.abs(max)*0.1 || 1);
      var lo = min-range*0.3, hi = max+range*0.3;
      var W=340, H=168, PL=10, PR=10, PT=14, PB=10;
      var iw = W-PL-PR, ih = H-PT-PB;
      function X(i){ return PL + iw*i/(vals.length-1); }
      function Y(v){ return PT + ih*(1-(v-lo)/(hi-lo)); }
      var line = vals.map(function(v,i){ return X(i).toFixed(1)+","+Y(v).toFixed(1); }).join(" ");
      var area = "M"+X(0).toFixed(1)+","+(H-PB)+" L"+vals.map(function(v,i){ return X(i).toFixed(1)+","+Y(v).toFixed(1); }).join(" L")+" L"+X(vals.length-1).toFixed(1)+","+(H-PB)+" Z";
      var grid = "";
      for(var g=0; g<3; g++){ var gy = (PT + ih*g/2).toFixed(1); grid += '<line x1="'+PL+'" y1="'+gy+'" x2="'+(W-PR)+'" y2="'+gy+'" stroke="var(--line)" stroke-width="1"/>'; }
      var zero = "";
      if(min<0 && max>0) zero = '<line x1="'+PL+'" y1="'+Y(0).toFixed(1)+'" x2="'+(W-PR)+'" y2="'+Y(0).toFixed(1)+'" stroke="var(--mut)" stroke-width="1" stroke-dasharray="4 4" opacity=".55"/>';
      var dots = '<circle cx="'+X(0).toFixed(1)+'" cy="'+Y(hoje).toFixed(1)+'" r="4" fill="var(--org)"/>';
      series.forEach(function(s,i){
        var prev = vals[i];
        var dir = s.closing>prev? "var(--grn)" : s.closing<prev? "var(--red)" : "var(--mut)";
        dots += '<g data-projmonth="'+s.mk+'" class="proj-pt" role="button" aria-label="Detalhes de '+monthName(s.mk)+'">'
          + '<circle cx="'+X(i+1).toFixed(1)+'" cy="'+Y(s.closing).toFixed(1)+'" r="14" fill="transparent"/>'
          + '<circle cx="'+X(i+1).toFixed(1)+'" cy="'+Y(s.closing).toFixed(1)+'" r="5" fill="var(--card)" stroke="'+dir+'" stroke-width="2.5"/></g>';
      });
      var last = series[series.length-1].closing;
      var diff = Math.round((last-hoje)*100)/100;
      var trend = diff>0? '<span class="proj-trend" style="color:var(--grn)">▲ '+fmt(diff)+'</span>'
        : diff<0? '<span class="proj-trend" style="color:var(--red)">▼ '+fmt(Math.abs(diff))+'</span>'
        : '<span class="proj-trend" style="color:var(--mut)">Sem variação</span>';
      var short = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
      var btns = series.map(function(s,i){
        var prev = vals[i];
        var arrow = s.closing>prev? '<span style="color:var(--grn)">▲</span>' : s.closing<prev? '<span style="color:var(--red)">▼</span>' : '<span style="color:var(--mut)">•</span>';
        var vv = S.settings.hideValues? "••••" : "R$ "+Math.round(s.closing).toLocaleString("pt-BR");
        return '<button class="proj-mbtn" data-projmonth="'+s.mk+'"><span class="pm-l">'+short[parseInt(s.mk.split("-")[1],10)-1]+" "+arrow+'</span><span class="pm-v">'+vv+'</span></button>';
      }).join("");
      return '<div class="sec-title">Evolução do saldo</div><div class="card">'
        + '<div class="proj-head"><span style="color:var(--mut);font-size:14px">Saldo hoje <b style="color:var(--txt)">'+fmt(hoje)+'</b></span>'+trend+'</div>'
        + '<svg class="proj-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Gráfico do saldo projetado mês a mês">'
        + grid + zero
        + '<path d="'+area+'" fill="var(--org)" opacity=".10"/>'
        + '<polyline points="'+line+'" fill="none" stroke="var(--org)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
        + dots + '</svg>'
        + '<div class="proj-months">'+btns+'</div>'
        + '</div>';
    }
    function projItemRow(it, isIn){
      var t = todayStr();
      var meta = dstr(it.date);
      if(it.kind==="tx") meta += (it.meta? " · "+it.meta : "") + (it.date<t? " · Vencido" : " · Previsto");
      else if(it.kind==="caixinha") meta += " · Rendimento da caixinha";
      else if(it.kind==="salary-paid") meta += " · Já recebido neste mês";
      else if(it.kind==="loan") meta += " · Recebimento de cliente" + (it.date<t? " · Vencido" : "");
      else if(it.kind==="bill") meta += " · Conta a pagar" + (it.date<t? " · Vencida" : "");
      var inner = '<span class="pi-main"><span class="pi-nm">'+esc(it.desc)+'</span><span class="pi-mt" style="display:block">'+esc(meta)+'</span></span>'
        + '<span class="pi-v" style="color:'+(isIn? "var(--grn)":"var(--red)")+'">'+(isIn? "+ ":"− ")+fmt(it.amount)+'</span>';
      if(it.kind==="tx") return '<button class="proj-item" data-dtx="'+it.id+'">'+inner+'</button>';
      if(it.kind==="loan") return '<button class="proj-item" data-dclient="'+it.clientId+'">'+inner+'</button>';
      if(it.kind==="bill") return '<button class="proj-item" data-dbill="'+it.id+'">'+inner+'</button>';
      return '<div class="proj-item">'+inner+'</div>';
    }
    function openProjDetail(mk){
      var series = projSeries(12);
      var e = null;
      series.forEach(function(s){ if(s.mk===mk) e = s; });
      if(!e) return;
      var isCur = mk===curMonthKey();
      var varr = Math.round((e.inc-e.out)*100)/100;
      var html = sheetHead("Projeção de "+monthName(mk))
        + '<div class="sec-title" style="margin-top:2px">Resumo</div>'
        + '<div class="kv"><span class="k">'+(isCur? "Saldo disponível hoje" : "Saldo inicial")+'</span><span class="v">'+fmt(e.start)+'</span></div>'
        + '<div class="kv"><span class="k">Entradas</span><span class="v" style="color:var(--grn)">'+fmt(e.inc)+'</span></div>'
        + '<div class="kv"><span class="k">Saídas</span><span class="v" style="color:var(--red)">'+fmt(e.out)+'</span></div>'
        + '<div class="kv"><span class="k">Variação do mês</span><span class="v" style="color:'+(varr>0? "var(--grn)" : varr<0? "var(--red)" : "var(--mut)")+'">'+(varr>0? "▲ " : varr<0? "▼ " : "")+fmt(Math.abs(varr))+'</span></div>'
        + '<div class="kv total"><span class="k">Saldo final</span><span class="v">'+fmt(e.closing)+'</span></div>'
        + ((e.caixinhaYield>0)? '<div class="kv"><span class="k">Rendimento da caixinha (fica na caixinha)</span><span class="v" style="color:var(--grn)">+ '+fmt(e.caixinhaYield)+'</span></div>' : '')
        + '<div class="sec-title">Vai entrar · '+e.ins.length+(e.ins.length===1? " item · " : " itens · ")+fmt(e.inc)+'</div>'
        + (e.ins.length? e.ins.map(function(it){ return projItemRow(it, true); }).join("") : '<div class="empty">Nenhuma entrada prevista.</div>')
        + ((e.received && e.received.length)? '<div class="sec-title">Já recebido neste mês</div>' + e.received.map(function(it){ return projItemRow(it, true); }).join("") : "")
        + '<div class="sec-title">Vai sair · '+e.outs.length+(e.outs.length===1? " item · " : " itens · ")+fmt(e.out)+'</div>'
        + (e.outs.length? e.outs.map(function(it){ return projItemRow(it, false); }).join("") : '<div class="empty">Nenhuma saída prevista.</div>');
      openSheet(html, true);
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-dtx]"), function(el){
        el.addEventListener("click", function(){ openTxDetail(el.getAttribute("data-dtx")); });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-dclient]"), function(el){
        el.addEventListener("click", function(){ openClientProfile(el.getAttribute("data-dclient")); });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-dbill]"), function(el){
        el.addEventListener("click", function(){ var b = billById(el.getAttribute("data-dbill")); if(b) openPayBillSheet(b); });
      });
    }

    /* ================= Cartões =================
       Cartão de crédito: limite, dia de fechamento e de vencimento.
       Gasto no cartão vira lançamento kind:"cartao", status previsto,
       com o vencimento da fatura (dueDate) calculado pela regra:
       comprou depois do fechamento → fatura do mês seguinte. A fatura
       é uma conta a pagar (Projeção e Pagar) e o gasto alimenta os
       gráficos pela data de vencimento. Pagar a fatura marca os gastos
       como realizado, na conta escolhida — o dinheiro sai de verdade
       só nesse momento. */
    function cardById(id){ return S.cards.find(function(c){ return c.id===id; }) || null; }
    function cardDueDateFor(cardId, purchaseDateStr){
      var c = cardById(cardId);
      if(!c || !purchaseDateStr) return null;
      var p = purchaseDateStr.split("-");
      var y = parseInt(p[0],10), m = parseInt(p[1],10), d = parseInt(p[2],10);
      var cy = y, cm = m;
      if(d > (parseInt(c.closeDay,10)||1)){ cm++; if(cm>12){ cm=1; cy++; } }
      var dim = new Date(cy, cm, 0).getDate();
      var dd = Math.min(parseInt(c.dueDay,10)||1, dim);
      return cy+"-"+String(cm).padStart(2,"0")+"-"+String(dd).padStart(2,"0");
    }
    function cardCycleMonth(cardId, dateStr){
      var c = cardById(cardId);
      if(!c) return monthKey(dateStr);
      var p = dateStr.split("-");
      var y = parseInt(p[0],10), m = parseInt(p[1],10), d = parseInt(p[2],10);
      if(d > (parseInt(c.closeDay,10)||1)){ m++; if(m>12){ m=1; y++; } }
      return y+"-"+String(m).padStart(2,"0");
    }
    function cardPurchases(cardId){
      return S.txs.filter(function(t){ return t.kind==="cartao" && t.cardId===cardId; });
    }
    function cardCycleSpent(cardId, mk){
      var tot = 0;
      cardPurchases(cardId).forEach(function(t){
        if(cardCycleMonth(cardId, t.date)===mk) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }
    function cardInvoices(){
      /* Faturas em aberto: gastos previsto agrupados por cartão e mês
         de vencimento — uma fatura por cartão por mês de vencimento. */
      var map = {};
      S.txs.forEach(function(t){
        if(t.kind!=="cartao" || t.status!=="previsto" || !t.dueDate) return;
        var key = t.cardId+"|"+monthKey(t.dueDate);
        if(!map[key]) map[key] = {cardId:t.cardId, mk:monthKey(t.dueDate), dueDate:t.dueDate, amount:0, txs:[]};
        map[key].amount = Math.round((map[key].amount + t.amount)*100)/100;
        map[key].txs.push(t);
      });
      return Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return a.dueDate<b.dueDate?-1:1; });
    }
    function viewCartoes(){
      var html = '<div class="sec-title">Meus cartões</div>';
      var mk = monthKey(todayStr());
      var totLim = 0, totSpent = 0, totInv = 0;
      S.cards.forEach(function(c){
        totLim += parseVal(c.limit);
        totSpent += cardCycleSpent(c.id, mk);
      });
      cardInvoices().forEach(function(iv){ totInv += iv.amount; });
      /* Resumo do cartão: 2 números por cartão (lição do Nubank) —
         Disponível total e Faturas em aberto. Aparece SEMPRE, mesmo
         sem cartão cadastrado (mostra R$ 0,00 nos dois). Limite e
         gasto do ciclo já aparecem dentro de cada cartão aberto. */
      var summaryHTML = '<div class="card">'
        + '<div class="kv"><span class="k">Disponível total</span><span class="v" style="color:var(--grn)">'+fmtPlain(Math.round((totLim-totSpent)*100)/100)+'</span></div>'
        + '<div class="kv"><span class="k">Faturas em aberto</span><span class="v">'+fmtPlain(Math.round(totInv*100)/100)+'</span></div></div>';
      if(!S.cards.length){
        return html + summaryHTML
          + '<div class="card"><div class="empty">Nenhum cartão cadastrado.</div></div>'
          + '<div class="btnrow"><button class="btn org block" id="addCardBtn">+ Adicionar cartão</button></div>';
      }
      html += summaryHTML
        + '<div class="btnrow"><button class="btn org block" id="addCardBtn">+ Adicionar cartão</button></div>';
      S.cards.forEach(function(c){
        var spent = cardCycleSpent(c.id, mk);
        var avail = Math.round((parseVal(c.limit)-spent)*100)/100;
        var inv = cardInvoices().filter(function(iv){ return iv.cardId===c.id; }).sort(function(a,b){ return a.dueDate<b.dueDate?-1:1; })[0];
        var open = !!cardOpen[c.id];
        /* Lista "Meus cartões": cada cartão aparece fechado (nome,
           banco/bandeira e valor da fatura). Tocar abre as informações
           daquele cartão (fatura + dados); tocar de novo fecha e volta
           para a lista. */
        html += '<div class="card" style="padding-top:6px;padding-bottom:6px">'
          + '<div class="person" data-card-toggle="'+c.id+'" style="cursor:pointer"><span class="avatar" style="background:var(--org)">💳</span>'
          + '<span class="tx-main"><span class="nm" style="font-size:16px;font-weight:700">'+esc(c.name)+'</span><div class="mt" style="color:var(--mut);font-size:13px">'+esc((c.bank||"")+(c.flag? " · "+c.flag : ""))+'</div></span>'
          + '<span class="vl"><span class="a">'+(inv? fmt(inv.amount) : "R$ 0,00")+'</span><div class="src">'+(inv? "Fatura "+esc(monthName(inv.mk)) : "Sem fatura")+'</div></span>'
          + '<span style="color:var(--mut);font-size:18px;margin-left:8px">'+(open? "▾" : "▸")+'</span></div>';
        if(open){
          var recent = cardPurchases(c.id).slice().sort(function(a,b){ return b.date<a.date?-1:1; }).slice(0,5);
          html += '<div class="kv"><span class="k">Banco / bandeira</span><span class="v">'+esc((c.bank||"")+(c.flag? " · "+c.flag : ""))+'</span></div>'
          + '<div class="kv"><span class="k">Limite</span><span class="v">'+fmtPlain(parseVal(c.limit))+'</span></div>'
          + '<div class="kv"><span class="k">Gasto no ciclo atual</span><span class="v">'+fmtPlain(spent)+'</span></div>'
          + '<div class="kv"><span class="k">Disponível</span><span class="v" style="color:var(--grn)">'+fmtPlain(avail)+'</span></div>'
          + '<div class="kv"><span class="k">Fechamento da fatura</span><span class="v">Dia '+(parseInt(c.closeDay,10)||10)+'</span></div>'
          + '<div class="kv"><span class="k">Vencimento da fatura</span><span class="v">Dia '+(parseInt(c.dueDay,10)||15)+'</span></div>'
          + (inv
              ? '<div class="kv"><span class="k">Fatura atual ('+esc(monthName(inv.mk))+')</span><span class="v">'+fmtPlain(inv.amount)+'</span></div>'
                + '<div class="kv"><span class="k">Vencimento</span><span class="v">'+dstr(inv.dueDate)+'</span></div>'
                + '<div class="btnrow"><button class="btn org" data-card-pay="'+c.id+'" data-inv-mk="'+inv.mk+'">Pagar fatura</button><button class="btn" data-card-add="'+c.id+'">Adicionar compra</button></div>'
              : '<div class="kv"><span class="k">Fatura atual</span><span class="v">Sem gastos neste ciclo</span></div>'
                + '<div class="btnrow"><button class="btn" data-card-add="'+c.id+'">Adicionar compra</button></div>')
          + '<div class="btnrow"><button class="btn ghost" data-card-edit="'+c.id+'">Editar cartão</button><button class="btn ghost danger" data-card-del="'+c.id+'">Excluir cartão</button></div>';
          /* Parcelas futuras: as faturas dos próximos meses, com
             "Antecipar" para quitar uma delas agora. */
          var fut = futureInstallments(c.id);
          if(fut.length){
            html += '<div class="sec-title" style="margin-top:10px">Parcelas futuras</div>';
            fut.forEach(function(fiv){
              html += '<div class="kv"><span class="k">Fatura de '+esc(monthName(fiv.mk))+' · vence '+dstr(fiv.dueDate)+'</span><span class="v">'+fmtPlain(fiv.amount)+'<br><button class="btn ghost" data-card-anticipate="'+c.id+'" data-inv-mk="'+fiv.mk+'" style="min-height:32px;padding:4px 10px;font-size:12.5px;margin-top:4px">Antecipar</button></span></div>';
            });
          }
          if(recent.length){
            html += '<div class="sec-title" style="margin-top:10px">Últimos gastos</div>';
            recent.forEach(function(t){
              html += '<div class="tx" data-tx="'+t.id+'"><span class="tx-dot out"></span><span class="tx-main"><span class="nm">'+esc(t.desc||t.category||"Gasto no cartão")+'</span><div class="mt">'+dstr(t.date)+' · vence '+dstr(t.dueDate)+' · '+(t.status==="realizado"?"Pago":"Previsto")+'</div></span><span class="vl"><span class="a">− '+fmt(t.amount)+'</span></span></div>';
            });
          }
        }
        html += '</div>';
      });
      return html;
    }
    function openCardForm(card){
      var isEdit = !!card;
      var c = card || {name:"", bank:"", flag:"Visa", limit:"", closeDay:10, dueDay:15};
      var flags = ["Visa","Mastercard","Elo","Amex","Hipercard","Outra"];
      openSheet(sheetHead(isEdit? "Editar cartão" : "Adicionar cartão")
        + '<div class="field"><label>Nome do cartão</label><input id="cfName" type="text" value="'+esc(c.name)+'" placeholder="Ex.: Inter Black"></div>'
        + '<div class="field"><label>Banco</label><input id="cfBank" type="text" value="'+esc(c.bank||"")+'" placeholder="Ex.: Inter"></div>'
        + '<div class="field"><label>Bandeira</label><select id="cfFlag">'+flags.map(function(f){ return '<option value="'+f+'"'+(c.flag===f?" selected":"")+'>'+f+'</option>'; }).join("")+'</select></div>'
        + '<div class="field"><label>Limite (R$)</label><input id="cfLimit" type="text" inputmode="decimal" value="'+(c.limit? fmtMoneyInput(parseVal(c.limit)):"")+'" placeholder="0,00"></div>'
        + '<div class="row2"><div class="field"><label>Dia de fechamento</label><input id="cfClose" type="number" min="1" max="31" value="'+(parseInt(c.closeDay,10)||10)+'"></div>'
        + '<div class="field"><label>Dia de vencimento</label><input id="cfDue" type="number" min="1" max="31" value="'+(parseInt(c.dueDay,10)||15)+'"></div></div>'
        + '<div class="btnrow"><button class="btn org block" id="cfSave">Salvar</button></div>'
        + (isEdit? '<div class="btnrow"><button class="btn ghost danger block" id="cfDel">Excluir cartão</button></div>' : ""));
      var saveBtn = document.getElementById("cfSave");
      if(saveBtn) saveBtn.addEventListener("click", function(){
        var name = fieldVal("cfName").trim();
        if(!name){ toast("Dê um nome ao cartão."); return; }
        var limit = parseVal(fieldVal("cfLimit"));
        var closeDay = Math.max(1, Math.min(31, parseInt(fieldVal("cfClose"),10)||10));
        var dueDay = Math.max(1, Math.min(31, parseInt(fieldVal("cfDue"),10)||15));
        if(isEdit){
          c.name = name; c.bank = fieldVal("cfBank").trim(); c.flag = fieldVal("cfFlag"); c.limit = limit; c.closeDay = closeDay; c.dueDay = dueDay;
          /* Fechamento/vencimento mudou: as faturas em aberto dos
             gastos antigos mantêm o vencimento que tinham. Só os
             próximos gastos usam a regra nova. */
        } else {
          S.cards.push({id:uid(), name:name, bank:fieldVal("cfBank").trim(), flag:fieldVal("cfFlag"), limit:limit, closeDay:closeDay, dueDay:dueDay});
        }
        save(); closeSheet(); render(); toast("Cartão salvo.");
      });
      var delBtn = document.getElementById("cfDel");
      if(delBtn) delBtn.addEventListener("click", function(){ deleteCard(c.id); });
    }
    function deleteCard(cardId){
      if(cardPurchases(cardId).length){ toast("Este cartão tem gastos. Apague os gastos primeiro."); return; }
      S.cards = S.cards.filter(function(c){ return c.id!==cardId; });
      save(); closeSheet(); render(); toast("Cartão excluído.");
    }
    function openCardPurchaseForm(cardId){
      var c = cardById(cardId);
      if(!c){ toast("Cartão não encontrado."); return; }
      openSheet(sheetHead("Compra no cartão — "+c.name)
        + '<div class="field"><label>Descrição</label><input id="cpDesc" type="text" placeholder="Ex.: Supermercado"></div>'
        + '<div class="field"><label>Valor total (R$)</label><input id="cpAmt" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="field"><label>Data da compra</label><input id="cpDate" type="date" value="'+todayStr()+'"></div>'
        + '<div class="field"><label>Parcelas</label><input id="cpParc" type="number" min="1" max="48" value="1"></div>'
        + '<div class="kv" id="cpParcHint" style="display:none"><span class="k">Valor de cada parcela</span><span class="v" id="cpParcVal"></span></div>'
        + '<div class="field"><label>Categoria</label><select id="cpCat">'+catOptions("out")+'</select></div>'
        + '<div class="field"><label>Subcategoria</label><select id="cpSub"></select></div>'
        + '<div class="btnrow"><button class="btn org block" id="cpSave">Salvar</button></div>');
      var catSel = document.getElementById("cpCat");
      var subSel = document.getElementById("cpSub");
      function refreshSub(){
        if(subSel) subSel.innerHTML = subOptions("out", catSel? catSel.value : "", "");
      }
      if(catSel) catSel.addEventListener("change", refreshSub);
      refreshSub();
      /* Prévia do valor de cada parcela (total dividido em centavos,
         sem arredondar para cima: a última parcela absorve os centavos
         que sobram). */
      var amtEl = document.getElementById("cpAmt");
      var parcEl = document.getElementById("cpParc");
      var hintEl = document.getElementById("cpParcHint");
      var hintVal = document.getElementById("cpParcVal");
      function refreshParcHint(){
        var amt = parseVal(amtEl? amtEl.value : "");
        var n = Math.min(48, Math.max(1, parseInt(parcEl? parcEl.value : "1", 10)||1));
        if(!(amt>0) || n<=1){ if(hintEl) hintEl.style.display = "none"; return; }
        var per = Math.floor(Math.round(amt*100)/n)/100;
        if(hintEl) hintEl.style.display = "";
        if(hintVal) hintVal.textContent = n+" × "+fmt(per);
      }
      if(amtEl) amtEl.addEventListener("input", refreshParcHint);
      if(parcEl) parcEl.addEventListener("input", refreshParcHint);
      var saveBtn = document.getElementById("cpSave");
      if(saveBtn) saveBtn.addEventListener("click", function(){
        var amt = parseVal(fieldVal("cpAmt"));
        if(!(amt>0)){ toast("Informe o valor da compra."); return; }
        var date = fieldVal("cpDate") || todayStr();
        var n = Math.min(48, Math.max(1, parseInt(fieldVal("cpParc"),10)||1));
        var descBase = fieldVal("cpDesc").trim()||(catSel? catSel.value : "Compra");
        var pid = uid();
        /* Divide o total em N parcelas em centavos (soma exata): as
           primeiras ficam iguais e a última leva os centavos que
           sobram. Cada parcela é um lançamento previsto no cartão,
           com a data do mês dela e o vencimento pela regra de
           fechamento — então cada parcela cai na fatura do mês
           correspondente, na Projeção e no Pagar. */
        var cents = Math.round(amt*100);
        var perCents = Math.floor(cents/n);
        for(var k=0;k<n;k++){
          var pCents = (k===n-1)? cents - perCents*(n-1) : perCents;
          var pDate = addMonths(date, k);
          var dueDate = cardDueDateFor(cardId, pDate);
          S.txs.push({id:uid(), type:"out", kind:"cartao", cardId:cardId, purchaseId:pid,
            desc:n>1? descBase+" — parcela "+(k+1)+"/"+n : descBase,
            amount:Math.round(pCents)/100, category:catSel? catSel.value : "", subcategory:subSel? subSel.value : "",
            account:"conta", date:pDate, time:nowTime(), status:"previsto", dueDate:dueDate, created:Date.now()});
        }
        save(); closeSheet(); render();
        toast(n>1? "Compra registrada no cartão em "+n+" parcelas." : "Compra registrada no cartão.");
      });
    }
    function openPayCardInvoiceSheet(card, invoice){
      var total = Math.round(invoice.amount*100)/100;
      openSheet(sheetHead("Pagar fatura — "+card.name)
        + '<div class="kv"><span class="k">Fatura de '+esc(monthName(invoice.mk))+'</span><span class="v">'+fmtPlain(invoice.amount)+'</span></div>'
        + '<div class="kv"><span class="k">Vencimento</span><span class="v">'+dstr(invoice.dueDate)+'</span></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="cpayAmount" type="text" inputmode="decimal" value="'+fmtMoneyInput(total)+'"></div>'
        + '<div class="field" style="margin-top:12px"><label>De onde sai o dinheiro</label><div class="radio-cards" id="cpModes">'
        + '<label data-a="conta"><input type="radio">Conta Corrente</label>'
        + '<label data-a="dinheiro"><input type="radio">Dinheiro em mãos</label>'
        + '<label data-a="caixinha"><input type="radio">Caixinha</label></div></div>'
        + '<div class="foot"><button class="btn ghost" id="cpayNot">Não paguei</button><button class="btn org" id="cpayConfirm">Paguei</button></div>');
      /* Igual à folha de pagar conta: a conta escolhida é de onde o
         valor sai de verdade — cada gasto da fatura vira realizado
         nela, e os saldos, o extrato e os gráficos leem esses
         lançamentos. */
      var payFrom = "conta";
      function syncPayFrom(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#cpModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-a")===payFrom);
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#cpModes label"), function(lb){
        lb.addEventListener("click", function(){ payFrom = lb.getAttribute("data-a"); syncPayFrom(); });
      });
      syncPayFrom();
      document.getElementById("cpayNot").addEventListener("click", closeSheet);
      document.getElementById("cpayConfirm").addEventListener("click", function(){
        var paid = parseVal(document.getElementById("cpayAmount").value);
        if(!(paid>0)){ toast("Coloque o valor do pagamento."); return; }
        if(paid > total+0.009){ toast("O valor é maior que a fatura ("+fmtPlain(total)+")."); return; }
        var full = paid >= total-0.009;
        var remaining = Math.round((total-paid)*100)/100;
        if(full){
          invoice.txs.forEach(function(t){
            t.status = "realizado";
            t.account = payFrom;
            /* A data da compra é mantida; o dinheiro saiu no pagamento.
               O gasto não projeta mais (grafProjected só projeta gasto
               previsto) e a fatura some de Pagar. */
          });
        } else {
          /* Pagamento parcial: quita as compras mais antigas primeiro
             e deixa o resto como nova fatura do mesmo mês — a fatura
             original some da lista, nada é somado duas vezes. */
          var items = invoice.txs.slice().sort(function(a,b){ return a.date<b.date? -1 : a.date>b.date? 1 : (a.created||0)-(b.created||0); });
          var left = paid;
          items.forEach(function(t){
            if(left<=0) return;
            if(t.amount<=left+0.009){
              t.status = "realizado"; t.account = payFrom;
              left = Math.round((left-t.amount)*100)/100;
            } else {
              /* Compra maior que o resto pago: divide — a parte paga
                 vira lançamento realizado, o resto fica na fatura. */
              var paidTx = {id:uid(), type:t.type, kind:t.kind, desc:t.desc+" (parcial)", amount:left, date:t.date, time:t.time, status:"realizado", account:payFrom, category:t.category, subcategory:t.subcategory, cardId:t.cardId, purchaseId:t.purchaseId, dueDate:t.dueDate, created:Date.now()};
              S.txs.push(paidTx);
              t.amount = Math.round((t.amount-left)*100)/100;
              left = 0;
            }
          });
        }
        save(); closeSheet(); render();
        toast(full? "Fatura paga." : "Pagamento parcial registrado. Restam "+fmtPlain(remaining)+".");
      });
    }
    function futureInstallments(cardId){
      /* Parcelas futuras: as faturas dos próximos meses daquele
         cartão — tudo que está previsto depois da fatura atual
         (a mais próxima, que se paga por "Pagar fatura"). */
      var invs = cardInvoices().filter(function(iv){ return iv.cardId===cardId; }).sort(function(a,b){ return a.dueDate<b.dueDate?-1:1; });
      if(invs.length<=1) return [];
      return invs.slice(1);
    }
    function openAnticipateSheet(card, invoice){
      /* Antecipar uma fatura futura: quita agora as parcelas que só
         venceriam naquele mês. Não cobra nada a mais — só adianta
         o pagamento, e a fatura some das próximas. */
      openSheet(sheetHead("Antecipar fatura — "+card.name)
        + '<div class="kv"><span class="k">Fatura de '+esc(monthName(invoice.mk))+'</span><span class="v">'+fmtPlain(invoice.amount)+'</span></div>'
        + '<div class="kv"><span class="k">Vencimento original</span><span class="v">'+dstr(invoice.dueDate)+'</span></div>'
        + '<div class="field" style="margin-top:12px"><label>De onde sai o dinheiro</label><div class="radio-cards" id="antModes">'
        + '<label data-a="conta"><input type="radio">Conta Corrente</label>'
        + '<label data-a="dinheiro"><input type="radio">Dinheiro em mãos</label>'
        + '<label data-a="caixinha"><input type="radio">Caixinha</label></div></div>'
        + '<div class="foot"><button class="btn ghost" id="antCancel">Cancelar</button><button class="btn org" id="antConfirm">Antecipar</button></div>');
      var payFrom = "conta";
      function syncAnt(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#antModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-a")===payFrom);
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#antModes label"), function(lb){
        lb.addEventListener("click", function(){ payFrom = lb.getAttribute("data-a"); syncAnt(); });
      });
      syncAnt();
      document.getElementById("antCancel").addEventListener("click", closeSheet);
      document.getElementById("antConfirm").addEventListener("click", function(){
        invoice.txs.forEach(function(t){ t.status = "realizado"; t.account = payFrom; });
        save(); closeSheet(); render(); toast("Fatura antecipada.");
      });
    }

    /* ================= View: Projeção ================= */
    function viewProjecao(){
      var b = balances();
      var disp = Math.round((b.conta+b.dinheiro)*100)/100;
      var mk = curMonthKey(); var t = todayStr();
      var ms = monthSums();
      var saldoInicio = Math.round((disp - (ms.inc - ms.out))*100)/100;
      /* "Este mês" usa a MESMA série do projSeries que alimenta o
         cartão "Mês a mês" e o detalhe do mês (0.88) — uma só fonte
         dos previstos. A conta separada que havia aqui tinha três
         erros: somava lançamentos previstos de TODOS os meses (sem
         filtro de mês fora do cartão), somava o total cheio das
         vendas parceladas (as parcelas previstas já carregam a
         projeção) e contava o salário pendente duas vezes (o modelo
         previsto já estava nos lançamentos). Por isso o painel dizia
         R$ 300,00 e o cartão de dezembro, R$ 0,00. */
      var series = projSeries(projPeriod);
      var aReceber = series[0].inc, aPagar = series[0].out;
      var fechamento = series[0].closing;
      /* Série do prazo escolhido nos botões (1, 6, 9 ou 12 meses —
         mesma conta do gráfico, nenhum valor ou dado muda, só o
         período exibido): totais do período, mês a mês e a lista
         cronológica do que vai entrar e sair. */
      var totInP = 0, totOutP = 0;
      series.forEach(function(s){ totInP += s.inc; totOutP += s.out; });
      totInP = Math.round(totInP*100)/100; totOutP = Math.round(totOutP*100)/100;
      var lastS = series[series.length-1];
      var saldoP = Math.round((totInP-totOutP)*100)/100;
      var shortM = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
      var periodBtns = [[1,"Próximo mês"],[6,"Próximos 6 meses"],[9,"Próximos 9 meses"],[12,"12 meses"]].map(function(p){
        return '<button class="proj-pbtn'+(projPeriod===p[0]? " on" : "")+'" data-projperiod="'+p[0]+'" aria-pressed="'+(projPeriod===p[0]? "true" : "false")+'">'+p[1]+'</button>';
      }).join("");
      var html = '<div class="sec-title">Projeção — '+projPeriodLabel(projPeriod)+'</div>'
        + '<div class="proj-periods" role="group" aria-label="Prazo da projeção">'+periodBtns+'</div>'
        + '<div class="card">'
        + '<div style="color:var(--mut);font-size:14px">Saldo disponível hoje <b style="color:var(--txt);float:right">'+fmt(disp)+'</b></div>'
        + '<div class="proj-sum-grid">'
        + '<div class="proj-sum-box"><div class="sl">Vai entrar</div><div class="sv grn">'+fmt(totInP)+'</div></div>'
        + '<div class="proj-sum-box"><div class="sl">Vai sair</div><div class="sv red">'+fmt(totOutP)+'</div></div>'
        + '<div class="proj-sum-box"><div class="sl">Resultado do período</div><div class="sv" style="color:'+(saldoP>0? "var(--grn)" : saldoP<0? "var(--red)" : "var(--mut)")+'">'+(saldoP>0? "+ " : saldoP<0? "− " : "")+fmt(Math.abs(saldoP))+'</div></div>'
        + '<div class="proj-sum-box"><div class="sl">Meses projetados</div><div class="sv">'+(projPeriod===1? "1 mês" : projPeriod+" meses")+'</div></div>'
        + '</div>'
        + '<div class="proj-final"><span class="fl">Saldo projetado em '+esc(monthName(lastS.mk))+'</span><span class="fv">'+fmt(lastS.closing)+'</span></div>'
        + '</div>';
      html += '<div class="sec-title">Este mês — '+monthName(mk)+'</div><div class="card">'
        + '<div class="kv"><span class="k">Saldo no início do mês</span><span class="v">'+fmt(saldoInicio)+'</span></div>'
        + '<div class="kv"><span class="k">Entradas realizadas</span><span class="v" style="color:var(--grn)">'+fmt(ms.inc)+'</span></div>'
        + '<div class="kv"><span class="k">Saídas realizadas</span><span class="v" style="color:var(--red)">'+fmt(ms.out)+'</span></div>'
        + '<div class="kv"><span class="k">Saldo disponível hoje</span><span class="v">'+fmt(disp)+'</span></div>'
        + '<button class="kv tap" data-projmonth="'+mk+'"><span class="k">Previsto a receber</span><span class="v" style="color:var(--grn)">'+fmt(aReceber)+'</span></button>'
        + '<button class="kv tap" data-projmonth="'+mk+'"><span class="k">Previsto a pagar</span><span class="v" style="color:var(--red)">'+fmt(aPagar)+'</span></button>'
        + '<button class="kv total tap" data-projmonth="'+mk+'"><span class="k">Fechamento projetado</span><span class="v">'+fmt(fechamento)+'</span></button>'
        + "</div>";
      html += projChartHTML(series, disp);
      /* Saldo dia a dia (como o Organizze): o saldo previsto de cada
         dia até o fim do mês, partindo do saldo de hoje e aplicando
         o movimento de cada dia (itens vencidos entram no dia de
         hoje). O fechamento do último dia bate com o fechamento
         projetado do mês — é a mesma série, só aberta por dia. */
      (function(){
        var e0 = series[0];
        var byDay = {};
        function putDay(date, inc, out){
          if(!byDay[date]) byDay[date] = {inc:0, out:0};
          byDay[date].inc = Math.round((byDay[date].inc+inc)*100)/100;
          byDay[date].out = Math.round((byDay[date].out+out)*100)/100;
        }
        e0.ins.forEach(function(it){ putDay(it.date<t? t : it.date, it.amount, 0); });
        e0.outs.forEach(function(it){ putDay(it.date<t? t : it.date, 0, it.amount); });
        var dim = new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate();
        var dayNum = parseInt(t.slice(8,10),10);
        var run = disp;
        var rows = "";
        var sm2 = shortM[parseInt(mk.split("-")[1],10)-1];
        for(var dd=dayNum; dd<=dim; dd++){
          var ds = mk+"-"+pad(dd);
          var mv = byDay[ds] || {inc:0, out:0};
          run = Math.round((run + mv.inc - mv.out)*100)/100;
          var movHtml = mv.inc>0 && mv.out>0? '<span style="color:var(--grn)">+ '+fmt(mv.inc)+'</span> <span style="color:var(--red)">− '+fmt(mv.out)+'</span>'
            : mv.inc>0? '<span style="color:var(--grn)">+ '+fmt(mv.inc)+'</span>'
            : mv.out>0? '<span style="color:var(--red)">− '+fmt(mv.out)+'</span>'
            : '<span style="color:var(--mut)">—</span>';
          rows += '<div class="kv"><span class="k">'+dd+" "+sm2+(dd===dayNum? " · Hoje" : "")+" · "+movHtml+'</span><span class="v">'+fmt(run)+'</span></div>';
        }
        html += '<div class="sec-title">Saldo dia a dia — '+monthName(mk)+'</div><div class="card">'+rows+"</div>";
      })();
      /* Mês a mês: um cartão por mês, com vai entrar, vai sair e o
         saldo ao fim daquele mês — tocar abre o detalhe do mês. */
      html += '<div class="sec-title">Mês a mês — o que entra e sai</div>';
      series.forEach(function(s, idx){
        var maxF = Math.max(s.inc, s.out, 1);
        var pcIn = Math.round(s.inc/maxF*100), pcOut = Math.round(s.out/maxF*100);
        var varM = Math.round((s.inc-s.out)*100)/100;
        var badge = idx===0? '<span class="proj-badge now">Este mês</span>'
          : varM>0? '<span class="proj-badge pos">Sobra '+fmt(varM)+'</span>'
          : varM<0? '<span class="proj-badge neg">Falta '+fmt(Math.abs(varM))+'</span>'
          : '<span class="proj-badge">Zerado</span>';
        var nItens = s.ins.length + s.outs.length;
        html += '<div class="card proj-mcard">'
          + '<div class="proj-mcard-head"><span class="mtitle">'+esc(monthName(s.mk))+'</span>'+badge+'</div>'
          + '<div class="proj-flow">'
          + '<div class="proj-flow-row"><span class="fl2">Vai entrar</span><span class="proj-flow-track"><span class="proj-flow-fill in" style="display:block;width:'+pcIn+'%"></span></span><span class="fv2" style="color:var(--grn)">'+fmt(s.inc)+'</span></div>'
          + '<div class="proj-flow-row"><span class="fl2">Vai sair</span><span class="proj-flow-track"><span class="proj-flow-fill out" style="display:block;width:'+pcOut+'%"></span></span><span class="fv2" style="color:var(--red)">'+fmt(s.out)+'</span></div>'
          + '</div>'
          + '<div class="kv"><span class="k">Saldo no início</span><span class="v">'+fmt(s.start)+'</span></div>'
          + '<div class="kv"><span class="k">Saldo no fim do mês</span><span class="v">'+fmt(s.closing)+'</span></div>'
          + (nItens? '<div style="color:var(--mut);font-size:13px;margin-top:2px">'+s.ins.length+(s.ins.length===1? " entrada" : " entradas")+' · '+s.outs.length+(s.outs.length===1? " saída" : " saídas")+' previstas</div>' : '<div style="color:var(--mut);font-size:13px;margin-top:2px">Nada previsto neste mês</div>')
          + ((s.received && s.received.length)? '<div style="color:var(--grn);font-size:13px;margin-top:2px">Salário já recebido neste mês: '+fmt(s.received[0].amount)+'</div>' : '')
          + '<button class="btn ghost block proj-next" data-projmonth="'+s.mk+'">Ver entradas e saídas deste mês ›</button>'
          + '</div>';
      });
      /* Próximos movimentos: tudo que vai entrar e sair, em ordem de
         data, juntando os meses do prazo escolhido — tocar abre o
         mês daquele item. */
      var upcoming = [];
      series.forEach(function(s){
        s.ins.forEach(function(it){ upcoming.push({mk:s.mk, date:it.date, desc:it.desc, amount:it.amount, isIn:true}); });
        s.outs.forEach(function(it){ upcoming.push({mk:s.mk, date:it.date, desc:it.desc, amount:it.amount, isIn:false}); });
      });
      upcoming.sort(function(a,b){ return a.date<b.date? -1 : a.date>b.date? 1 : 0; });
      html += '<div class="sec-title">Próximos movimentos</div><div class="card">';
      if(!upcoming.length){
        html += '<div class="empty">Nada previsto neste período ainda.</div>';
      } else {
        upcoming.slice(0, 15).forEach(function(u){
          var dp = u.date.split("-");
          var dd = dp.length===3? dp[2] : "—";
          var mm = dp.length===3? shortM[parseInt(dp[1],10)-1] : "";
          var atras = u.date < t;
          html += '<button class="proj-up-row" data-projmonth="'+u.mk+'">'
            + '<span class="proj-up-date"><span class="dd">'+esc(dd)+'</span><span class="mm" style="display:block">'+esc(mm)+'</span></span>'
            + '<span class="proj-up-main"><span class="nm">'+esc(u.desc)+'</span><span class="mt" style="display:block">'+esc(monthName(u.mk))+(atras? " · Vencido" : "")+'</span></span>'
            + '<span class="proj-up-v" style="color:'+(u.isIn? "var(--grn)" : "var(--red)")+'">'+(u.isIn? "+ " : "− ")+fmt(u.amount)+'</span>'
            + '</button>';
        });
        if(upcoming.length>15) html += '<div style="color:var(--mut);font-size:12.5px;margin-top:10px">Mostrando os 15 primeiros de '+upcoming.length+' movimentos.</div>';
      }
      html += '</div>';
      var openLoans = S.loans.filter(function(l){ return l.status==="aberto" && (l.rate||0)>0; });
      if(openLoans.length){
        html += '<div class="sec-title">Ciclos de juros dos clientes</div><div class="card" style="padding-top:4px;padding-bottom:4px">';
        var byClient = {};
        openLoans.forEach(function(l){ (byClient[l.clientId] = byClient[l.clientId]||[]).push(l); });
        Object.keys(byClient).forEach(function(cid){
          var c = clientById(cid); var tt = clientTotals(cid);
          html += '<button class="cycle-head" data-cycle="'+cid+'"><span>'+esc(c?c.name:"Cliente")+'</span><span>'+fmt(tt.total)+' <span style="color:var(--mut)">▸</span></span></button>'
            + '<div class="cycle-body" id="cycle-'+cid+'" style="display:none">';
          byClient[cid].forEach(function(l){
            var base = loanTotal(l); var r = (l.rate||0)/100; var cur = l.dueDate;
            html += '<div style="font-weight:700;color:var(--txt);margin:6px 0 2px">'+esc(l.desc)+"</div>";
            for(var i=1;i<=3;i++){
              base = Math.round(base*(1+r)*100)/100; cur = addMonths(cur,1);
              html += '<div class="kv"><span class="k">Se não pagar até '+dstr(cur)+'</span><span class="v">'+fmt(base)+"</span></div>";
            }
          });
          html += "</div>";
        });
        html += "</div>";
      }
      /* Caixinha: rendimento projetado mês a mês, à parte do saldo
         disponível (fica na reserva) — lido da série (caixinhaYield),
         o mesmo valor do detalhe do mês e do gráfico. */
      var cxRows = [];
      var cxTot = 0;
      series.forEach(function(s){
        if(s.caixinhaYield>0){ cxRows.push({mk:s.mk, amount:s.caixinhaYield}); cxTot = Math.round((cxTot+s.caixinhaYield)*100)/100; }
      });
      if(cxRows.length){
        html += '<div class="sec-title">Caixinha — rendimento projetado</div><div class="card">'
          + cxRows.map(function(r){
              return '<div class="kv"><span class="k">'+esc(monthName(r.mk))+'</span><span class="v" style="color:var(--grn)">'+fmtPlain(r.amount)+'</span></div>';
            }).join("")
          + '<div class="kv total"><span class="k">Total no período</span><span class="v" style="color:var(--grn)">'+fmtPlain(cxTot)+'</span></div></div>';
      }
      return html;
    }

    
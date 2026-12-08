/* ================= Assets ================= */
    function assetById(id){ for(var i=0;i<S.assets.length;i++) if(S.assets[i].id===id) return S.assets[i]; return null; }
    function assetCatById(id){ for(var i=0;i<ASSET_CATS.length;i++) if(ASSET_CATS[i].id===id) return ASSET_CATS[i]; return ASSET_CATS[ASSET_CATS.length-1]; }
    function assetValue(a){ return Math.round(Number(a.value||0)*100)/100; }
    function manualAssetsTotal(){
      var v=0; S.assets.forEach(function(a){ v+=assetValue(a); });
      return Math.round(v*100)/100;
    }
    function assetsByCategory(catId){
      return S.assets.filter(function(a){ return a.category===catId; });
    }
    /* Dinheiro a receber que ainda não é dívida de cliente: os
       lançamentos de entrada marcados como Previsto (uma venda
       lançada sem marcar "Efetivada", por exemplo). Esse dinheiro
       está para entrar, então aparece no grupo A receber da aba
       Ativos e soma no total de ativos, igual às dívidas abertas
       dos clientes — é o mesmo dinheiro a receber que a Projeção
       mostra. Lançamento ligado a uma dívida (loanId) fica fora
       daqui: ele já conta pela própria dívida, senão contaria
       duas vezes. É só leitura dos mesmos dados de sempre:
       nada é criado, alterado ou recalculado. */
    function pendingIncomeTxs(){
      return S.txs.filter(function(t){ return t.type==="in" && t.status==="previsto" && !t.loanId; });
    }
    function pendingIncomeTotal(){
      var v=0; pendingIncomeTxs().forEach(function(t){ v+=t.amount; });
      return Math.round(v*100)/100;
    }
    function categoryTotal(catId){
      if(catId==="clientes"){
        var v=0; S.loans.forEach(function(l){ if(l.status==="aberto") v+=loanTotal(l); });
        return Math.round((v+pendingIncomeTotal())*100)/100;
      }
      if(catId==="caixinha") return Math.round(balances().caixinha*100)/100;
      var t=0; assetsByCategory(catId).forEach(function(a){ t+=assetValue(a); });
      return Math.round(t*100)/100;
    }
    function totalAssets(){
      var v=0; ASSET_CATS.forEach(function(c){ v+=categoryTotal(c.id); });
      return Math.round(v*100)/100;
    }

    /* ================= Navigation ================= */
    var TABS = [
      {id:"inicio", label:"Início", icon:"🏠"},
      {id:"extrato", label:"Extrato", icon:"🧾"},
      {id:"clientes", label:"Clientes", icon:"👥"},
      {id:"pagar", label:"Pagar", icon:"💸"},
      {id:"ativos", label:"Ativos", icon:"💼"},
      {id:"projecao", label:"Projeção", icon:"📈"},
      {id:"graficos", label:"Gráficos", icon:"📊"}
    ];
    var assetsOpen = {};
    var assetsGroupOpen = {};   // grupos da aba Ativos abertos; começa tudo recolhido, é só exibição
    var curTab = "inicio";
    var donutMode = "despesas";      // despesas | entradas
    var donutScope = "realizado";    // realizado | previsto
    var donutExpanded = null;        // categoria expandida
    var extratoFilter = {type:"all", status:"all", account:"all", period:"mes"};
    var extratoCal = null;   // filtro de calendário do extrato: {mode:"mes"|"intervalo"|"avulsos", ...}
    var clientSearch = "";   // busca da aba Clientes (nome ou CPF); só filtra a exibição, não toca em dados
    var calTemp = null;      // seleção temporária dentro da folha do calendário
    var projPeriod = 6;      // prazo da Projeção em meses: 1, 6, 9 ou 12; só exibição, não toca em dados

    function renderTabs(){
      var pending = S.clients.length ? S.loans.filter(function(l){return l.status==="aberto";}).length : 0;
      var html = "";
      TABS.forEach(function(t){
        var bdg = "";
        if(t.id==="clientes" && pending>0) bdg = '<span class="bdg">'+pending+'</span>';
        html += '<button class="tab'+(curTab===t.id?" on":"")+'" data-tab="'+t.id+'">'+thIcon("tabs", t.id, t.icon)+" "+t.label+bdg+"</button>";
      });
      document.getElementById("tabs").innerHTML = html;
      Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function(el){
        el.addEventListener("click", function(){ curTab = el.getAttribute("data-tab"); render(); });
      });
    }

    function themeDecoHTML(tid){
      if(tid==="executivo") return '<div class="deco-executivo"></div>';
      if(tid==="corporativo") return '<div class="deco-corporativo"></div>';
      if(tid==="grafite") return '<div class="deco-grafite"></div>';
      if(tid==="moderno") return '<div class="deco-moderno"></div>';
      return "";
    }
    function render(){
      var tid = themeId();
      document.body.setAttribute("data-theme", tid);
      var decoEl = document.getElementById("themeDeco");
      if(decoEl){ var dh = themeDecoHTML(tid); decoEl.innerHTML = dh; decoEl.className = "theme-deco" + (dh ? " show" : ""); }
      document.body.classList.remove("light");
      var mc = document.querySelector('meta[name="theme-color"]');
      if(mc) mc.setAttribute("content", THEMES[tid].bg);
      /* O botão de Configurações tem o ícone de engrenagem fixo no HTML:
         ele nunca é trocado pelo tema, para ser sempre encontrado. */
      refreshAllLoans();
      /* Rendimento mensal da caixinha: credita (e salva) antes de
         qualquer saldo ser calculado para a tela. */
      if(applyCaixinhaYield()) save();
      renderTabs();
      var m = document.getElementById("main");
      m.setAttribute("data-view", curTab); /* gancho só de layout: grades de desktop por aba */
      if(curTab==="inicio") m.innerHTML = viewInicio();
      else if(curTab==="extrato") m.innerHTML = viewExtrato();
      else if(curTab==="clientes") m.innerHTML = viewClientes();
      else if(curTab==="pagar") m.innerHTML = viewPagar();
      else if(curTab==="ativos") m.innerHTML = viewAtivos();
      else if(curTab==="analise") m.innerHTML = viewGraficos(); /* Análise saiu das abas: era a mesma coisa que Gráficos */
      else if(curTab==="projecao") m.innerHTML = viewProjecao();
      else if(curTab==="graficos") m.innerHTML = viewGraficos();
      bindView();
      renderSaveStatus();
    }

    /* ================= Sheet system ================= */
    var overlay = document.getElementById("overlay");
    var sheetEl = document.getElementById("sheet");
    function openSheet(html, full){
      sheetEl.className = "sheet" + (full ? " full" : "");
      sheetEl.innerHTML = html;
      overlay.classList.add("open");
      sheetEl.scrollTop = 0;
      bindMoneyMasks();
    }
    function closeSheet(){
      /* Dispensar a tela de entrada (pelo X ou tocando fora da folha) vale
         como a escolha "Continuar sem login — dados só neste aparelho":
         registra a escolha antes de fechar, para o portão não reabrir
         sozinho quando a sessão da nuvem terminar de carregar. Nas demais
         folhas (entrySheetOpen falso) o fechar continua como sempre. */
      if(entrySheetOpen) markEntryChoice();
      entrySheetOpen = false; overlay.classList.remove("open"); sheetEl.innerHTML="";
    }
    overlay.addEventListener("click", function(e){ if(e.target===overlay) closeSheet(); });
    /* Menu dos três pontos (cartão do cliente): tocar em qualquer
       lugar fora do botão dos três pontos fecha o menu aberto. O
       próprio botão trata o seu clique (abrir/fechar) no bindView. */
    document.addEventListener("click", function(e){
      var t = e.target;
      if(t && typeof t.closest==="function" && t.closest("[data-client-menu]")) return;
      Array.prototype.forEach.call(document.querySelectorAll(".client-menu"), function(m){ m.hidden = true; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-client-menu]"), function(b){ b.setAttribute("aria-expanded", "false"); });
    });

    function sheetHead(title){
      return '<div style="display:flex;justify-content:space-between;align-items:center">'
        + '<h3>'+esc(title)+'</h3>'
        + '<button class="gear" style="width:40px;height:40px" onclick="closeSheet()" aria-label="Fechar">✕</button></div>';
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
      /* Salário das Configurações no gráfico de entradas: enquanto não
         confirmado, entra no escopo Previsto pelo valor líquido (bruto
         − INSS); depois do "Recebi", o lançamento realizado dele é
         quem aparece — sem contar duas vezes. */
      if(donutMode==="entradas" && donutScope==="previsto"){
        var hasSalTx = S.txs.some(function(t){ return t.kind==="salario" && monthKey(t.date)===mk; });
        var spDonut = hasSalTx? null : salaryPending();
        if(spDonut){
          var sg = groups[spDonut.label] || (groups[spDonut.label]={total:0, subs:{}});
          sg.total += spDonut.amount; total += spDonut.amount;
          sg.subs["—"] = (sg.subs["—"]||0) + spDonut.amount;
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
    function donutHTML(){
      var data = donutData();
      /* Realizado é o escopo padrão e fica sempre selecionado ao abrir:
         por isso NÃO há botão "Realizado" — só o botão "Previsto", que
         liga/desliga a visão com os previstos (que inclui os realizados).
         O escopo ativo aparece como texto (selo), não como botão. */
      var html = '<div class="card"><div class="donut-head"><h2>Gastos e entradas</h2>'
        + '<div style="display:flex; align-items:center; gap:9px">'
        + '<span class="scope-note">'+(donutScope==="previsto" ? "Realizado + Previsto" : "Realizado")+'</span>'
        + '<div class="seg">'
        + '<button data-previsto-toggle class="'+(donutScope==="previsto"?"on":"")+'" aria-pressed="'+(donutScope==="previsto"?"true":"false")+'">Previsto</button>'
        + "</div></div></div>"
        + '<div class="seg" style="margin-top:12px; align-self:flex-start">'
        + '<button data-dmode="despesas" class="'+(donutMode==="despesas"?"on":"")+'">Despesas</button>'
        + '<button data-dmode="entradas" class="'+(donutMode==="entradas"?"on":"")+'">Entradas</button>'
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
        } else {
          html += '<div class="donut-hint">Toque numa fatia do donut para ver a categoria e as subcategorias.</div>';
        }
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
      var mk = curMonthKey(); var inc=0, out=0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado") return;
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
      S.loans.forEach(function(l){ if(l.status==="aberto") receberTotal += loanTotal(l); });
      var pagarTotal = 0;
      S.bills.forEach(function(bl){ if(!bl.paid) pagarTotal += (bl.amount - (bl.paidAmount||0)); });
      var patrFull = Math.round((patr + receberTotal - pagarTotal + manualAssetsTotal())*100)/100;
      var ms = monthSums();
      var bal = Math.round((ms.inc - ms.out)*100)/100;
      var od = overdueTotal();
      var html = ""
        + '<div class="saldo-label">Saldo disponível <button class="eye" id="eyeBtn" aria-label="Mostrar ou ocultar valores" aria-pressed="'+(S.settings.hideValues?"true":"false")+'">'+eyeIconHTML()+"</button></div>"
        + '<div class="saldo-big">'+fmt(disp)+"</div>"
        + '<div class="saldo-line">'+esc(contaLabel())+' <b>'+fmt(b.conta)+'</b> + Dinheiro <b>'+fmt(b.dinheiro)+"</b></div>"
        + '<div class="patr-line"><span>'+accIcon("caixinha")+' Caixinha <b>'+fmt(b.caixinha)+'</b></span><span>Patrimônio <b>'+fmt(patrFull)+"</b></span></div>";
      if(od>0) html += '<button class="vencidos" id="vencBtn">🔴 Vencidos '+fmt(od)+"</button>";
      /* Celular: abaixo do saldo fica só o texto pequeno do último
         salvamento. O botão Salvar do celular fica no cabeçalho, na
         fileira das abas, abaixo da engrenagem (CSS .save-tab). */
      html += '<div class="save-status-mobile"><div class="save-status" aria-live="polite"></div></div>';
      html += '<div class="mini3">'
        + '<div class="mini"><div class="t">Receitas</div><div class="v grn">'+fmt(ms.inc)+'</div></div>'
        + '<div class="mini"><div class="t">Despesas</div><div class="v red">'+fmt(ms.out)+'</div></div>'
        + '<div class="mini"><div class="t">Balanço</div><div class="v '+(bal>=0?"grn":"red")+'">'+fmt(bal)+'</div></div>'
        + "</div>";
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
      meta += " · "+(t.time||"");
      var tags = "";
      if(t.status==="previsto") tags += '<span class="tag">Previsto</span>';
      if(t.kind==="loan_out") tags += '<span class="tag">Empréstimo</span>';
      if(t.kind==="loan_in") tags += '<span class="tag">Recebimento</span>';
      if(t.kind==="bill_pay") tags += '<span class="tag">Conta paga</span>';
      if(t.kind==="deposito") tags += '<span class="tag">Depósito</span>';
      if(t.kind==="caixinha_rend") tags += '<span class="tag">Rendimento</span>';
      return '<button class="tx" data-tx="'+t.id+'"><span class="tx-ic" style="background:'+bg+'">'+icon+'</span>'
        + '<span class="tx-main"><span class="tx-nm">'+esc(t.desc)+tags+'</span><span class="tx-meta" style="display:block">'+meta+'</span></span>'
        + valHtml + "</button>";
    }
    function viewExtrato(){
      var f = extratoFilter;
      var list = S.txs.slice().sort(function(a,b){
        var ka=a.date+" "+(a.time||""); var kb=b.date+" "+(b.time||"");
        return kb<ka?-1:kb>ka?1:(b.created||0)-(a.created||0);
      });
      list = list.filter(function(t){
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
      var html = '<div class="filters">'
        + '<select id="fPeriod"><option value="mes"'+(f.period==="mes"?" selected":"")+'>Mês atual</option><option value="passado"'+(f.period==="passado"?" selected":"")+'>Meses passados</option><option value="futuro"'+(f.period==="futuro"?" selected":"")+'>Futuros</option><option value="todos"'+(f.period==="todos"?" selected":"")+'>Tudo</option></select>'
        + '<select id="fType"><option value="all"'+(f.type==="all"?" selected":"")+'>Entradas e saídas</option><option value="in"'+(f.type==="in"?" selected":"")+'>Entradas</option><option value="out"'+(f.type==="out"?" selected":"")+'>Saídas</option><option value="transfer"'+(f.type==="transfer"?" selected":"")+'>Transferências</option></select>'
        + '<select id="fStatus"><option value="all"'+(f.status==="all"?" selected":"")+'>Realizado e previsto</option><option value="realizado"'+(f.status==="realizado"?" selected":"")+'>Realizado</option><option value="previsto"'+(f.status==="previsto"?" selected":"")+'>Previsto</option></select>'
        + '<select id="fAccount"><option value="all"'+(f.account==="all"?" selected":"")+'>Todas as contas</option>'
        + ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(f.account===a.id?" selected":"")+">"+accName(a.id)+"</option>"; }).join("")
        + "</select>"
        + '<button class="btn '+(extratoCal?"org":"ghost")+'" id="calBtn" style="min-height:40px;padding:8px 14px;font-size:13.5px">📅 '+(extratoCal? esc(calShort(extratoCal)) : "Calendário")+"</button></div>";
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
    /* Renda do Perfil: bruto, descontos e líquido, conforme o TIPO de
       renda escolhido (Salário, Pró-labore, Pensão, Aposentadoria ou
       Mesada). Cada tipo tem os seus impostos/descontos: Salário usa
       INSS (desconto) e FGTS (depósito da empresa, NÃO sai do salário);
       Pró-labore usa INSS e IRRF; Pensão usa IRRF; Aposentadoria usa
       só IRRF — aposentado NÃO paga INSS sobre a aposentadoria —,
       digitado à mão ou calculado acima do limite de isenção (opção
       no Perfil, com parcela isenta extra para quem tem 65 anos ou
       mais); Mesada não tem desconto. O líquido é sempre bruto − descontos do
       tipo, e é ele que alimenta Receber, Projeção e o gráfico de
       entradas. Quem nunca escolheu o tipo fica em "salario", com o
       cálculo exatamente como sempre foi. */
    var INCOME_TYPES = {
      salario:       {label:"Salário",       dayLabel:"Dia do salário"},
      prolabore:     {label:"Pró-labore",    dayLabel:"Dia do pró-labore"},
      pensao:        {label:"Pensão",        dayLabel:"Dia da pensão"},
      aposentadoria: {label:"Aposentadoria", dayLabel:"Dia da aposentadoria"},
      mesada:        {label:"Mesada",        dayLabel:"Dia da mesada"}
    };
    function incomeType(){
      var t = S.settings.incomeType;
      return INCOME_TYPES[t] ? t : "salario";
    }
    /* IR da aposentadoria: aposentado não paga INSS sobre a
       aposentadoria — só IR, e só sobre o que passa do limite de
       isenção. Quem tem 65 anos ou mais tem uma parcela isenta extra
       do mesmo valor do limite, então a isenção dobra. A conta usa a
       tabela progressiva mensal vigente desde maio/2025 sobre a base
       (bruto − parcela isenta) e, na sequência, o redutor da Lei
       15.270/2025: em 2026 o IR zera para renda de até R$ 5.000,00 e
       a redução diminui aos poucos até R$ 7.350,00. É uma estimativa
       para chegar ao líquido — dependentes e outras deduções legais
       não entram aqui. */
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
      var t = st.incomeType && INCOME_TYPES[st.incomeType] ? st.incomeType : "salario";
      var d = 0;
      if(t==="salario") d = parseVal(st.salaryINSS);
      else if(t==="prolabore") d = parseVal(st.plINSS) + parseVal(st.plIRRF);
      else if(t==="pensao") d = parseVal(st.pensaoIRRF);
      else if(t==="aposentadoria") d = st.aposAutoIR? calcAposIRRF(gross, !!st.apos65) : parseVal(st.aposIRRF);
      return Math.min(d, gross);
    }
    function salaryInfo(){
      var gross = parseVal(S.settings.salaryAmount);
      var inss = Math.min(parseVal(S.settings.salaryINSS), gross);
      var fgts = parseVal(S.settings.salaryFGTS);
      var discounts = incomeDiscounts(S.settings, gross);
      return {gross:gross, inss:inss, fgts:fgts, discounts:discounts, net:Math.round((gross-discounts)*100)/100};
    }
    function salaryPending(){
      var info = salaryInfo();
      if(!info.gross) return null;
      var day = parseInt(S.settings.salaryDay,10)||30;
      var now = new Date();
      var due = now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(Math.min(day, new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()));
      var got = S.txs.some(function(t){ return t.kind==="salario" && monthKey(t.date)===curMonthKey() && t.status==="realizado"; });
      if(got) return null;
      return {amount:info.net, gross:info.gross, inss:info.inss, fgts:info.fgts, dueDate:due, label:INCOME_TYPES[incomeType()].label};
    }
    /* Cartão da renda do Perfil ainda por receber (salário,
       pró-labore etc.), com Recebi / Não recebi. Morava na antiga
       aba Receber; com o fim dela, o cartão aparece no topo da aba
       Clientes, para a confirmação da renda continuar a um toque.
       Os botões guardam os mesmos ids (salaryGot / salaryNot) que
       o bindView já liga. É o mesmo cartão, com os mesmos dados:
       nada muda, só o lugar onde ele aparece. */
    function salaryPendingCardHTML(){
      var sp = salaryPending();
      if(!sp) return "";
      return '<div class="sec-title">A receber</div><div class="card" style="padding-top:6px;padding-bottom:6px">'
        + '<div class="person"><span class="avatar" style="background:var(--grn)">'+catIcon("in",sp.label)+'</span>'
        + '<span class="tx-main"><span class="nm" style="font-size:16px;font-weight:700">'+esc(sp.label)+'</span><div class="mt" style="color:var(--mut);font-size:13px">Vence '+dstr(sp.dueDate)+'</div></span>'
        + '<span class="vl"><span class="a">'+fmt(sp.amount)+'</span><div class="src">'+esc(sp.label)+'</div></span></div>'
        + (sp.inss>0? '<div class="kv"><span class="k">'+esc(sp.label)+' bruto</span><span class="v">'+fmtPlain(sp.gross)+'</span></div>'
          + '<div class="kv"><span class="k">Desconto do INSS</span><span class="v" style="color:var(--red)">− '+fmtPlain(sp.inss)+'</span></div>' : "")
        + (sp.fgts>0? '<div class="kv"><span class="k">FGTS (depósito da empresa)</span><span class="v">'+fmtPlain(sp.fgts)+'</span></div>' : "")
        + '<div class="btnrow"><button class="btn grn" id="salaryGot">Recebi</button><button class="btn ghost" id="salaryNot">Não recebi</button></div>'
        + "</div>";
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
        + '<div class="btnrow"><button class="btn org" id="addDebtBtn" style="flex:1">+ Adicionar venda</button><button class="btn org" id="addClientBtn" style="flex:1">+ Adicionar cliente</button></div>';
      if(S.clients.length===0){
        html += '<div class="card"><div class="empty">Nenhum cliente ainda. Toque em + Adicionar cliente para cadastrar o primeiro.</div></div>';
        return html;
      }
      var q = clientSearchNorm(clientSearch).trim();
      var qDigits = digitsOnly(clientSearch);
      var list = S.clients.slice().sort(function(a,b){ return String(a.name||"").localeCompare(String(b.name||""), "pt-BR"); });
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
        var tt = clientTotals(c.id);
        var myLoans = S.loans.filter(function(l){ return l.clientId===c.id; });
        var openCount = myLoans.filter(function(l){ return l.status==="aberto"; }).length;
        var hasOver = myLoans.some(function(l){ return l.status==="aberto" && l.dueDate<todayStr(); });
        var overCount = myLoans.filter(function(l){ return l.status==="aberto" && l.dueDate<todayStr(); }).length;
        var meta = [];
        if(c.phone) meta.push(esc(formatPhoneBR(c.phone)));
        if(c.cpf) meta.push("CPF "+esc(formatCPF(c.cpf)));
        if(originLabel(c.origin) || c.originLabel) meta.push(esc(originLabel(c.origin) || c.originLabel));
        meta.push(openCount===0? "sem dívidas em aberto" : openCount+(openCount===1? " dívida em aberto":" dívidas em aberto"));
        html += '<div class="client-block"><div class="client-top">'
          + '<button class="client-head" data-client="'+c.id+'"><span class="avatar'+(i%2?" alt":"")+'">'+esc(initials(c.name))+'</span>'
          + '<span class="tx-main"><span class="nm">'+esc(c.name)+'</span><div class="mt">'+meta.join(" · ")+'</div></span>'
          + '<span class="vl"><span class="a">'+fmt(tt.total)+'</span>'
          + (tt.total>0
              ? '<div style="margin-top:5px">'+(hasOver
                  ? '<span class="status-badge over">'+overCount+(overCount===1? " atrasada":" atrasadas")+"</span>"
                  : '<span class="status-badge okb">Em dia</span>')+"</div>"
              : '<div class="b">quitado</div>')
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
      if(S.bills.length===0) return '<div class="sec-title">Contas a pagar</div><div class="card"><div class="empty">Nenhuma conta por aqui. Toque em + e escolha “Conta a pagar”.</div></div>';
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
      var html = "";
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
           já está somado no total do grupo e no total de ativos.
           Tocar numa linha abre o lançamento. */
        pend.forEach(function(t){
          var meta2 = esc(t.category||"Entrada")+" · Previsto · "+dstr(t.date);
          html += '<button class="asset-item" data-tx="'+t.id+'"><span class="avatar" style="background:var(--grn);width:38px;height:38px;font-size:14px">'+catIcon("in", t.category||"")+'</span>'
            + '<span class="main"><span class="nm">'+esc(t.desc||t.category||"Entrada")+'</span><span class="mt" style="display:block">'+meta2+'</span></span>'
            + '<span class="vl">'+fmt(t.amount)+'</span></button>';
        });
      } else if(cat.id==="caixinha"){
        var b = balances();
        html += '<div class="asset-item"><span class="main"><span class="nm">Caixinha</span><span class="mt" style="display:block">Saldo atual</span></span><span class="vl">'+fmt(b.caixinha)+'</span></div>';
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
       exibição: nenhum dado ou valor muda, e tudo continua somando
       no total e no patrimônio. */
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
    function projSeries(n){
      var count = (n===1||n===6||n===9||n===12)? n : projPeriod;
      var b = balances();
      var run = Math.round((b.conta+b.dinheiro)*100)/100;
      var t = todayStr();
      var now = new Date();
      var salInfo = salaryInfo();
      var salAmt = salInfo.net;
      var salDay = parseInt(S.settings.salaryDay,10)||30;
      var series = [];
      for(var idx=0; idx<count; idx++){
        var d = new Date(now.getFullYear(), now.getMonth()+idx, 1);
        var mk = d.getFullYear()+"-"+pad(d.getMonth()+1);
        var isCur = idx===0;
        var ins = [], outs = [];
        S.txs.forEach(function(x){
          if(x.status!=="previsto" || x.type==="transfer") return;
          if(monthKey(x.date)!==mk && !(isCur && x.date<t)) return;
          var it = {kind:"tx", id:x.id, desc:x.desc, date:x.date, amount:x.amount, meta:x.category||""};
          if(x.type==="in") ins.push(it); else if(x.type==="out") outs.push(it);
        });
        var hasSalTx = S.txs.some(function(x){ return x.kind==="salario" && monthKey(x.date)===mk; });
        if(isCur){
          var sp = salaryPending();
          if(sp && !hasSalTx) ins.push({kind:"salary", desc:sp.label, date:sp.dueDate, amount:sp.amount, gross:sp.gross, inss:sp.inss, meta:""});
        } else if(salAmt>0 && !hasSalTx){
          var p = mk.split("-");
          var dd = Math.min(salDay, new Date(parseInt(p[0],10), parseInt(p[1],10), 0).getDate());
          ins.push({kind:"salary", desc:INCOME_TYPES[incomeType()].label, date:mk+"-"+pad(dd), amount:salAmt, gross:salInfo.gross, inss:salInfo.inss, meta:""});
        }
        S.loans.forEach(function(l){
          if(l.status!=="aberto") return;
          if(monthKey(l.dueDate)!==mk && !(isCur && l.dueDate<t)) return;
          var c = clientById(l.clientId);
          ins.push({kind:"loan", id:l.id, clientId:l.clientId, desc:(c?c.name:"Cliente")+" · "+l.desc, date:l.dueDate, amount:loanTotal(l), meta:""});
        });
        S.bills.forEach(function(bl){
          if(bl.paid) return;
          if(monthKey(bl.dueDate)!==mk && !(isCur && bl.dueDate<t)) return;
          outs.push({kind:"bill", id:bl.id, desc:bl.desc, date:bl.dueDate, amount:Math.round((bl.amount-(bl.paidAmount||0))*100)/100, meta:""});
        });
        var byDate = function(a,b){ return a.date<b.date? -1 : a.date>b.date? 1 : 0; };
        ins.sort(byDate); outs.sort(byDate);
        var inc=0, out=0;
        ins.forEach(function(it){ inc+=it.amount; });
        outs.forEach(function(it){ out+=it.amount; });
        inc = Math.round(inc*100)/100; out = Math.round(out*100)/100;
        var entry = {mk:mk, start:run, inc:inc, out:out, closing:Math.round((run+inc-out)*100)/100, ins:ins, outs:outs};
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
        + '<div style="color:var(--mut);font-size:12.5px;margin-top:10px">Toque em um mês para ver os detalhes.</div>'
        + '</div>';
    }
    function projItemRow(it, isIn){
      var t = todayStr();
      var meta = dstr(it.date);
      if(it.kind==="tx") meta += (it.meta? " · "+it.meta : "") + (it.date<t? " · Vencido" : " · Previsto");
      else if(it.kind==="salary") meta += " · "+it.desc+" previsto" + (it.inss>0? " · bruto "+fmt(it.gross)+" · INSS − "+fmt(it.inss) : "");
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
        + '<div class="sec-title">Vai entrar · '+e.ins.length+(e.ins.length===1? " item · " : " itens · ")+fmt(e.inc)+'</div>'
        + (e.ins.length? e.ins.map(function(it){ return projItemRow(it, true); }).join("") : '<div class="empty">Nenhuma entrada prevista.</div>')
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

    /* ================= View: Projeção ================= */
    function viewProjecao(){
      var b = balances();
      var disp = Math.round((b.conta+b.dinheiro)*100)/100;
      var mk = curMonthKey(); var t = todayStr();
      var ms = monthSums();
      var saldoInicio = Math.round((disp - (ms.inc - ms.out))*100)/100;
      var aReceber = 0, aPagar = 0;
      S.txs.forEach(function(x){
        if(x.status!=="previsto") return;
        if(x.type==="in") aReceber += x.amount; else if(x.type==="out") aPagar += x.amount;
      });
      var sp = salaryPending(); if(sp && monthKey(sp.dueDate)===mk) aReceber += sp.amount;
      S.loans.forEach(function(l){
        if(l.status!=="aberto") return;
        if(monthKey(l.dueDate)===mk || l.dueDate<t) aReceber += loanTotal(l);
      });
      S.bills.forEach(function(bl){
        if(bl.paid) return;
        if(monthKey(bl.dueDate)===mk || bl.dueDate<t) aPagar += (bl.amount-(bl.paidAmount||0));
      });
      aReceber = Math.round(aReceber*100)/100; aPagar = Math.round(aPagar*100)/100;
      var fechamento = Math.round((disp + aReceber - aPagar)*100)/100;
      /* Série do prazo escolhido nos botões (1, 6, 9 ou 12 meses —
         mesma conta do gráfico, nenhum valor ou dado muda, só o
         período exibido): totais do período, mês a mês e a lista
         cronológica do que vai entrar e sair. */
      var series = projSeries(projPeriod);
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
        + '<div style="color:var(--mut);font-size:12.5px;margin-top:10px;line-height:1.5">Conta o que já está previsto: recebimentos, contas a pagar, valores de clientes e a renda do Perfil, mês a mês, com o saldo carregando de um mês para o outro.</div>'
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
        if(upcoming.length>15) html += '<div style="color:var(--mut);font-size:12.5px;margin-top:10px">Mostrando os 15 primeiros de '+upcoming.length+' movimentos. Toque em um mês acima para ver todos os dele.</div>';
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
      // caixinha: rendimento configurado
      var rate = parseVal(S.settings.caixinhaRate);
      if(rate>0 && b.caixinha>0){
        var bruto = b.caixinha*rate/100;
        var ir = parseVal(S.settings.caixinhaIR);
        var liq = bruto*(1-ir/100);
        html += '<div class="sec-title">Caixinha</div><div class="card">'
          + '<div class="kv"><span class="k">Rendimento bruto no mês</span><span class="v">'+fmtPlain(Math.round(bruto*100)/100)+'</span></div>'
          + '<div class="kv"><span class="k">Imposto de renda ('+esc(String(ir).replace(".",","))+'%)</span><span class="v">'+fmtPlain(Math.round((bruto-liq)*100)/100)+'</span></div>'
          + '<div class="kv total"><span class="k">Rendimento líquido</span><span class="v">'+fmtPlain(Math.round(liq*100)/100)+'</span></div></div>';
      }
      return html;
    }

    
/* ============ Sugestões e Reclamações (folha das Configurações) ============
       Não é mais uma aba do topo: abre como folha a partir da seção
       Contato das Configurações, no mesmo padrão das páginas de
       Política de Privacidade e Termos de Uso. A pessoa escolhe o
       tipo (Sugestão ou Reclamação), escreve o texto e envia: salva
       no aparelho e na nuvem (Supabase) como sempre, e ainda abre o
       app de e-mail dela com a mensagem já pronta para enviar. */
    var sugTipo = "sugestao";
    function sugTipoLabel(t){ return t==="reclamacao" ? "Reclamação" : "Sugestão"; }
    /* Formulário de Sugestões e Reclamações: mora na tela Contate-nos
       (openContatoSheet), junto das perguntas frequentes — é o mesmo
       formulário de sempre, só mudou de lugar. */
    function sugestoesFormHTML(){
      var html = '<div class="field"><label>Tipo</label><div class="radio-cards" id="ctModes" style="grid-template-columns:1fr 1fr">'
        + '<label data-t="sugestao"><input type="radio">💡 Sugestão</label>'
        + '<label data-t="reclamacao"><input type="radio">⚠️ Reclamação</label></div></div>'
        + '<div class="field"><label for="ctText">Sua mensagem</label>'
        + '<textarea id="ctText" rows="4" placeholder="Escreva aqui o que você gostaria de ver no Your DC"></textarea></div>'
        + '<button class="btn org block" id="ctSend">Enviar</button>'
        + '<div class="sec-title">Suas mensagens</div>';
      if(!sugList.length){
        html += '<div class="card"><div class="empty">Você ainda não enviou nenhuma sugestão ou reclamação.</div></div>';
      } else {
        html += '<div class="card" style="padding-top:6px;padding-bottom:6px">';
        sugList.forEach(function(x){
          var when = x.createdAt ? dstr(String(x.createdAt).slice(0,10)) : "";
          var status = x.sent
            ? '<span class="tag" style="background:rgba(47,213,116,.15);color:var(--grn)">Enviada</span>'
            : '<span class="tag">Guardada no aparelho</span>';
          html += '<div class="sug-item"><div class="txt">'+esc(x.text)+'</div>'
            + '<div class="dt"><span>'+when+'</span><span class="tag">'+sugTipoLabel(x.tipo)+'</span>'+status+'</div></div>';
        });
        html += "</div>";
      }
      return html;
    }
    function bindSugestoesForm(){
      function syncTipo(){
        Array.prototype.forEach.call(sheetEl.querySelectorAll("#ctModes label"), function(lb){
          lb.classList.toggle("sel", lb.getAttribute("data-t")===sugTipo);
        });
        var ta = document.getElementById("ctText");
        if(ta) ta.placeholder = sugTipo==="reclamacao"
          ? "Escreva aqui a sua reclamação"
          : "Escreva aqui o que você gostaria de ver no Your DC";
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("#ctModes label"), function(lb){
        lb.addEventListener("click", function(){ sugTipo = lb.getAttribute("data-t"); syncTipo(); });
      });
      syncTipo();
      document.getElementById("ctSend").addEventListener("click", function(){
        var ta = document.getElementById("ctText");
        var txt = ta ? ta.value.trim() : "";
        if(!txt){ toast(sugTipo==="reclamacao" ? "Escreva sua reclamação antes de enviar." : "Escreva sua sugestão antes de enviar."); return; }
        var tipo = sugTipo;
        sugList.unshift({id: uid(), tipo: tipo, text: txt, createdAt: new Date().toISOString(), sent: false});
        saveSug();
        flushSugestoes();
        openContatoSheet();
        toast(cloudUser
          ? sugTipoLabel(tipo)+" enviada. Obrigado!"
          : sugTipoLabel(tipo)+" guardada no aparelho. Ela será enviada quando o backup em nuvem for ativado.");
        /* Além de salvar no app/nuvem, abre o app de e-mail da pessoa
           com destinatário, assunto e texto já preenchidos — é só ela
           tocar em enviar no e-mail também. */
        var assunto = sugTipoLabel(tipo) + " — Your DC";
        var a = document.createElement("a");
        a.href = "mailto:" + LEGAL_CONTACT + "?subject=" + encodeURIComponent(assunto) + "&body=" + encodeURIComponent(txt);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
    }

    /* ================= Contate-nos =================
       O Contato FICA nas Configurações (aba Geral, seção Contato) —
       é onde a pessoa procura ajuda nos grandes apps também. A
       apresentação segue o padrão deles (WhatsApp: Configurações →
       Ajuda, com Perguntas frequentes e Fale conosco; Nubank: o "Me
       ajuda" a partir do perfil): uma entrada clara nas configurações
       que abre esta tela de ajuda própria e organizada, com as
       perguntas frequentes, o formulário de Sugestões e Reclamações
       e o e-mail direto — tudo junto, sem virar aba principal do app. */
    var FAQ_ITEMS = [
      {q:"Como crio minha conta?",
       a:"Na tela de entrada, toque em Criar conta e coloque seu nome completo, seu e-mail e uma senha. Enviamos um código de 6 dígitos para o seu e-mail: é só digitar o código aqui no app para confirmar que a conta é sua e entrar. Se preferir, toque em Entrar com Google — a conta é criada com o e-mail do Google, sem precisar de senha."},
      {q:"Como funciona o backup em nuvem?",
       a:"Com a conta criada e o e-mail confirmado, tudo o que você lança é salvo automaticamente na nuvem, ligado ao seu e-mail — além de continuar guardado neste aparelho. Sem conta, os dados ficam só neste aparelho."},
      {q:"Troquei de celular. Como recupero meus dados?",
       a:"No aparelho novo, abra o Your DC e toque em Entrar em conta existente, com o mesmo e-mail e senha da sua conta (ou em Entrar com Google). O backup da nuvem é restaurado automaticamente."},
      {q:"O Your DC é grátis?",
       a:"Sim, o Your DC é gratuito para usar."},
      {q:"Como mudo o tema do app?",
       a:"Toque na engrenagem no topo da tela (Configurações), abra a aba Aparência e escolha o tema em Tema do app. O botão da engrenagem é sempre o mesmo, em qualquer tema, para você sempre achar."},
      {q:"Esqueci minha senha. O que faço?",
       a:"Na tela de entrar, toque em Esqueci minha senha e coloque o e-mail da sua conta: enviamos um link para você criar uma senha nova."},
      {q:"O código de confirmação não chegou. O que faço?",
       a:"Confira a caixa de spam (lixo eletrônico) do seu e-mail — às vezes o código cai lá. Na tela do código, toque em Reenviar código para receber um novo."},
      {q:"Posso usar sem criar conta?",
       a:"Pode: toque em Continuar sem login. O app funciona normalmente, mas os dados ficam só neste aparelho, sem backup em nuvem — se você trocar ou perder o aparelho, eles não voltam."}
    ];
    function openContatoSheet(){
      var html = sheetHead("Contate-nos")
        + '<p style="color:var(--mut);font-size:14.5px;line-height:1.55;margin:2px 0 0">Tire sua dúvida nas perguntas frequentes ou fale com a gente pelo formulário abaixo.</p>'
        + '<div class="sec-title">Perguntas frequentes</div>'
        + '<div class="card" style="margin-top:6px;padding-top:4px;padding-bottom:4px">'
        + FAQ_ITEMS.map(function(f, i){
            return '<div class="faq-item"><button type="button" class="faq-q" data-faq="'+i+'" aria-expanded="false"><span>'+f.q+'</span><span class="faq-chev" aria-hidden="true">›</span></button>'
              + '<div class="faq-a" style="display:none">'+f.a+'</div></div>';
          }).join("")
        + '</div>'
        + '<div class="sec-title">Sugestões e Reclamações</div>'
        + sugestoesFormHTML()
        + '<div class="sec-title">E-mail</div>'
        + '<a class="menu-item" href="mailto:'+LEGAL_CONTACT+'" style="text-decoration:none;color:inherit"><span class="ic">✉️</span>'+LEGAL_CONTACT+'<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></a>';
      openSheet(html, true);
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-faq]"), function(btn){
        btn.addEventListener("click", function(){
          var ans = btn.parentNode.querySelector(".faq-a");
          var chev = btn.querySelector(".faq-chev");
          var open = ans.style.display !== "none";
          ans.style.display = open? "none" : "block";
          btn.setAttribute("aria-expanded", open? "false" : "true");
          if(chev) chev.style.transform = open? "" : "rotate(90deg)";
        });
      });
      bindSugestoesForm();
    }

    /* ================= Forms helpers ================= */
    function accOptions(sel){
      return ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(sel===a.id?" selected":"")+">"+oi(accIcon(a.id))+accName(a.id)+"</option>"; }).join("");
    }
    /* Renda fixa e pessoal (salário, pró-labore e aposentadoria) NÃO
       entra como categoria avulsa no lançamento do +: ela é mensal e
       mora só nas Configurações (Perfil), para não conflitar nem
       contar duas vezes com a renda recorrente do Perfil. Pelo +,
       entradas avulsas usam as demais categorias (extra por serviço,
       juros recebidos etc.) e saídas recorrentes como aluguel seguem
       normais — nada muda nelas. Ao EDITAR um lançamento antigo cuja
       categoria é uma dessas, a categoria dele continua na lista
       (é o sel), para a edição não trocar a categoria de ninguém. */
    var FIXED_INCOME_CATS = ["Salário", "Pró-labore", "Aposentadoria"];
    function catOptions(type, sel){
      var list = type==="in"? allInCats() : allOutCats();
      sel = sel? resolveCatName(type, sel) : sel;
      var html = list.filter(function(c){
        return type!=="in" || FIXED_INCOME_CATS.indexOf(c.name)<0 || sel===c.name;
      }).map(function(c){ return '<option value="'+esc(c.name)+'"'+(sel===c.name?" selected":"")+">"+oi(catIcon(type, c.name))+esc(c.name)+"</option>"; }).join("");
      var hasSel = list.some(function(c){ return c.name===sel; });
      if(sel && !hasSel) html = '<option value="'+esc(sel)+'" selected>'+oi(catIcon(type, sel))+esc(sel)+"</option>" + html;
      return html;
    }
    function subOptions(type, cat, sel){
      var subs=[""];
      if(type==="in") subs = subs.concat(inSubs(cat));
      else subs = subs.concat(outSubs(cat));
      return subs.map(function(s){ return '<option value="'+esc(s)+'"'+(sel===s?" selected":"")+">"+(s||"Sem subcategoria")+"</option>"; }).join("");
    }
    function fieldVal(id){ var el=document.getElementById(id); return el?el.value:""; }

    /* ---- Menu do + ---- */
    function openMenu(){
      /* Menu do +: sem "Lançar débito" — no lugar dele, na segunda
         posição, entra "Conta a pagar". Ordem: Lançar saldo, Conta a
         pagar, Adicionar cliente, Transferir. (Editar um débito já
         lançado continua pelo detalhe do lançamento no Extrato.) */
      openSheet(sheetHead("Fazer lançamento")
        + '<button class="menu-item" data-act="receita"><span class="ic">'+thIcon("misc","menuReceita","💰")+'</span>Lançar saldo</button>'
        + '<button class="menu-item" data-act="conta"><span class="ic">'+thIcon("misc","menuConta","🧾")+'</span>Conta a pagar</button>'
        + '<button class="menu-item" data-act="cliente"><span class="ic">'+thIcon("misc","menuCliente","👤")+'</span>Adicionar cliente</button>'
        + '<button class="menu-item" data-act="transferir"><span class="ic">'+thIcon("misc","menuTransferir","🔁")+'</span>Transferir</button>');
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-act]"), function(el){
        el.addEventListener("click", function(){
          var a = el.getAttribute("data-act");
          if(a==="receita") openTxForm("in");
          else if(a==="cliente") openClientForm();
          else if(a==="conta") openBillForm();
          else if(a==="transferir") openTransferForm();
        });
      });
    }

    /* ---- Lançamento receita/despesa ---- */
    function openTxForm(type, tx){
      if(type==="in"){ openReceitaForm(tx); return; }
      openTxFormOut(tx);
    }
    /* Despesa avulsa: o formulário de sempre (o menu do + não oferece
       mais "Lançar débito", mas editar um débito já lançado no
       Extrato continua abrindo este mesmo formulário). */
    function openTxFormOut(tx){
      var t = tx || {desc:"", amount:"", category:"Mercado", subcategory:"", account:"conta", date:todayStr(), status:"realizado"};
      openSheet(sheetHead(tx? "Editar lançamento" : "Lançar débito")
        + '<div class="field"><label>Descrição</label><input id="fDesc" type="text" value="'+esc(t.desc)+'" placeholder="Ex.: Compra no mercado"></div>'
        + '<div class="field"><label>Valor (R$)</label><input id="fVal" type="text" inputmode="decimal" value="'+(t.amount? fmtMoneyInput(t.amount):"")+'" placeholder="0,00"></div>'
        + '<div class="row2"><div class="field"><label>Categoria</label><select id="fCat">'+catOptions("out", t.category)+'</select></div>'
        + '<div class="field"><label>Subcategoria</label><select id="fSub">'+subOptions("out", t.category, t.subcategory)+'</select></div></div>'
        + '<div class="row2"><div class="field"><label>Conta</label><select id="fAcc">'+accOptions(t.account)+'</select></div>'
        + '<div class="field"><label>Data</label><input id="fDate" type="date" value="'+t.date+'"></div></div>'
        + '<div class="switch-row"><span>Já paguei</span><span class="switch"><input type="checkbox" id="fDone"'+(t.status==="realizado"?" checked":"")+'><span class="tr"></span></span></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button>'
        + '<button class="btn org" id="fSave">Salvar</button></div>'
        + (tx? '<div class="btnrow"><button class="btn red-ghost block" id="fDel">Apagar lançamento</button></div>' : ""), true);
      document.getElementById("fCat").addEventListener("change", function(){
        document.getElementById("fSub").innerHTML = subOptions("out", this.value, "");
      });
      document.getElementById("fSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("fVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        var desc = fieldVal("fDesc").trim() || fieldVal("fCat");
        var done = document.getElementById("fDone").checked;
        if(tx){ reverseTxEffects(tx); S.txs = S.txs.filter(function(x){ return x.id!==tx.id; }); }
        S.txs.push({id: tx?tx.id:uid(), type:"out", kind: tx?tx.kind:"normal", desc:desc, amount:amt,
          category:fieldVal("fCat"), subcategory:fieldVal("fSub"), account:fieldVal("fAcc"),
          date:fieldVal("fDate")||todayStr(), time:nowTime(), status:done?"realizado":"previsto",
          loanId: tx?tx.loanId:null, billId: tx?tx.billId:null, created: tx?tx.created:Date.now()});
        save(); closeSheet(); render(); toast("Lançamento salvo.");
      });
      var del = document.getElementById("fDel");
      if(del) del.addEventListener("click", function(){ deleteTx(tx.id); });
    }

    /* ---- Lançar saldo: tela cheia no padrão "Nova Receita" ----
       Linhas com ícone circular: Descrição, Valor (R$ 0,00) com
       calculadora, Repetição (Não recorrente), Multicategorias,
       Data vencimento (data e hora), Efetivada, Categoria (busca e
       ícones circulares coloridos, com criar a própria), Subcategoria
       (com criar a própria) e Conta (com o banco escolhido nas
       Configurações no nome da conta corrente). Salvar fica no topo,
       em pílula verde, como na referência. O lançamento gravado é o
       de sempre (type "in", mesmos campos) — a Repetição vai num
       campo novo "repeat" e o Multicategorias grava um lançamento
       por categoria, ligados pelo mesmo "multiGroup", somando o
       valor total: nenhum saldo muda além do lançamento em si. */
    var NR_REPEATS = [
      {id:"none", label:"Não recorrente"},
      {id:"diaria", label:"Todo dia"},
      {id:"semanal", label:"Toda semana"},
      {id:"mensal", label:"Todo mês"},
      {id:"anual", label:"Todo ano"}
    ];
    function nrRepeatLabel(id){
      for(var i=0;i<NR_REPEATS.length;i++) if(NR_REPEATS[i].id===id) return NR_REPEATS[i].label;
      return "Não recorrente";
    }
    function openReceitaForm(tx){
      var isEdit = !!tx;
      var groupTxs = (tx && tx.multiGroup)? S.txs.filter(function(x){ return x.multiGroup===tx.multiGroup && x.type==="in"; }) : null;
      var isGroup = !!(groupTxs && groupTxs.length>1);
      var groupTotal = 0;
      if(isGroup) groupTxs.forEach(function(x){ groupTotal += x.amount; });
      groupTotal = Math.round(groupTotal*100)/100;
      var st = {
        amount: isGroup? groupTotal : (tx? Number(tx.amount||0) : 0),
        repeat: (tx && tx.repeat)? tx.repeat : "none",
        multi: isGroup,
        cat: tx? tx.category : "Serviço extra",
        sub: tx? (tx.subcategory||"") : "",
        acc: tx? tx.account : "conta",
        splits: isGroup? groupTxs.map(function(x){ return {cat:x.category, amt:x.amount}; }) : []
      };
      var bal = balances();
      var ACC_COLORS = {conta:"#ff9f1a", dinheiro:"#ffb020", caixinha:"#2fd574"};
      function catCircle(c){
        var col = c? (c.color || catColor(c.name)) : "#8a8a96";
        var ic = c? catIcon("in", c.name) : "🏷️";
        return '<span class="nr-ic" style="background:'+col+';color:#26313d">'+ic+'</span>';
      }
      function accCircle(id){
        return '<span class="nr-ic" style="background:'+(ACC_COLORS[id]||"#8a8a96")+';color:#26313d">'+accIcon(id)+'</span>';
      }
      var html = '<div class="nr-head"><button class="nr-x" id="nrClose" aria-label="Fechar">✕</button>'
        + '<h3>'+(isEdit? "Editar lançamento" : "Lançar saldo")+'</h3>'
        + '<button class="nr-save" id="nrSaveTop">Salvar</button></div>'
        + '<div class="nr-row"><span class="nr-ic">☰</span><input class="nr-desc-inp" id="nrDesc" type="text" placeholder="Descrição" value="'+esc(tx? (tx.desc||"") : "")+'"></div>'
        + '<div class="nr-row"><span class="nr-ic">$</span><input class="nr-amount-inp" id="nrVal" type="text" inputmode="numeric" placeholder="R$ 0,00" value="'+(st.amount? "R$ "+fmtMoneyInput(st.amount) : "")+'" aria-label="Valor (R$)"><button class="nr-plus" id="nrCalcBtn" aria-label="Abrir calculadora" style="font-size:19px">🧮</button></div>'
        + '<div class="nr-panel" id="nrCalcPanel" style="display:none"><div class="nr-calc-expr" id="nrCalcExpr"></div><div class="nr-calc-res" id="nrCalcRes">R$ 0,00</div><div class="nr-calc" id="nrCalcKeys"></div></div>'
        + '<button class="nr-row" id="nrRepRow"><span class="nr-ic">🔁</span><span class="nr-main"><span class="nr-lbl">Repetição</span><div class="nr-val" id="nrRepVal">'+esc(nrRepeatLabel(st.repeat))+'</div></span><span class="nr-chev">▾</span></button>'
        + '<div class="nr-panel" id="nrRepPanel" style="display:none"></div>'
        + '<div class="nr-row"><span class="nr-ic">▦</span><span class="nr-main"><div class="nr-val">Multicategorias</div></span><span class="switch"><input type="checkbox" id="nrMulti"'+(st.multi? " checked":"")+'><span class="tr"></span></span></div>'
        + '<div id="nrSplits"></div>'
        + '<div class="nr-row"><span class="nr-ic">📅</span><span class="nr-main"><div class="nr-val">Data vencimento</div></span><span class="nr-date-inps"><input type="date" id="nrDate" value="'+(tx? tx.date : todayStr())+'" aria-label="Data de vencimento"><input type="time" id="nrTime" value="'+(tx && tx.time? tx.time : nowTime())+'" aria-label="Hora"></span></div>'
        + '<div class="nr-row"><span class="nr-ic">✓</span><span class="nr-main"><div class="nr-val">Efetivada</div></span><span class="switch"><input type="checkbox" id="nrDone"'+(!tx || tx.status==="realizado"? " checked":"")+'><span class="tr"></span></span></div>'
        + '<button class="nr-row" id="nrCatRow"><span id="nrCatIc">'+catCircle(inCatByName(st.cat))+'</span><span class="nr-main"><span class="nr-lbl">Categoria</span><div class="nr-val" id="nrCatVal">'+esc(st.cat)+'</div></span><span class="nr-chev">▾</span><span class="nr-plus" aria-hidden="true">+</span></button>'
        + '<div class="nr-panel" id="nrCatPanel" style="display:none"><div class="nr-search"><span aria-hidden="true">🔍</span><input id="nrCatSearch" type="search" autocomplete="off" placeholder="Buscar" aria-label="Buscar categoria"></div><div id="nrCatList"></div><div class="nr-newrow" id="nrCatNew" style="display:none"><input id="nrCatNewName" type="text" placeholder="Nome da nova categoria"><button class="btn grn" id="nrCatNewBtn">Criar</button></div></div>'
        + '<button class="nr-row" id="nrSubRow"><span class="nr-ic">▸</span><span class="nr-main"><span class="nr-lbl">Subcategoria</span><div class="nr-val'+(st.sub? "" : " ph")+'" id="nrSubVal">'+esc(st.sub || "Subcategoria")+'</div></span><span class="nr-chev">▾</span><span class="nr-plus" aria-hidden="true">+</span></button>'
        + '<div class="nr-panel" id="nrSubPanel" style="display:none"><div id="nrSubList"></div><div class="nr-newrow" id="nrSubNew" style="display:none"><input id="nrSubNewName" type="text" placeholder="Nome da nova subcategoria"><button class="btn grn" id="nrSubNewBtn">Criar</button></div></div>'
        + '<div style="margin-top:14px"><div class="nr-lbl" style="padding:0 2px 2px">Conta</div>'
        + '<button class="nr-row" id="nrAccRow" style="border-bottom:none"><span id="nrAccIc">'+accCircle(st.acc)+'</span><span class="nr-main"><div class="nr-val" id="nrAccVal">'+esc(accName(st.acc))+'</div></span><span class="nr-chev">▾</span></button></div>'
        + '<div class="nr-panel" id="nrAccPanel" style="display:none"></div>'
        + (!isEdit? '<div class="foot"><button class="btn ghost block" id="nrSaveMore">Salvar e continuar</button></div>' : "")
        + (isEdit? '<div class="btnrow"><button class="btn red-ghost block" id="nrDel">Apagar lançamento</button></div>' : "");
      openSheet(html, true);
      var PANELS = ["nrCalcPanel","nrRepPanel","nrCatPanel","nrSubPanel","nrAccPanel"];
      function closePanels(){ PANELS.forEach(function(p){ var el = document.getElementById(p); if(el) el.style.display = "none"; }); }
      function togglePanel(id){
        var target = document.getElementById(id);
        var willOpen = !!(target && target.style.display==="none");
        closePanels();
        if(target && willOpen) target.style.display = "block";
        return willOpen;
      }
      /* ---------- Valor ---------- */
      var valEl = document.getElementById("nrVal");
      valEl.addEventListener("input", function(){
        var digits = valEl.value.replace(/\D/g,"");
        st.amount = digits? parseInt(digits,10)/100 : 0;
        valEl.value = st.amount? "R$ "+fmtMoneyInput(st.amount) : "";
        renderSplitTotal();
      });
      /* ---------- Calculadora ---------- */
      var calcExpr = "";
      function calcEval(expr){
        if(!expr) return 0;
        var tokens = String(expr).match(/(\d+\.?\d*)|[+\-*/]/g);
        if(!tokens || !tokens.length) return 0;
        var first = parseFloat(tokens[0]);
        if(isNaN(first)) return 0;
        var vals = [first], ops = [];
        for(var i=1;i+1<tokens.length;i+=2){
          var op = tokens[i], v = parseFloat(tokens[i+1]);
          if(isNaN(v)) continue;
          if(op==="*") vals[vals.length-1] = Math.round(vals[vals.length-1]*v*100)/100;
          else if(op==="/") vals[vals.length-1] = (v===0)? vals[vals.length-1] : Math.round(vals[vals.length-1]/v*100)/100;
          else { ops.push(op); vals.push(v); }
        }
        var r = vals[0];
        for(var j=0;j<ops.length;j++) r = (ops[j]==="+")? r+vals[j+1] : r-vals[j+1];
        return Math.round(r*100)/100;
      }
      function calcDisplay(){
        document.getElementById("nrCalcExpr").textContent = calcExpr.replace(/\./g,",").replace(/\*/g,"×").replace(/\//g,"÷").replace(/-/g,"−");
        document.getElementById("nrCalcRes").textContent = "R$ "+fmtMoneyInput(calcEval(calcExpr));
      }
      function calcPress(k){
        if(k==="C"){ calcExpr = ""; }
        else if(k==="⌫"){ calcExpr = calcExpr.slice(0,-1); }
        else if(k==="="){
          st.amount = calcEval(calcExpr);
          valEl.value = st.amount? "R$ "+fmtMoneyInput(st.amount) : "";
          renderSplitTotal(); closePanels(); return;
        }
        else if(k==="+" || k==="-" || k==="*" || k==="/"){
          if(!calcExpr) return;
          if(/[+\-*/]$/.test(calcExpr)) calcExpr = calcExpr.slice(0,-1)+k; else calcExpr += k;
        }
        else if(k==="."){
          var seg = calcExpr.split(/[+\-*/]/).pop() || "";
          if(seg.indexOf(".")<0) calcExpr += (seg? "." : "0.");
        }
        else calcExpr += k;
        calcDisplay();
      }
      var CALC_KEYS = ["7","8","9","/","4","5","6","*","1","2","3","-","0",".","⌫","+","C","00","="];
      document.getElementById("nrCalcKeys").innerHTML = CALC_KEYS.map(function(k){
        var lbl = k==="*"? "×" : k==="/"? "÷" : k==="-"? "−" : k==="="? "Aplicar" : k;
        var cls = k==="="? "apply" : ((k==="+"||k==="-"||k==="*"||k==="/"||k==="C")? "op" : "");
        return '<button type="button" data-k="'+k+'" class="'+cls+'">'+lbl+'</button>';
      }).join("");
      Array.prototype.forEach.call(document.querySelectorAll("#nrCalcKeys [data-k]"), function(b){
        b.addEventListener("click", function(){ calcPress(b.getAttribute("data-k")); });
      });
      document.getElementById("nrCalcBtn").addEventListener("click", function(){
        if(togglePanel("nrCalcPanel")){ calcExpr = st.amount? String(st.amount) : ""; calcDisplay(); }
      });
      /* ---------- Repetição ---------- */
      function renderRepList(){
        document.getElementById("nrRepPanel").innerHTML = NR_REPEATS.map(function(r){
          return '<button class="nr-opt" data-rep="'+r.id+'"><span class="nr-ic">🔁</span><span class="nm">'+r.label+'</span>'+(st.repeat===r.id? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
        }).join("");
        Array.prototype.forEach.call(document.querySelectorAll("#nrRepPanel [data-rep]"), function(el){
          el.addEventListener("click", function(){
            st.repeat = el.getAttribute("data-rep");
            document.getElementById("nrRepVal").textContent = nrRepeatLabel(st.repeat);
            closePanels();
          });
        });
      }
      renderRepList();
      document.getElementById("nrRepRow").addEventListener("click", function(){ togglePanel("nrRepPanel"); });
      /* ---------- Categoria / Subcategoria ---------- */
      var pickerTarget = "main";
      function pickCat(name){
        if(pickerTarget==="main"){
          st.cat = name;
          if(inSubs(name).indexOf(st.sub)<0) st.sub = "";
          document.getElementById("nrCatVal").textContent = name;
          document.getElementById("nrCatIc").innerHTML = catCircle(inCatByName(name));
          renderSubVal(); renderSubList();
        } else if(st.splits[pickerTarget]){
          st.splits[pickerTarget].cat = name;
          renderSplits();
        }
        closePanels();
      }
      function renderCatList(){
        var q = (fieldVal("nrCatSearch") || "").toLowerCase();
        var cur = pickerTarget==="main"? st.cat : (st.splits[pickerTarget]? st.splits[pickerTarget].cat : "");
        var list = allInCats().filter(function(c){ return !q || c.name.toLowerCase().indexOf(q)>=0; });
        var h = list.map(function(c){
          return '<button class="nr-opt" data-cat="'+esc(c.name)+'">'+catCircle(c)+'<span class="nm">'+esc(c.name)+'</span>'+(cur===c.name? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
        }).join("");
        if(!list.length) h = '<div class="empty">Nenhuma categoria encontrada.</div>';
        h += '<button class="nr-opt" id="nrCatNewToggle"><span class="nr-ic">+</span><span class="nm">Nova categoria</span></button>';
        document.getElementById("nrCatList").innerHTML = h;
        Array.prototype.forEach.call(document.querySelectorAll("#nrCatList [data-cat]"), function(el){
          el.addEventListener("click", function(){ pickCat(el.getAttribute("data-cat")); });
        });
        document.getElementById("nrCatNewToggle").addEventListener("click", function(){
          var nr = document.getElementById("nrCatNew");
          nr.style.display = (nr.style.display==="none")? "flex" : "none";
          var inp = document.getElementById("nrCatNewName"); if(inp) inp.focus();
        });
      }
      document.getElementById("nrCatRow").addEventListener("click", function(){
        pickerTarget = "main";
        if(togglePanel("nrCatPanel")) renderCatList();
      });
      document.getElementById("nrCatSearch").addEventListener("input", renderCatList);
      document.getElementById("nrCatNewBtn").addEventListener("click", function(){
        var nm = fieldVal("nrCatNewName").trim();
        if(!nm){ toast("Coloque o nome da categoria."); return; }
        if(inCatByName(nm)){ pickCat(inCatByName(nm).name); return; }
        customInCats().push({name:nm, icon:"🏷️", color:"#90a4ae", subs:[]});
        save(); pickCat(nm); toast("Categoria criada.");
      });
      function renderSubVal(){
        var el = document.getElementById("nrSubVal");
        el.textContent = st.sub || "Subcategoria";
        el.classList.toggle("ph", !st.sub);
      }
      function renderSubList(){
        var subs = inSubs(st.cat);
        var h = '<button class="nr-opt" data-sub=""><span class="nr-ic">○</span><span class="nm">Sem subcategoria</span>'+(st.sub===""? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
        h += subs.map(function(s){
          return '<button class="nr-opt" data-sub="'+esc(s)+'"><span class="nr-ic">▸</span><span class="nm">'+esc(s)+'</span>'+(st.sub===s? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
        }).join("");
        h += '<button class="nr-opt" id="nrSubNewToggle"><span class="nr-ic">+</span><span class="nm">Nova subcategoria</span></button>';
        document.getElementById("nrSubList").innerHTML = h;
        Array.prototype.forEach.call(document.querySelectorAll("#nrSubList [data-sub]"), function(el){
          el.addEventListener("click", function(){
            st.sub = el.getAttribute("data-sub") || "";
            renderSubVal(); closePanels();
          });
        });
        document.getElementById("nrSubNewToggle").addEventListener("click", function(){
          var nr = document.getElementById("nrSubNew");
          nr.style.display = (nr.style.display==="none")? "flex" : "none";
          var inp = document.getElementById("nrSubNewName"); if(inp) inp.focus();
        });
      }
      renderSubList();
      document.getElementById("nrSubRow").addEventListener("click", function(){
        if(togglePanel("nrSubPanel")) renderSubList();
      });
      document.getElementById("nrSubNewBtn").addEventListener("click", function(){
        var nm = fieldVal("nrSubNewName").trim();
        if(!nm){ toast("Coloque o nome da subcategoria."); return; }
        if(inSubs(st.cat).indexOf(nm)<0){
          if(!S.settings.customInSubs) S.settings.customInSubs = {};
          if(!Array.isArray(S.settings.customInSubs[st.cat])) S.settings.customInSubs[st.cat] = [];
          S.settings.customInSubs[st.cat].push(nm);
          save();
        }
        st.sub = nm; renderSubVal(); renderSubList(); closePanels(); toast("Subcategoria criada.");
      });
      /* ---------- Conta ---------- */
      function renderAccList(){
        document.getElementById("nrAccPanel").innerHTML = ACCOUNTS.map(function(a){
          return '<button class="nr-opt" data-acc="'+a.id+'">'+accCircle(a.id)+'<span class="nm">'+esc(accName(a.id))+'</span><span class="bal">'+fmtPlain(bal[a.id])+'</span>'+(st.acc===a.id? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
        }).join("");
        Array.prototype.forEach.call(document.querySelectorAll("#nrAccPanel [data-acc]"), function(el){
          el.addEventListener("click", function(){
            st.acc = el.getAttribute("data-acc");
            document.getElementById("nrAccVal").textContent = accName(st.acc);
            document.getElementById("nrAccIc").innerHTML = accCircle(st.acc);
            closePanels();
          });
        });
      }
      renderAccList();
      document.getElementById("nrAccRow").addEventListener("click", function(){ togglePanel("nrAccPanel"); });
      /* ---------- Multicategorias ---------- */
      function splitSum(){
        var s = 0;
        st.splits.forEach(function(x){ s += Number(x.amt||0); });
        return Math.round(s*100)/100;
      }
      function renderSplitTotal(){
        var el = document.getElementById("nrSplitTotal");
        if(!el) return;
        var s = splitSum();
        var ok = Math.abs(s - st.amount) < 0.005;
        el.className = "nr-total-line" + (ok? "" : " bad");
        el.innerHTML = "<span>Soma das categorias <b>"+fmtPlain(s)+"</b></span><span>Valor <b>"+fmtPlain(st.amount)+"</b></span>";
      }
      function renderSplits(){
        var box = document.getElementById("nrSplits");
        if(!st.multi){ box.style.display = "none"; box.innerHTML = ""; return; }
        box.style.display = "block";
        var h = "";
        st.splits.forEach(function(s, i){
          h += '<div class="nr-split"><button class="nr-split-cat" data-split-cat="'+i+'">'
            + (s.cat? catCircle(inCatByName(s.cat)) : '<span class="nr-ic">🏷️</span>')
            + '<span class="nm">'+esc(s.cat || "Escolher categoria")+'</span></button>'
            + '<input type="text" inputmode="numeric" data-split-amt="'+i+'" placeholder="R$ 0,00" value="'+(s.amt? "R$ "+fmtMoneyInput(s.amt) : "")+'" aria-label="Valor desta categoria">'
            + (st.splits.length>1? '<button class="nr-split-x" data-split-x="'+i+'" aria-label="Remover categoria">✕</button>' : "")
            + "</div>";
        });
        h += '<button class="nr-opt" id="nrSplitAdd"><span class="nr-ic">+</span><span class="nm">Adicionar categoria</span></button>';
        h += '<div class="nr-total-line" id="nrSplitTotal"></div>';
        box.innerHTML = h;
        Array.prototype.forEach.call(box.querySelectorAll("[data-split-cat]"), function(el){
          el.addEventListener("click", function(){
            pickerTarget = parseInt(el.getAttribute("data-split-cat"),10);
            closePanels();
            document.getElementById("nrCatPanel").style.display = "block";
            renderCatList();
            document.getElementById("nrCatPanel").scrollIntoView({block:"nearest"});
          });
        });
        Array.prototype.forEach.call(box.querySelectorAll("[data-split-amt]"), function(el){
          el.addEventListener("input", function(){
            var i = parseInt(el.getAttribute("data-split-amt"),10);
            var digits = el.value.replace(/\D/g,"");
            st.splits[i].amt = digits? parseInt(digits,10)/100 : 0;
            el.value = st.splits[i].amt? "R$ "+fmtMoneyInput(st.splits[i].amt) : "";
            renderSplitTotal();
          });
        });
        Array.prototype.forEach.call(box.querySelectorAll("[data-split-x]"), function(el){
          el.addEventListener("click", function(){
            st.splits.splice(parseInt(el.getAttribute("data-split-x"),10), 1);
            renderSplits();
          });
        });
        document.getElementById("nrSplitAdd").addEventListener("click", function(){
          st.splits.push({cat:"", amt:0});
          renderSplits();
        });
        renderSplitTotal();
      }
      document.getElementById("nrMulti").addEventListener("change", function(){
        st.multi = this.checked;
        if(st.multi && !st.splits.length) st.splits = [{cat:st.cat, amt:st.amount}, {cat:"", amt:0}];
        document.getElementById("nrSubRow").style.display = st.multi? "none" : "flex";
        if(st.multi) closePanels();
        renderSplits();
      });
      document.getElementById("nrSubRow").style.display = st.multi? "none" : "flex";
      renderSplits();
      /* ---------- Salvar ---------- */
      function removeEditing(){
        if(!tx) return;
        if(tx.multiGroup){
          S.txs.filter(function(x){ return x.multiGroup===tx.multiGroup; }).forEach(reverseTxEffects);
          S.txs = S.txs.filter(function(x){ return x.multiGroup!==tx.multiGroup; });
        } else {
          reverseTxEffects(tx);
          S.txs = S.txs.filter(function(x){ return x.id!==tx.id; });
        }
      }
      function doSave(){
        if(st.amount<=0){ toast("Coloque um valor maior que zero."); return false; }
        var desc = fieldVal("nrDesc").trim();
        var date = fieldVal("nrDate") || todayStr();
        var time = fieldVal("nrTime") || nowTime();
        var status = document.getElementById("nrDone").checked? "realizado" : "previsto";
        if(st.multi){
          var badSplit = st.splits.some(function(s){ return !s.cat || !(Number(s.amt)>0); });
          if(badSplit){ toast("Escolha a categoria e o valor de cada parte."); return false; }
          if(Math.abs(splitSum() - st.amount) >= 0.005){ toast("A soma das categorias precisa ser igual ao valor."); return false; }
          removeEditing();
          var gid = (tx && tx.multiGroup)? tx.multiGroup : uid();
          st.splits.forEach(function(s){
            S.txs.push({id:uid(), type:"in", kind:"normal", desc:desc || s.cat, amount:Math.round(Number(s.amt)*100)/100,
              category:s.cat, subcategory:"", account:st.acc, date:date, time:time, status:status,
              repeat:st.repeat, multiGroup:gid, loanId:null, billId:null, created:Date.now()});
          });
        } else {
          var keepId = tx? tx.id : uid();
          var keepKind = tx? tx.kind : "normal";
          var keepLoan = tx? tx.loanId : null, keepBill = tx? tx.billId : null;
          var keepCreated = tx? tx.created : Date.now();
          removeEditing();
          S.txs.push({id:keepId, type:"in", kind:keepKind, desc:desc || st.cat, amount:st.amount,
            category:st.cat, subcategory:st.sub, account:st.acc, date:date, time:time, status:status,
            repeat:st.repeat, multiGroup:null, loanId:keepLoan, billId:keepBill, created:keepCreated});
        }
        save(); render();
        return true;
      }
      document.getElementById("nrClose").addEventListener("click", closeSheet);
      document.getElementById("nrSaveTop").addEventListener("click", function(){
        if(doSave()){ closeSheet(); toast("Lançamento salvo."); }
      });
      var saveMore = document.getElementById("nrSaveMore");
      if(saveMore) saveMore.addEventListener("click", function(){
        if(doSave()){ toast("Lançamento salvo."); openReceitaForm(null); }
      });
      var nrDel = document.getElementById("nrDel");
      if(nrDel) nrDel.addEventListener("click", function(){
        if(tx.multiGroup){
          removeEditing(); save(); closeSheet(); render(); toast("Lançamento apagado.");
        } else deleteTx(tx.id);
      });
    }

    function reverseTxEffects(t){
      if(t.kind==="loan_in" && t.loanId){
        var l = loanById(t.loanId);
        if(l){ l.principal = Math.round((l.principal + (t.splitPrincipal||0))*100)/100; l.accrued = Math.round((l.accrued + (t.splitInterest||0))*100)/100; if(l.status==="quitado" && loanTotal(l)>0) l.status="aberto"; }
      }
      if(t.kind==="bill_pay" && t.billId){
        var b = billById(t.billId);
        if(b){ b.paidAmount = Math.round(((b.paidAmount||0) - t.amount)*100)/100; if(b.paidAmount < b.amount){ b.paid=false; b.paidDate=null; } }
      }
    }
    function deleteTx(id){
      var t = null;
      S.txs.forEach(function(x){ if(x.id===id) t=x; });
      if(!t) return;
      reverseTxEffects(t);
      if(t.kind==="loan_out" && t.loanId){
        /* Apagar a saída apaga a dívida E os recebimentos dela: sem
           isso, o dinheiro recebido continuaria nas contas com a
           dívida já apagada, quebrando a ligação saída↔entrada. */
        S.loans = S.loans.filter(function(l){ return l.id!==t.loanId; });
        S.txs = S.txs.filter(function(x){ return x.loanId!==t.loanId; });
      }
      S.txs = S.txs.filter(function(x){ return x.id!==id; });
      save(); closeSheet(); render(); toast("Lançamento apagado.");
    }

    /* ---- Depósito ----
       Depositar NÃO é dinheiro novo: é só mover dinheiro que a pessoa
       já tem de uma conta para outra (ex.: Dinheiro em mãos → Conta
       Corrente). Por isso aqui não existe a opção "dinheiro novo" —
       dinheiro novo entra pelo "Lançar saldo". O depósito grava uma
       transferência (sai da origem, entra no destino), então o saldo
       total (Conta Corrente + Dinheiro) não muda quando a origem e o
       destino são essas duas contas; para a Caixinha, o valor sai do
       saldo e entra na caixinha/Patrimônio, sem criar dinheiro.
       Também não deixa depositar mais do que a origem tem. */
    function openDepositForm(acc){
      var isCx = acc==="caixinha";
      var b0 = balances();
      openSheet(sheetHead(isCx? "Depositar na caixinha" : "Depositar na conta corrente")
        + '<div class="form-note">'
        + (isCx
          ? "<b>Só muda o dinheiro de lugar:</b> sai da conta escolhida e entra na Caixinha. Não é dinheiro novo — dinheiro novo entra pelo <b>Lançar saldo</b>."
          : "<b>Só muda o dinheiro de lugar:</b> sai do Dinheiro em mãos e entra na Conta Corrente. <b>O saldo total não muda.</b> Dinheiro novo entra pelo <b>Lançar saldo</b>.")
        + "</div>"
        + '<div class="field"><label>Valor (R$)</label><input id="dVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="field"><label>Origem</label><select id="dFrom">'
        + '<option value="dinheiro">Dinheiro em mãos ('+fmtPlain(b0.dinheiro)+")</option>"
        + (isCx? '<option value="conta">Conta Corrente ('+fmtPlain(b0.conta)+")</option>" : "")
        + "</select></div>"
        + '<div class="impact" id="dImpact"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn grn" id="dSave">Depositar</button></div>');
      var dImpact = document.getElementById("dImpact");
      function updImpact(){
        var amt = parseVal(fieldVal("dVal"));
        var from = fieldVal("dFrom");
        var b = balances();
        if(amt<=0){ dImpact.className = "impact"; dImpact.innerHTML = ""; return; }
        dImpact.className = "impact show";
        if(amt > b[from]){
          dImpact.innerHTML = "Você só tem <b>"+fmtPlain(b[from])+"</b> em "+accName(from)+".";
          return;
        }
        if(isCx){
          dImpact.innerHTML = accName(from)+" <b>"+fmtPlain(b[from])+" → "+fmtPlain(Math.round((b[from]-amt)*100)/100)+"</b> · Caixinha <b>"+fmtPlain(b.caixinha)+" → "+fmtPlain(Math.round((b.caixinha+amt)*100)/100)+"</b>";
        } else {
          var saldo = Math.round((b.conta + b.dinheiro)*100)/100;
          dImpact.innerHTML = "Dinheiro <b>"+fmtPlain(b.dinheiro)+" → "+fmtPlain(Math.round((b.dinheiro-amt)*100)/100)+"</b> · Conta Corrente <b>"+fmtPlain(b.conta)+" → "+fmtPlain(Math.round((b.conta+amt)*100)/100)+"</b><br>Saldo continua <b>"+fmtPlain(saldo)+"</b>.";
        }
      }
      document.getElementById("dVal").addEventListener("input", updImpact);
      document.getElementById("dFrom").addEventListener("change", updImpact);
      document.getElementById("dSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("dVal"));
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        var from = fieldVal("dFrom");
        var b = balances();
        if(amt > b[from]){ toast("Você só tem "+fmtPlain(b[from])+" em "+accName(from)+"."); return; }
        S.txs.push({id:uid(), type:"transfer", kind:"deposito", desc:"Depósito", amount:amt, category:"Depósito", subcategory:"", account:from, toAccount:acc, date:todayStr(), time:nowTime(), status:"realizado", created:Date.now()});
        save(); closeSheet(); render(); toast("Depósito registrado.");
      });
    }

    /* ---- Transferência ---- */
    function openTransferForm(){
      openSheet(sheetHead("Transferir")
        + '<div class="field"><label>Valor (R$)</label><input id="tVal" type="text" inputmode="decimal" placeholder="0,00"></div>'
        + '<div class="row2"><div class="field"><label>De</label><select id="tFrom">'+accOptions("conta")+'</select></div>'
        + '<div class="field"><label>Para</label><select id="tTo">'+accOptions("caixinha")+'</select></div></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="tSave">Transferir</button></div>');
      document.getElementById("tSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("tVal"));
        var from = fieldVal("tFrom"), to = fieldVal("tTo");
        if(amt<=0){ toast("Coloque um valor maior que zero."); return; }
        if(from===to){ toast("Escolha contas diferentes."); return; }
        S.txs.push({id:uid(), type:"transfer", kind:"transfer", desc:"Transferência", amount:amt, category:"Transferência", subcategory:"", account:from, toAccount:to, date:todayStr(), time:nowTime(), status:"realizado", created:Date.now()});
        save(); closeSheet(); render(); toast("Transferência registrada.");
      });
    }

    /* ---- Adicionar cliente (cadastro) ---- */
    function openClientForm(){
      openSheet(sheetHead("Adicionar cliente")
        + '<div class="field"><label>Nome do cliente</label><input id="ncName" type="text" placeholder="Nome"></div>'
        + '<div class="field"><label>CPF (opcional)</label><input id="ncCpf" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00"></div>'
        + '<div class="row2"><div class="field"><label>Nascimento (opcional)</label><input id="ncDob" type="date"></div>'
        + '<div class="field"><label>Telefone (opcional)</label><input id="ncPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="(11) 99999-9999"></div></div>'
        + '<div class="field"><label>Endereço (opcional)</label><input id="ncAddr" type="text" placeholder="Rua, número, bairro, cidade"></div>'
        + '<div class="err-msg" id="ncErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="ncSave">Salvar</button></div>', true);
      bindClientFieldFormat("ncCpf", "ncPhone");
      document.getElementById("ncSave").addEventListener("click", function(){
        var nm = fieldVal("ncName").trim();
        if(!nm){ toast("Coloque o nome do cliente."); return; }
        var vCpf = fieldVal("ncCpf"), vPhone = fieldVal("ncPhone"), vDob = fieldVal("ncDob");
        var vErr = validateClientData(vCpf, vPhone, vDob);
        if(vErr){ showFieldError("ncErr", vErr); toast(vErr); return; }
        /* CPF ou telefone de outro cliente: avisa a duplicidade e
           não cadastra de novo — a pessoa provavelmente já existe. */
        var dupCpf = clientByCpf(vCpf, null);
        if(dupCpf){ var mDup1 = "CPF duplicado: já existe um cliente com este CPF ("+dupCpf.name+")."; showFieldError("ncErr", mDup1); toast(mDup1); return; }
        var dupPhone = clientByPhone(vPhone, null);
        if(dupPhone){ var mDup2 = "Telefone duplicado: já existe um cliente com este telefone ("+dupPhone.name+")."; showFieldError("ncErr", mDup2); toast(mDup2); return; }
        /* Só o cadastro: nome e dados de contato. Sem seletor de
           origem aqui — a origem é escolhida na hora de adicionar
           cada dívida. Não cria dívida nem mexe em saldo nenhum. */
        var client = {id:uid(), name:nm, rate:null,
          cpf: digitsOnly(vCpf), dob: vDob || "", address: fieldVal("ncAddr").trim(), phone: phoneDigits(vPhone),
          origin: "", originLabel: ""};
        S.clients.push(client);
        save(); curTab = "clientes"; render(); toast("Cliente adicionado.");
        openClientProfile(client.id);
      });
    }

    /* ---- Editar cliente (a partir da aba Clientes) ----
       SÓ dados pessoais: nome, CPF, nascimento, telefone e endereço.
       Sem "Origem da dívida" aqui — venda, serviço ou empréstimo se
       adiciona pelo botão "Adicionar venda" no perfil do cliente
       (ou na aba Clientes), que é onde a origem de cada dívida é
       escolhida. Salvar aqui muda só os dados pessoais deste
       cliente: não toca em nenhuma dívida, origem já guardada,
       taxa ou valor existente. */
    function openClientEditForm(cid){
      var c = clientById(cid); if(!c) return;
      /* CPF já cadastrado E válido (validado no cadastro/edição):
         ele vira bloqueado aqui — aparece só para conferir, com o
         campo desabilitado, e salvar não o altera. Sem CPF (ou com
         um CPF antigo inválido), o campo continua editável para a
         pessoa cadastrar ou corrigir. */
      var cpfLocked = !!(c.cpf && isValidCPF(c.cpf));
      openSheet(sheetHead("Editar cliente")
        + '<div class="field"><label>Nome do cliente</label><input id="ecName" type="text" value="'+esc(c.name)+'"></div>'
        + (cpfLocked
          ? '<div class="field"><label>CPF</label><input id="ecCpf" type="text" autocomplete="off" value="'+esc(formatCPF(c.cpf))+'" disabled aria-disabled="true"><div class="hint-val">CPF já cadastrado e confirmado — não pode ser alterado.</div></div>'
          : '<div class="field"><label>CPF (opcional)</label><input id="ecCpf" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" value="'+esc(c.cpf? formatCPF(c.cpf):"")+'"></div>')
        + '<div class="row2"><div class="field"><label>Nascimento (opcional)</label><input id="ecDob" type="date" value="'+esc(c.dob||"")+'"></div>'
        + '<div class="field"><label>Telefone (opcional)</label><input id="ecPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="(11) 99999-9999" value="'+esc(c.phone? formatPhoneBR(c.phone):"")+'"></div></div>'
        + '<div class="field"><label>Endereço (opcional)</label><input id="ecAddr" type="text" placeholder="Rua, número, bairro, cidade" value="'+esc(c.address||"")+'"></div>'
        + '<div class="err-msg" id="ecErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="ecSave">Salvar</button></div>', true);
      bindClientFieldFormat("ecCpf", "ecPhone");
      document.getElementById("ecSave").addEventListener("click", function(){
        var nm = fieldVal("ecName").trim();
        if(!nm){ toast("Coloque o nome do cliente."); return; }
        /* CPF bloqueado: o valor salvo é sempre o que já estava
           cadastrado — o campo desabilitado nem é lido. */
        var vCpf = cpfLocked? c.cpf : fieldVal("ecCpf");
        var vPhone = fieldVal("ecPhone"), vDob = fieldVal("ecDob");
        var vErr = validateClientData(vCpf, vPhone, vDob);
        if(vErr){ showFieldError("ecErr", vErr); toast(vErr); return; }
        c.name = nm;
        c.cpf = cpfLocked? digitsOnly(c.cpf) : digitsOnly(vCpf);
        c.phone = phoneDigits(vPhone);
        c.dob = vDob || "";
        c.address = fieldVal("ecAddr").trim();
        save(); closeSheet(); render(); toast("Cliente salvo.");
      });
    }

    /* ---- Excluir cliente: apaga o cliente, as dívidas dele e os
       recebimentos ligados a essas dívidas (as saídas dos empréstimos
       e as entradas dos recebimentos, que são lançamentos com o
       loanId dessas dívidas). Saldos, extrato e gráficos recalculam
       sozinhos a partir dos lançamentos que restam — os dados dos
       outros clientes não são tocados. É esta mesma função que o
       "Apagar cliente" do perfil usa. */
    function deleteClient(cid){
      var ids = S.loans.filter(function(l){ return l.clientId===cid; }).map(function(l){ return l.id; });
      S.clients = S.clients.filter(function(x){ return x.id!==cid; });
      S.loans = S.loans.filter(function(l){ return l.clientId!==cid; });
      S.txs = S.txs.filter(function(t){ return ids.indexOf(t.loanId)<0; });
      save(); closeSheet(); render(); toast("Cliente apagado.");
    }
    function openClientDeleteConfirm(cid){
      var c = clientById(cid); if(!c) return;
      refreshAllLoans();
      var tt = clientTotals(cid);
      var myLoans = S.loans.filter(function(l){ return l.clientId===cid; });
      var loanIds = myLoans.map(function(l){ return l.id; });
      var recv = S.txs.filter(function(t){ return t.kind==="loan_in" && loanIds.indexOf(t.loanId)>=0; });
      var recvTotal = 0; recv.forEach(function(t){ recvTotal += t.amount; });
      recvTotal = Math.round(recvTotal*100)/100;
      openSheet(sheetHead("Excluir cliente")
        + '<div class="kv"><span class="k">Cliente</span><span class="v">'+esc(c.name)+'</span></div>'
        + '<div class="kv"><span class="k">Dívidas</span><span class="v">'+myLoans.length+(tt.total>0? " · "+fmtPlain(tt.total)+" a receber":"")+'</span></div>'
        + '<div class="kv"><span class="k">Recebimentos</span><span class="v">'+recv.length+(recvTotal>0? " · "+fmtPlain(recvTotal):"")+'</span></div>'
        + '<div class="form-note" style="margin-top:12px">Excluir <b>'+esc(c.name)+'</b> apaga também <b>todas as dívidas e os recebimentos</b> deste cliente. Os outros clientes e lançamentos não mudam.</div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn red-ghost" id="cdConfirm">Excluir cliente</button></div>');
      document.getElementById("cdConfirm").addEventListener("click", function(){ deleteClient(cid); });
    }

    /* ---- Adicionar / editar ativo ---- */
    function assetCatOptions(sel){
      /* Mesmos grupos da aba Ativos, para a pessoa achar a categoria
         pelo grupo: Finanças, Automóveis, Imóveis, Outros bens. */
      var html = "";
      ASSET_GROUPS.forEach(function(group){
        var opts = "";
        group.cats.forEach(function(cid){
          var cat = null;
          for(var i=0;i<ASSET_CATS.length;i++) if(ASSET_CATS[i].id===cid) cat = ASSET_CATS[i];
          if(!cat || cat.auto) return;
          opts += '<option value="'+cat.id+'"'+(sel===cat.id?" selected":"")+">"+oi(assetIcon(cat))+esc(cat.name)+"</option>";
        });
        if(opts) html += '<optgroup label="'+esc(group.name)+'">'+opts+'</optgroup>';
      });
      /* Qualquer categoria fora dos grupos (segurança) entra solta. */
      ASSET_CATS.filter(function(c){ return !c.auto && !assetGroupOf(c.id); }).forEach(function(c){
        html += '<option value="'+c.id+'"'+(sel===c.id?" selected":"")+">"+oi(assetIcon(c))+esc(c.name)+"</option>";
      });
      return html;
    }
    function openAssetForm(asset){
      var a = asset || {category:"acoes", name:"", qty:"", unitValue:"", value:"", obs:""};
      var isStock = a.category==="acoes";
      var valShown = isStock? (a.unitValue || (a.qty? Math.round(a.value/a.qty*100)/100 : "")) : a.value;
      openSheet(sheetHead(asset? "Editar ativo" : "Adicionar ativo")
        + '<div class="field"><label>Categoria</label><select id="aCat">'+assetCatOptions(a.category)+'</select></div>'
        + '<div class="field" id="aTypeWrap" style="display:none"><label>Tipo</label><select id="aType"></select></div>'
        + '<div class="field"><label id="aNameLabel">'+(isStock? "Nome ou código da ação":"Nome")+'</label><input id="aName" type="text" value="'+esc(a.name)+'" placeholder="'+(isStock? "Ex.: PETR4":"Nome")+'"></div>'
        + '<div class="field" id="aQtyWrap" style="display:'+(isStock?"block":"none")+'"><label>Quantidade</label><input id="aQty" type="text" inputmode="decimal" value="'+(a.qty? String(a.qty).replace(".",","):"")+'" placeholder="0"></div>'
        + '<div class="field"><label id="aValLabel">'+(isStock? "Valor por ação (R$)":"Valor (R$)")+'</label><input id="aVal" type="text" inputmode="decimal" value="'+(valShown? fmtMoneyInput(valShown):"")+'" placeholder="0,00"><div class="hint-val" id="aPreview"></div></div>'
        + '<div class="field"><label>Observação (opcional)</label><input id="aObs" type="text" value="'+esc(a.obs||"")+'" placeholder=""></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="aSave">Salvar</button></div>'
        + (asset? '<div class="btnrow"><button class="btn red-ghost block" id="aDel">Apagar ativo</button></div>' : ""), true);
      var typeSel = a.type || "";
      function syncCat(){
        var cat = fieldVal("aCat");
        var stock = cat==="acoes";
        document.getElementById("aQtyWrap").style.display = stock? "block":"none";
        document.getElementById("aValLabel").textContent = stock? "Valor por ação (R$)" : "Valor (R$)";
        document.getElementById("aNameLabel").textContent = stock? "Nome ou código da ação" : "Nome";
        /* Tipo: aparece em TODAS as categorias de todos os grupos
           (Finanças, Automóveis, Imóveis, Outros bens) — são as
           opções de dentro da categoria escolhida. */
        var types = ASSET_TYPES[cat];
        var tw = document.getElementById("aTypeWrap");
        if(types){
          tw.style.display = "block";
          document.getElementById("aType").innerHTML = types.map(function(t){ return '<option value="'+esc(t)+'"'+(typeSel===t?" selected":"")+">"+esc(t)+"</option>"; }).join("");
        } else {
          tw.style.display = "none";
        }
        preview();
      }
      function preview(){
        var el = document.getElementById("aPreview");
        if(fieldVal("aCat")==="acoes"){
          var q = parseVal(fieldVal("aQty")), v = parseVal(fieldVal("aVal"));
          el.textContent = (q>0 && v>0)? "Total: "+fmtPlain(Math.round(q*v*100)/100) : "";
        } else el.textContent = "";
      }
      document.getElementById("aCat").addEventListener("change", syncCat);
      document.getElementById("aType").addEventListener("change", function(){ typeSel = fieldVal("aType"); });
      document.getElementById("aQty").addEventListener("input", preview);
      document.getElementById("aVal").addEventListener("input", preview);
      syncCat();
      document.getElementById("aSave").addEventListener("click", function(){
        var cat = fieldVal("aCat");
        var nm = fieldVal("aName").trim();
        if(!nm){ toast("Coloque o nome do ativo."); return; }
        var v = parseVal(fieldVal("aVal"));
        if(v<=0){ toast("Coloque um valor maior que zero."); return; }
        var qty = null, unit = null, total = v;
        if(cat==="acoes"){
          qty = parseVal(fieldVal("aQty"));
          if(qty<=0){ toast("Coloque a quantidade."); return; }
          unit = v; total = Math.round(qty*v*100)/100;
        }
        var type = ASSET_TYPES[cat]? (fieldVal("aType") || null) : null;
        var rec = {id: asset? asset.id : uid(), category:cat, name:nm, type:type, qty:qty, unitValue:unit, value:total, obs:fieldVal("aObs").trim(), created: asset? asset.created : Date.now()};
        if(asset) S.assets = S.assets.map(function(x){ return x.id===asset.id? rec : x; });
        else S.assets.push(rec);
        save(); closeSheet(); if(curTab!=="ativos"){ curTab="ativos"; } assetsOpen[cat]=true; var grp=assetGroupOf(cat); if(grp) assetsGroupOpen[grp.id]=true; render(); toast("Ativo salvo.");
      });
      var del = document.getElementById("aDel");
      if(del) del.addEventListener("click", function(){
        S.assets = S.assets.filter(function(x){ return x.id!==asset.id; });
        save(); closeSheet(); render(); toast("Ativo apagado.");
      });
    }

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
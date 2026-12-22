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
      {q:"Como baixar o app?",
       a:"<strong>Google Chrome (Android):</strong> abra yourdc.com.br, toque nos três pontinhos ⋮ e em <strong>Instalar app</strong> (ou Adicionar à tela inicial). Confirme em Instalar.<br><br><strong>Safari (iPhone):</strong> abra yourdc.com.br, toque em <strong>Compartilhar</strong> (quadrado com seta para cima), role e toque em <strong>Adicionar à Tela de Início</strong>, depois em Adicionar.<br><br><button type=\"button\" class=\"btn org sm\" data-open-baixar>Baixar o app</button>"},
      {q:"Como crio minha conta?",
       a:"Na tela de entrada, toque em Criar conta e coloque seu nome completo, seu e-mail e uma senha. Enviamos um link de confirmação para o seu e-mail: abra o e-mail e toque no link para confirmar que a conta é sua e entrar. Se preferir, toque em Entrar com Google — a conta é criada com o e-mail do Google, sem precisar de senha."},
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
      {q:"O e-mail de confirmação não chegou. O que faço?",
       a:"Confira a caixa de spam (lixo eletrônico) do seu e-mail — às vezes o e-mail com o link cai lá. Na tela de confirmação, toque em Reenviar e-mail para receber um novo link."},
      {q:"Posso usar sem criar conta?",
       a:"Pode: toque em Continuar como visitante. O app funciona normalmente, mas os dados ficam só neste aparelho, sem backup em nuvem — se você trocar ou perder o aparelho, eles não voltam."}    ];
    function openContatoSheet(){
      var html = sheetHead("Contate-nos")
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
        + '<div class="contact-card">'
        + '<div class="cc-ic" aria-hidden="true">✉️</div>'
        + '<div class="cc-label">E-mail de contato</div>'
        + '<div class="cc-mail">'+LEGAL_CONTACT+'</div>'
        + '<div class="btnrow">'
        + '<a class="btn org" href="mailto:'+LEGAL_CONTACT+'" style="text-decoration:none">Enviar e-mail</a>'
        + '<button type="button" class="btn ghost" id="ctCopyMail">Copiar e-mail</button>'
        + '</div></div>';
      openSheet(html, true);
      var ctCopy = document.getElementById("ctCopyMail");
      if(ctCopy) ctCopy.addEventListener("click", function(){
        function copied(){ toast("E-mail copiado: " + LEGAL_CONTACT); }
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(LEGAL_CONTACT).then(copied, function(){ toast(LEGAL_CONTACT); });
        } else { toast(LEGAL_CONTACT); }
      });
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
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-open-baixar]"), function(btn){
        btn.addEventListener("click", function(){ openSettings("baixar"); });
      });
      bindSugestoesForm();
    }

    /* ================= Forms helpers ================= */
    function accOptions(sel){
      return ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(sel===a.id?" selected":"")+">"+oi(accIcon(a.id))+accName(a.id)+"</option>"; }).join("");
    }
    /* Categorias do lançamento do +: todas entram, inclusive as de
       renda fixa (Salário, Pró-labore, Aposentadoria) — a renda fixa
       agora É um lançamento do + (recorrente mensal), e não mora mais
       em aba nem em Configurações. Ao EDITAR um lançamento antigo
       cuja categoria não está na lista, a categoria dele continua na
       lista (é o sel), para a edição não trocar a categoria de
       ninguém. */
    function catOptions(type, sel){
      var list = type==="in"? allInCats() : allOutCats();
      sel = sel? resolveCatName(type, sel) : sel;
      var html = list.map(function(c){ return '<option value="'+esc(c.name)+'"'+(sel===c.name?" selected":"")+">"+oi(catIcon(type, c.name))+esc(c.name)+"</option>"; }).join("");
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
        /* 0.87: "Adicionar venda" no menu do + — antes, quem queria
           lançar uma dívida por aqui só tinha "Adicionar cliente" e
           caía no formulário de cadastro (era o bug: "adicionar
           dívida" abria o cadastro de cliente). Agora a venda abre
           direto na busca de cliente. */
        + '<button class="menu-item" data-act="venda"><span class="ic">'+thIcon("misc","menuVenda","🛍️")+'</span>Adicionar venda</button>'
        /* 0.92 (decisão do dono): "Emprestar dinheiro" saiu do menu do +
           — é a mesma função de venda. O empréstimo continua em
           "Adicionar venda" (grupo Empréstimo) e no botão "Emprestar"
           do perfil do cliente (revisão do dono, 16:14). */
        + '<button class="menu-item" data-act="cliente"><span class="ic">'+thIcon("misc","menuCliente","👤")+'</span>Adicionar cliente</button>'
        + '<button class="menu-item" data-act="transferir"><span class="ic">'+thIcon("misc","menuTransferir","🔁")+'</span>Transferir</button>'
        /* Botão de bloqueio: mora aqui no menu do +, no fim da lista —
           não ocupa a tela nem atrapalha nenhum valor. Só aparece com
           o PIN ativado, e tocar nele pede confirmação antes de
           bloquear (confirmLock). */
        + (pinEnabled()? '<button class="menu-item" data-act="bloquear"><span class="ic">🔒</span>Bloquear app</button>' : ""));
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-act]"), function(el){
        el.addEventListener("click", function(){
          var a = el.getAttribute("data-act");
          if(a==="receita") openTxForm("in");
          else if(a==="venda") openLoanForm();
          /* 0.92: o item "emprestimo" saiu do menu (o "Emprestar" do
             perfil do cliente continua). */
          else if(a==="cliente") openClientForm();
          else if(a==="conta") openBillForm();
          else if(a==="transferir") openTransferForm();
          else if(a==="bloquear") confirmLock();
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
        + '<div class="err-msg" id="fErr" style="display:none"></div>'
        + '<div class="row2"><div class="field"><label>Categoria</label><select id="fCat">'+catOptions("out", t.category)+'</select></div>'
        + '<div class="field"><label>Subcategoria</label><select id="fSub">'+subOptions("out", t.category, t.subcategory)+'</select></div></div>'
        + '<div class="row2"><div class="field"><label>Conta</label><select id="fAcc">'+accOptions(t.account)+'</select></div>'
        + '<div class="field" id="fDateField"><label>Data vencimento</label><input id="fDate" type="date" value="'+t.date+'"></div></div>' 
        + '<div class="switch-row"><span>Já paguei</span><span class="switch sm"><input type="checkbox" id="fDone"'+(t.status==="realizado"?" checked":"")+'><span class="tr"></span></span></div>'
        + '<div class="hint-val" id="fDoneHint" style="margin:2px 0 0"></div>'
        + '<div class="hint-val" id="fWarn" style="margin:2px 0 0"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button>'
        + '<button class="btn org" id="fSave">Salvar</button></div>'
        + (tx? '<div class="btnrow"><button class="btn red-ghost block" id="fDel">Apagar lançamento</button></div>' : ""), true);
      /* 0.92: o mesmo aviso do "Efetivada" — "Já paguei" ligado, o
         dinheiro sai na hora; desligado, fica previsto para a data. */
      function fDoneHint(){
        var el = document.getElementById("fDoneHint"); if(!el) return;
        var done = document.getElementById("fDone");
        var d = fieldVal("fDate") || todayStr();
        var df = document.getElementById("fDateField");
        if(df) df.style.display = (done && done.checked)? "none" : "";
        el.textContent = (done && done.checked)
          ? "O dinheiro sai da conta na hora."
          : "Previsto — o dinheiro sai em "+dstr(d)+".";
      }
      var fDoneEl = document.getElementById("fDone");
      if(fDoneEl) fDoneEl.addEventListener("change", fDoneHint);
      var fDateEl = document.getElementById("fDate");
      if(fDateEl){ fDateEl.addEventListener("input", fDoneHint); fDateEl.addEventListener("change", fDoneHint); }
      fDoneHint();
      /* 0.92: aviso de saldo insuficiente — só quando o dinheiro sai na
         hora ("Já paguei" ligado); previsto não tira nada da conta. */
      function fWarnSync(){
        var el = document.getElementById("fWarn"); if(!el) return;
        var done = document.getElementById("fDone");
        el.textContent = (done && done.checked)
          ? insufficientWarn(fieldVal("fAcc"), parseVal(fieldVal("fVal")))
          : "";
      }
      var fValEl = document.getElementById("fVal");
      if(fValEl) fValEl.addEventListener("input", fWarnSync);
      var fAccEl = document.getElementById("fAcc");
      if(fAccEl) fAccEl.addEventListener("change", fWarnSync);
      var fDoneEl2 = document.getElementById("fDone");
      if(fDoneEl2) fDoneEl2.addEventListener("change", fWarnSync);
      fWarnSync();
      document.getElementById("fCat").addEventListener("change", function(){
        document.getElementById("fSub").innerHTML = subOptions("out", this.value, "");
      });
      document.getElementById("fVal").addEventListener("input", function(){
        var fe = document.getElementById("fErr");
        if(fe) fe.style.display = "none";
      });
      document.getElementById("fSave").addEventListener("click", function(){
        var amt = parseVal(fieldVal("fVal"));
        /* Erro em linha própria, abaixo do valor (não o aviso
           flutuante, que cobria o campo Conta). */
        var fe = document.getElementById("fErr");
        if(amt<=0){ if(fe){ fe.textContent = "Coloque um valor maior que zero."; fe.style.display = "block"; } return; }
        if(fe) fe.style.display = "none";
        var desc = fieldVal("fDesc").trim() || fieldVal("fCat");
        var done = document.getElementById("fDone").checked;
        if(tx){ reverseTxEffects(tx); S.txs = S.txs.filter(function(x){ return x.id!==tx.id; }); }
        S.txs.push({id: tx?tx.id:uid(), type:"out", kind: tx?tx.kind:"normal", desc:desc, amount:amt,
          category:fieldVal("fCat"), subcategory:fieldVal("fSub"), account:fieldVal("fAcc"),
          date: done? ((tx && tx.status==="realizado")? tx.date : todayStr()) : (fieldVal("fDate")||todayStr()),
          time: (done && tx && tx.status==="realizado" && tx.time)? tx.time : nowTime(),
          status:done?"realizado":"previsto",
          loanId: tx?tx.loanId:null, billId: tx?tx.billId:null,
          cardId: tx?tx.cardId:null,
          /* Gasto no cartão: a edição mantém o cartão e recalcula o
             vencimento da fatura a partir da data (que pode ter sido
             editada) — sem isso a fatura perderia o vencimento. */
          dueDate: (tx && tx.kind==="cartao" && tx.cardId)? cardDueDateFor(tx.cardId, fieldVal("fDate")||todayStr()) : null,
          created: tx?tx.created:Date.now()});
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
        repOn: !!(tx && tx.repeat && tx.repeat!=="none"),
        repDate: (tx && tx.repeat && tx.repeat!=="none")? tx.date : "",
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
        + '<div class="err-msg" id="nrErr" style="display:none"></div>'
        + '<div class="nr-panel" id="nrCalcPanel" style="display:none"><div class="nr-calc-expr" id="nrCalcExpr"></div><div class="nr-calc-res" id="nrCalcRes">R$ 0,00</div><div class="nr-calc" id="nrCalcKeys"></div></div>'
        + '<div class="nr-row"><span class="nr-ic">🔁</span><span class="nr-main"><span class="nr-lbl">Recorrência</span><div class="nr-val" id="nrRepVal">Não recorrente</div></span><span class="switch sm"><input type="checkbox" id="nrRepOn"'+(st.repOn? " checked":"")+' aria-label="Ativar recorrência"><span class="tr"></span></span></div>'
        + '<div class="nr-panel" id="nrRepPanel" style="display:none"><div class="field" style="margin:2px 2px 6px"><label>Data exata da recorrência</label><input type="date" id="nrRepDate" value="'+esc(st.repDate)+'" aria-label="Data exata da recorrência"></div></div>'
        + '<div class="hint-val" id="nrRepHint" style="margin:2px 4px 0;display:none"></div>'
        + '<div class="nr-row"><span class="nr-ic">▦</span><span class="nr-main"><div class="nr-val">Multicategorias</div></span><span class="switch"><input type="checkbox" id="nrMulti"'+(st.multi? " checked":"")+'><span class="tr"></span></span></div>'
        + '<div id="nrSplits"></div>'
        + '<div class="nr-row nr-row-date" id="nrDateRow"><span class="nr-ic">📅</span><span class="nr-main"><div class="nr-val">Data vencimento</div></span><span class="nr-date-inps"><input type="date" id="nrDate" value="'+(tx? tx.date : todayStr())+'" aria-label="Data de vencimento"><input type="time" id="nrTime" value="'+(tx && tx.time? tx.time : nowTime())+'" aria-label="Hora"></span></div>'
        + '<div class="nr-row"><span class="nr-ic">✓</span><span class="nr-main"><div class="nr-val">Efetivada</div></span><span class="switch sm"><input type="checkbox" id="nrDone"'+(!tx || tx.status==="realizado"? " checked":"")+'><span class="tr"></span></span></div>'
        + '<div class="hint-val" id="nrDoneHint" style="margin:2px 4px 0"></div>'
        + '<button class="nr-row" id="nrCatRow"><span id="nrCatIc">'+catCircle(inCatByName(st.cat))+'</span><span class="nr-main"><span class="nr-lbl">Categoria</span><div class="nr-val" id="nrCatVal">'+esc(st.cat)+'</div></span><span class="nr-chev">▾</span><span class="nr-plus" aria-hidden="true">+</span></button>'
        + '<div class="nr-panel" id="nrCatPanel" style="display:none"><div class="nr-search"><span aria-hidden="true">🔍</span><input id="nrCatSearch" type="search" autocomplete="off" placeholder="Buscar" aria-label="Buscar categoria"></div><div id="nrCatList"></div><div class="nr-newrow" id="nrCatNew" style="display:none"><input id="nrCatNewName" type="text" placeholder="Nome da nova categoria"><button class="btn grn" id="nrCatNewBtn">Criar</button></div></div>'
        + '<button class="nr-row" id="nrSubRow"><span class="nr-ic">▸</span><span class="nr-main"><span class="nr-lbl">Subcategoria</span><div class="nr-val'+(st.sub? "" : " ph")+'" id="nrSubVal">'+esc(st.sub || "Subcategoria")+'</div></span><span class="nr-chev">▾</span><span class="nr-plus" aria-hidden="true">+</span></button>'
        + '<div class="nr-panel" id="nrSubPanel" style="display:none"><div id="nrSubList"></div><div class="nr-newrow" id="nrSubNew" style="display:none"><input id="nrSubNewName" type="text" placeholder="Nome da nova subcategoria"><button class="btn grn" id="nrSubNewBtn">Criar</button></div></div>'
        + '<div style="margin-top:14px"><div class="nr-lbl" style="padding:0 2px 2px">Conta</div>'
        + '<button class="nr-row" id="nrAccRow" style="border-bottom:none"><span id="nrAccIc">'+accCircle(st.acc)+'</span><span class="nr-main"><div class="nr-val" id="nrAccVal">'+accName(st.acc)+'</div></span><span class="nr-chev">▾</span></button></div>'
        + '<div class="nr-panel" id="nrAccPanel" style="display:none"></div>'
        + (!isEdit? '<div class="foot"><button class="btn ghost block" id="nrSaveMore">Salvar e continuar</button></div>' : "")
        + (isEdit? '<div class="btnrow"><button class="btn red-ghost block" id="nrDel">Apagar lançamento</button></div>' : "");
      openSheet(html, true);
      /* 0.92: deixar claro o que "Efetivada" faz — ligada, o dinheiro
         entra na conta na hora; desligada, fica previsto para a data
         de vencimento do campo acima. */
      function nrDoneHint(){
        var el = document.getElementById("nrDoneHint"); if(!el) return;
        var done = document.getElementById("nrDone");
        var d = fieldVal("nrDate") || todayStr();
        var row = document.getElementById("nrDateRow");
        if(row) row.style.display = (done && done.checked)? "none" : "flex";
        el.textContent = (done && done.checked)
          ? "O dinheiro entra na conta na hora."
          : "Previsto — o dinheiro entra em "+dstr(d)+".";
      }
      var nrDoneEl = document.getElementById("nrDone");
      if(nrDoneEl) nrDoneEl.addEventListener("change", nrDoneHint);
      var nrDateEl = document.getElementById("nrDate");
      if(nrDateEl){ nrDateEl.addEventListener("input", nrDoneHint); nrDateEl.addEventListener("change", nrDoneHint); }
      nrDoneHint();
      var PANELS = ["nrCalcPanel","nrCatPanel","nrSubPanel","nrAccPanel"];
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
      /* Erro de valor em linha própria, abaixo do campo (não o aviso
         flutuante, que cobria o campo Conta): some ao digitar. */
      function nrErr(msg){
        var el = document.getElementById("nrErr");
        if(el){ el.textContent = msg || ""; el.style.display = msg? "block" : "none"; }
      }
      valEl.addEventListener("input", function(){
        nrErr("");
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
      /* ---------- Recorrência ---------- */
      /* 0.99.3 (decisão do dono): um botão único ativa/desativa a
         recorrência. Ativando, aparece o calendário para escolher a
         DATA EXATA — sem data pré-definida e sem frequência
         pré-selecionada num lançamento novo. A data escolhida é a
         âncora da recorrência (vira a data do lançamento). Editando
         um lançamento já recorrente, data e frequência atuais vêm
         preenchidas. Desativar limpa a escolha. */
      function renderRepVal(){
        var el = document.getElementById("nrRepVal"); if(!el) return;
        if(!st.repOn){ el.textContent = "Não recorrente"; return; }
        if(st.repDate) el.textContent = "Recorrente · "+dstr(st.repDate);
        else el.textContent = "Escolher data";
      }
      function renderRepHint(){
        var el = document.getElementById("nrRepHint"); if(!el) return;
        el.style.display = st.repOn? "block" : "none";
        if(!st.repOn) return;
        if(!st.repDate) el.textContent = "Escolha a data exata no calendário.";
        else el.textContent = "Repete "+nrRepeatLabel(st.repeat && st.repeat!=="none"? st.repeat : "mensal").toLowerCase()+" a partir de "+dstr(st.repDate)+".";
      }
      function syncRepPanel(){
        var panel = document.getElementById("nrRepPanel");
        if(panel) panel.style.display = st.repOn? "block" : "none";
        renderRepVal(); renderRepHint();
      }
      var nrRepDateEl = document.getElementById("nrRepDate");
      if(nrRepDateEl) nrRepDateEl.addEventListener("change", function(){
        st.repDate = this.value || "";
        if(st.repDate){
          var nd = document.getElementById("nrDate");
          if(nd) nd.value = st.repDate;
          nrDoneHint();
        }
        syncRepPanel();
      });
      var nrRepOnEl = document.getElementById("nrRepOn");
      if(nrRepOnEl) nrRepOnEl.addEventListener("change", function(){
        st.repOn = !!this.checked;
        if(st.repOn){
          /* 1.2.1: sem botões de frequência — só o calendário.
             Novo: data vazia, repete todo mês a partir dela.
             Editando recorrente: mantém frequência e data atuais. */
          st.repeat = (tx && tx.repeat && tx.repeat!=="none")? tx.repeat : "mensal";
          st.repDate = (tx && tx.repeat && tx.repeat!=="none")? tx.date : "";
          if(nrRepDateEl) nrRepDateEl.value = st.repDate;
          if(nrRepDateEl) nrRepDateEl.focus();
        } else {
          st.repeat = "none"; st.repDate = "";
          if(nrRepDateEl) nrRepDateEl.value = "";
        }
        syncRepPanel();
      });
      syncRepPanel();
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
          return '<button class="nr-opt" data-acc="'+a.id+'">'+accCircle(a.id)+'<span class="nm">'+accName(a.id)+'</span><span class="bal">'+fmtPlain(bal[a.id])+'</span>'+(st.acc===a.id? '<span class="ck" style="color:var(--red)">●</span>' : "")+'</button>';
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
        if(st.amount<=0){ nrErr("Coloque um valor maior que zero."); return false; }
        if(st.repOn && !st.repDate){ toast("Escolha a data exata da recorrência no calendário."); var rd=document.getElementById("nrRepDate"); if(rd) rd.focus(); return false; }
        var desc = fieldVal("nrDesc").trim();
        var doneChecked = document.getElementById("nrDone").checked;
        /* 1.2.1: Efetivada marcada entra no dia/hora do lançamento
           (editando um já efetivado, mantém dia/hora originais);
           desmarcada usa a Data vencimento escolhida. */
        var date, time;
        if(st.repOn){ date = st.repDate; time = nowTime(); }
        else if(doneChecked){
          date = (tx && tx.status==="realizado")? tx.date : todayStr();
          time = (tx && tx.status==="realizado" && tx.time)? tx.time : nowTime();
        } else { date = fieldVal("nrDate") || todayStr(); time = fieldVal("nrTime") || nowTime(); }
        var status = doneChecked? "realizado" : "previsto";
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
      /* 0.87: só o recebimento REALIZADO mexe na dívida. O previsto
         (parcela de venda parcelada) nunca afetou a dívida — apagar
         ele do extrato só tira a projeção daquele mês. */
      if(t.kind==="loan_in" && t.loanId && t.status==="realizado"){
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
        + '<div class="hint-val" id="tWarn" style="margin:2px 0 0"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="tSave">Transferir</button></div>');
      /* 0.92: aviso de saldo insuficiente antes de confirmar. */
      function tWarnSync(){
        var el = document.getElementById("tWarn"); if(!el) return;
        el.textContent = insufficientWarn(fieldVal("tFrom"), parseVal(fieldVal("tVal")));
      }
      var tValEl = document.getElementById("tVal");
      if(tValEl) tValEl.addEventListener("input", tWarnSync);
      var tFromEl = document.getElementById("tFrom");
      if(tFromEl) tFromEl.addEventListener("change", tWarnSync);
      tWarnSync();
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
        + '<div class="field"><label>Nome do cliente</label><input id="ncName" type="text" placeholder="Nome" maxlength="120"></div>'
        + '<div class="field"><label>CPF (opcional)</label><input id="ncCpf" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00"></div>'
        + '<div class="row2"><div class="field"><label>Nascimento (opcional)</label><input id="ncDob" type="date"></div>'
        + '<div class="field"><label>Telefone (opcional)</label><input id="ncPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="(11) 99999-9999"></div></div>'
        + '<div class="field"><label>Endereço (opcional)</label><input id="ncAddr" type="text" placeholder="Rua, número, bairro, cidade" maxlength="300"></div>'
        + '<div class="err-msg" id="ncErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="ncSave">Salvar</button></div>', true);
      bindClientFieldFormat("ncCpf", "ncPhone");
      document.getElementById("ncSave").addEventListener("click", function(){
        var nm = fieldVal("ncName").trim().slice(0,120);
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
          cpf: digitsOnly(vCpf), dob: vDob || "", address: fieldVal("ncAddr").trim().slice(0,300), phone: phoneDigits(vPhone),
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
        + '<div class="field"><label>Nome do cliente</label><input id="ecName" type="text" value="'+esc(c.name)+'" maxlength="120"></div>'
        + (cpfLocked
          ? '<div class="field"><label>CPF</label><input id="ecCpf" type="text" autocomplete="off" value="'+esc(formatCPF(c.cpf))+'" disabled aria-disabled="true"><div class="hint-val">CPF já cadastrado e confirmado — não pode ser alterado.</div></div>'
          : '<div class="field"><label>CPF (opcional)</label><input id="ecCpf" type="text" inputmode="numeric" autocomplete="off" placeholder="000.000.000-00" value="'+esc(c.cpf? formatCPF(c.cpf):"")+'"></div>')
        + '<div class="row2"><div class="field"><label>Nascimento (opcional)</label><input id="ecDob" type="date" value="'+esc(c.dob||"")+'"></div>'
        + '<div class="field"><label>Telefone (opcional)</label><input id="ecPhone" type="tel" inputmode="tel" autocomplete="off" placeholder="(11) 99999-9999" value="'+esc(c.phone? formatPhoneBR(c.phone):"")+'"></div></div>'
        + '<div class="field"><label>Endereço (opcional)</label><input id="ecAddr" type="text" placeholder="Rua, número, bairro, cidade" value="'+esc(c.address||"")+'" maxlength="300"></div>'
        + '<div class="err-msg" id="ecErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn org" id="ecSave">Salvar</button></div>', true);
      bindClientFieldFormat("ecCpf", "ecPhone");
      document.getElementById("ecSave").addEventListener("click", function(){
        var nm = fieldVal("ecName").trim().slice(0,120);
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
        c.address = fieldVal("ecAddr").trim().slice(0,300);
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
      var openCount = myLoans.filter(function(l){ return l.status==="aberto"; }).length;
      /* Mesma lista do Histórico do perfil (0.89): os recebimentos
         contam todos os valores a receber do cliente, inclusive a
         venda a prazo de 1 parcela, que não tem lançamento. */
      var recv = clientReceipts(cid);
      var recvTotal = 0; recv.forEach(function(t){ recvTotal += t.amount; });
      recvTotal = Math.round(recvTotal*100)/100;
      openSheet(sheetHead("Excluir cliente")
        + '<div class="kv"><span class="k">Cliente</span><span class="v">'+esc(c.name)+'</span></div>'
        + '<div class="kv"><span class="k">Dívidas</span><span class="v">'+openCount+(tt.total>0? " · "+fmtPlain(tt.total)+" a receber":"")+'</span></div>'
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
    /* ---- Busca de cliente compartilhada (0.88) ----
       A mesma busca serve em dois lugares: a folha "só pesquisa"
       que abre o "Adicionar venda" (sem cliente escolhido) e o
       seletor dentro do formulário (botão "Trocar"). O botão
       "+ Cadastrar cliente" mora DENTRO do .cpick-wrap, ANTES da
       lista de resultados — a lista é absoluta (top 100%+8px do
       wrap, z-index 35) e, com o botão depois do wrap, ela caía por
       cima dele assim que a busca tinha resultado (0.87). Dentro do
       wrap, a lista abre ABAIXO do botão: ele fica sempre visível e
       clicável. */
    var SEARCH_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>';
    function pickMeta(c){
      var m = [];
      if(c.cpf) m.push("CPF "+formatCPF(c.cpf));
      if(c.phone) m.push(formatPhoneBR(c.phone));
      return m.join(" · ");
    }
    function clientSearchPanelHTML(){
      return '<div class="cpick-wrap"><div class="client-search cpick-search">'+SEARCH_SVG
        + '<input id="lClientSearch" type="search" autocomplete="off" placeholder="Buscar por nome ou CPF" aria-label="Buscar cliente por nome ou CPF">'
        + '<button type="button" class="cpick-cancel" id="lClientCancel" aria-label="Fechar busca de clientes">✕</button></div>'
        + '<button type="button" class="btn ghost block" id="lClientAdd" style="margin-top:10px">+ Cadastrar cliente</button>'
        + '<div class="cpick-list" id="lClientResults"></div></div>';
    }
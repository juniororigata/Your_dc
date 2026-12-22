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
       Ativos e soma no total DO GRUPO, igual às dívidas abertas
       dos clientes — mas NÃO entra no Total em ativos (0.90):
       dinheiro a receber não está na mão. É o mesmo dinheiro a
       receber que a Projeção mostra. Lançamento ligado a uma dívida
       (loanId) fica fora daqui: ele já conta pela própria dívida,
       senão contaria duas vezes. É só leitura dos mesmos dados de
       sempre: nada é criado, alterado ou recalculado. */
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
      if(catId==="conta") return Math.round(balances().conta*100)/100;
      if(catId==="dinheiro") return Math.round(balances().dinheiro*100)/100;
      var t=0; assetsByCategory(catId).forEach(function(a){ t+=assetValue(a); });
      return Math.round(t*100)/100;
    }
    /* Total em ativos (0.90): SÓ o que está na mão — saldo (Conta
       Corrente + Dinheiro), caixinha, investido e bens. Dinheiro a
       receber NÃO entra: nem recebível de venda, nem empréstimo
       concedido — os dois ficam só no grupo A receber, por pessoa. */
    function totalAssets(){
      var v=0; ASSET_CATS.forEach(function(c){ if(c.id==="clientes") return; v+=categoryTotal(c.id); });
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
      {id:"graficos", label:"Gráficos", icon:"📊"},
      {id:"cartoes", label:"Cartões", icon:"💳"}
    ];
    var assetsOpen = {};
    var cardOpen = {}; /* Cartões: qual cartão está aberto na lista "Meus cartões" */
    var assetsGroupOpen = {};   // grupos da aba Ativos abertos; começa tudo recolhido, é só exibição
    var curTab = "inicio";
    var lastRenderedTab = null;   // última aba desenhada: se mudou, a troca de aba volta a rolagem ao topo
    var donutMode = "despesas";      // despesas | entradas
    var donutScope = "realizado";    // realizado | previsto
    var donutExpanded = null;        // categoria expandida
    var extratoFilter = {type:"all", status:"all", account:"all", period:"mes"};
    var extratoCal = null;   // filtro de calendário do extrato: {mode:"mes"|"intervalo"|"avulsos", ...}
    var clientSearch = "";   // busca da aba Clientes (nome ou CPF); só filtra a exibição, não toca em dados
    var calTemp = null;      // seleção temporária dentro da folha do calendário
    var projPeriod = 6;      // prazo da Projeção em meses: 1, 6, 9 ou 12; só exibição, não toca em dados

    function renderTabs(){
      /* 1.3.11: o selo da aba Clientes mostra só quantos CLIENTES
         estão atrasados (dívida aberta vencida). Sem atrasado, sem selo. */
      var pending = S.clients.filter(function(c){
        return S.loans.some(function(l){ return l.clientId===c.id && l.status==="aberto" && l.dueDate<todayStr(); });
      }).length;
      var html = "";
      TABS.forEach(function(t){
        var bdg = "";
        if(t.id==="clientes" && pending>0) bdg = '<span class="bdg">'+pending+'</span>';
        html += '<button class="tab'+(curTab===t.id?" on":"")+'" data-tab="'+t.id+'"><span class="tab-ic">'+thIcon("tabs", t.id, t.icon)+'</span><span class="tab-lb">'+t.label+"</span>"+bdg+"</button>";
      });
      document.getElementById("tabs").innerHTML = html;
      Array.prototype.forEach.call(document.querySelectorAll("[data-tab]"), function(el){
        el.addEventListener("click", function(){ curTab = el.getAttribute("data-tab"); render(); });
      });
    }

    function themeDecoHTML(tid){
      if(tid==="moderno") return '<div class="deco-moderno"></div>';
      return "";
    }
    function render(){
      /* Migração única da 0.79: o salário antigo das Configurações
         vira lançamento recorrente (ver migrateSalaryToRecurring).
         Roda a cada render até gravar a marca; depois não faz nada. */
      migrateSalaryToRecurring();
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
      else if(curTab==="cartoes") m.innerHTML = viewCartoes();
      /* Troca de aba sempre abre no topo: sem isto, a nova aba herdava a
         rolagem da anterior e abria no meio da página. Re-render da mesma
         aba (editar, confirmar etc.) não mexe na rolagem. */
      if(lastRenderedTab !== curTab){ lastRenderedTab = curTab; window.scrollTo(0, 0); }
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
      /* "+" flutuante some enquanto qualquer folha estiver aberta —
         ele ficava por cima dos botões da folha (ex.: "Criar PIN"). */
      var fabNow = document.getElementById("fab");
      if(fabNow) fabNow.classList.add("fab-hidden");
      bindMoneyMasks();
    }
    function closeSheet(){
      /* 0.94: fechar a folha por QUALQUER caminho (X, Voltar, tocar
         fora, "Agora não" ou salvar) libera a página de criar senha
         do backup. Sem isso, fechar pelo X/Voltar deixava a trava
         createBackupPwOpen ligada e a página não abria mais nesta
         abertura — o usuário ficava sem conseguir criar a senha. */
      createBackupPwOpen = false;
      /* Dispensar a tela de entrada (pelo X, tocando fora da folha ou em
         "Continuar sem login") vale só para ESTA abertura: marca
         entryDismissed para o portão não reabrir sozinho quando a sessão
         da nuvem terminar de carregar — mas NÃO registra conta, então o
         convite volta na próxima abertura enquanto não houver conta.
         Nas demais folhas (entrySheetOpen falso) o fechar continua como
         sempre. */
      if(entrySheetOpen) entryDismissed = true;
      entrySheetOpen = false; overlay.classList.remove("open"); sheetEl.innerHTML="";
      overlay.classList.remove("overlay-solid");
      /* Entrada resolvida nesta abertura (conta, Google ou "continuar
         sem login"): é a hora de oferecer o cadastro do PIN, se ele
         ainda não existir. Nas demais folhas a oferta não dispara de
         novo: ela aparece uma vez por abertura, enquanto o PIN não for
         criado. */
      maybeOfferPinSetup();
      /* Folha fechada: o "+" volta (se nada estiver por cima dele). */
      maybeShowFab();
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
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px">'
        + '<button type="button" class="set-back" style="flex:0 0 auto" onclick="closeSheet()" aria-label="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Voltar</button>'
        + '<h3 style="flex:1;min-width:0;margin:0">'+esc(title)+'</h3>'
        + '<button class="gear" style="width:40px;height:40px;flex:0 0 auto" onclick="closeSheet()" aria-label="Fechar">✕</button></div>';
    }

    /* ================= Bloqueio por PIN =================
       PIN de 4 dígitos numéricos, separado do login: o login é para o
       backup em nuvem; o PIN é o cadeado DESTE aparelho. Com ele
       ativado, o app abre numa tela de bloqueio em tela cheia e só
       libera com o PIN — ninguém vê nem mexe em nada. Guarda-se só o
       hash do PIN nas configurações, nunca o PIN em texto puro.
       Cadastro: oferecido logo após a primeira entrada no app (uma vez
       só) e a qualquer hora nas Configurações. Alterar e desativar
       exigem digitar o PIN atual antes. O botão de bloquear (menu do +
       e Configurações) sempre pede confirmação antes de bloquear. */
    var pinLockActive = false;
    /* Hash antigo do PIN (0.95 e antes): cyrb53 de 64 bits, sem salt e
       sem iterações — fraco e reversível por força bruta em 10 mil
       tentativas (V3). NÃO é mais usado para guardar nem conferir o
       PIN: só existe para verificar UMA vez o PIN antigo, na migração
       para o formato cifrado da 0.96 (migrateLegacyPin). Depois da
       migração, o hash antigo some junto com o texto claro. */
    function legacyHashPin(pin){
      var str = "yourdc-pin-v1:" + String(pin);
      var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
      for(var i=0;i<str.length;i++){
        var ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
      h1 = Math.imul(h1 ^ (h1>>>16), 2246822507) ^ Math.imul(h2 ^ (h2>>>13), 3266489909);
      h2 = Math.imul(h2 ^ (h2>>>16), 2246822507) ^ Math.imul(h1 ^ (h1>>>13), 3266489909);
      return "h" + (h2>>>0).toString(16) + (h1>>>0).toString(16);
    }
    /* O PIN confere? Com o PIN novo, a prova é tentar abrir o envelope
       com a chave derivada do PIN (PBKDF2 120.000 + salt): só o PIN
       certo abre. Com o PIN antigo (migração), confere com o hash
       antigo — uma única vez. */
    function verifyPin(pin){
      if(pinState === "legacy"){
        var raw = null;
        try{ raw = localStorage.getItem(LS_KEY); }catch(e){}
        var h = "";
        try{ h = raw ? (JSON.parse(raw).settings || {}).pinHash || "" : ""; }catch(e){}
        return Promise.resolve(!!h && legacyHashPin(pin) === h);
      }
      if(pinState !== "on") return Promise.resolve(false);
      var meta = loadPinMeta();
      var envRaw = null;
      try{ envRaw = localStorage.getItem(LS_ENC_KEY); }catch(e){}
      if(!meta || !meta.salt || !envRaw) return Promise.resolve(false);
      var env = null;
      try{ env = JSON.parse(envRaw); }catch(e){ return Promise.resolve(false); }
      return deriveWrapKey(pin, b64ToBuf(meta.salt)).then(function(k){
        if(!k) return false;
        return decryptLocalState(env, k).then(function(st){ return !!st; });
      }).catch(function(){ return false; });
    }
    /* Desbloqueio: deriva a chave do PIN e abre o envelope. Com PIN
       antigo, migra (cifra o estado em texto claro e apaga o claro). */
    function unlockWithPin(pin){
      if(pinState === "legacy") return migrateLegacyPin(pin);
      var meta = loadPinMeta();
      var envRaw = null;
      try{ envRaw = localStorage.getItem(LS_ENC_KEY); }catch(e){}
      if(!meta || !meta.salt || !envRaw) return Promise.resolve(false);
      var env = null;
      try{ env = JSON.parse(envRaw); }catch(e){ return Promise.resolve(false); }
      return deriveWrapKey(pin, b64ToBuf(meta.salt)).then(function(k){
        if(!k) return false;
        return decryptLocalState(env, k).then(function(st){
          if(!st) return false;
          localKey = k;
          S = normalizeState(st);
          pinGuardSuccess();
          unlockDone();
          return true;
        });
      }).catch(function(){ return false; });
    }
    /* Migração 0.96 (sem perda de dados): o PIN antigo conferiu com o
       hash antigo — cifra o estado em texto claro com a chave nova
       (salt novo), grava o envelope + a meta e SÓ ENTÃO apaga o texto
       claro. Se qualquer passo falhar, o texto claro fica e a migração
       tenta de novo no próximo desbloqueio. */
    function migrateLegacyPin(pin){
      if(!subtleOk()) return Promise.resolve(false);
      var raw = null;
      try{ raw = localStorage.getItem(LS_KEY); }catch(e){}
      if(!raw) return Promise.resolve(false);
      var st = null;
      try{ st = JSON.parse(raw); }catch(e){ return Promise.resolve(false); }
      if(!st || !st.settings || legacyHashPin(pin) !== (st.settings.pinHash || "")) return Promise.resolve(false);
      if(st.settings) delete st.settings.pinHash;
      var salt = window.crypto.getRandomValues(new Uint8Array(16));
      var saltB64 = bufToB64(salt.buffer);
      return deriveWrapKey(pin, salt.buffer).then(function(k){
        if(!k) return false;
        return encryptLocalState(st, k, saltB64).then(function(env){
          if(!env) return false;
          try{
            localStorage.setItem(LS_ENC_KEY, JSON.stringify(env));
            savePinMeta({v: 1, salt: saltB64});
            localStorage.removeItem(LS_KEY);
          }catch(e){ return false; }
          localKey = k;
          pinState = "on";
          S = normalizeState(st);
          pinGuardSuccess();
          unlockDone();
          return true;
        });
      }).catch(function(){ return false; });
    }
    /* Cria ou troca o PIN: cifra o estado atual (em memória) com a
       chave nova (salt novo) e apaga o texto claro, se houver. */
    function setPin(pin){
      if(!subtleOk()) return Promise.resolve(false);
      var salt = window.crypto.getRandomValues(new Uint8Array(16));
      var saltB64 = bufToB64(salt.buffer);
      return deriveWrapKey(pin, salt.buffer).then(function(k){
        if(!k) return false;
        if(S.settings) delete S.settings.pinHash;
        return encryptLocalState(S, k, saltB64).then(function(env){
          if(!env) return false;
          try{
            localStorage.setItem(LS_ENC_KEY, JSON.stringify(env));
            savePinMeta({v: 1, salt: saltB64});
            localStorage.removeItem(LS_KEY);
          }catch(e){ return false; }
          localKey = k;
          pinState = "on";
          return true;
        });
      }).catch(function(){ return false; });
    }
    /* Desliga o PIN: o estado volta a ficar em texto claro neste
       aparelho (como era sem PIN) e o envelope some. */
    function clearPin(){
      localKey = null;
      pinState = "off";
      clearPinMeta();
      try{ localStorage.removeItem(LS_ENC_KEY); }catch(e){}
      if(S.settings) delete S.settings.pinHash;
      return persistLocal();
    }
    /* Recuperação sem o PIN: os dados cifrados não podem ser abertos
       sem ele — apagam-se envelope, meta e texto claro. O backup da
       nuvem restaura os dados depois (se houver). */
    function wipeLocalPinAndData(){
      localKey = null;
      pinState = "off";
      try{ localStorage.removeItem(LS_ENC_KEY); }catch(e){}
      try{ localStorage.removeItem(LS_PIN_META_KEY); }catch(e){}
      try{ localStorage.removeItem(LS_KEY); }catch(e){}
      S = blankState();
    }
    /* ===== Guarda do PIN: 3 tentativas, depois bloqueia por tempo =====
       Vale para ENTRAR no app e para confirmar o PIN atual ao alterar
       ou desativar. A contagem fica guardada neste aparelho (chave
       própria, fora dos dados do app): fechar e reabrir o app NÃO
       zera a contagem nem encurta o bloqueio. Acertou o PIN, a
       contagem zera. Divergência ao CONFIRMAR um PIN novo (digitar
       duas vezes diferente) não é tentativa de acesso e não conta.
       Escada de bloqueio (silenciosa — a tela NÃO avisa dela e
       continua dizendo só que bloqueia por 1 minuto): 3 erros
       bloqueiam por 1 minuto; se bloquear de novo dentro de 1 hora
       depois que o bloqueio anterior acabou, são 5 minutos;
       bloqueando de novo dentro dessa mesma janela, 30 minutos — e
       fica em 30 minutos nos bloqueios seguintes. Só o acerto do PIN
       (ou a recuperação pelo dono) zera a escada; passado 1 hora sem
       novo bloqueio, ela volta sozinha ao 1 minuto.
       0.96 (V4): a escada é só um freio na tela — o cadeado de verdade
       é a cifra: cada tentativa deriva a chave (PBKDF2 120.000) e tenta
       abrir o envelope. Apagar a chave da guarda zera a contagem, mas
       NÃO abre os dados sem o PIN. */
    var PIN_MAX_TRIES = 3;
    var PIN_LOCK_STEPS_MS = [60 * 1000, 5 * 60 * 1000, 30 * 60 * 1000];
    var PIN_ESCALATE_WINDOW_MS = 60 * 60 * 1000;
    var LS_PIN_GUARD_KEY = "yourdc-pin-guard-v1";
    var pinGuard = {fails: 0, until: 0, level: 0, lastLockEnd: 0};
    try{
      var pgRaw = JSON.parse(localStorage.getItem(LS_PIN_GUARD_KEY) || "null");
      if(pgRaw && typeof pgRaw === "object"){
        pinGuard.fails = Math.max(0, parseInt(pgRaw.fails, 10) || 0);
        pinGuard.until = Math.max(0, parseInt(pgRaw.until, 10) || 0);
        pinGuard.level = Math.max(0, parseInt(pgRaw.level, 10) || 0);
        pinGuard.lastLockEnd = Math.max(0, parseInt(pgRaw.lastLockEnd, 10) || 0);
      }
    }catch(e){}
    function pinGuardSave(){
      try{ localStorage.setItem(LS_PIN_GUARD_KEY, JSON.stringify(pinGuard)); }catch(e){}
    }
    function pinGuardRemainingMs(){
      var r = (pinGuard.until || 0) - Date.now();
      if(r <= 0){
        /* Ao perceber o fim de um bloqueio, anota QUANDO ele acabou:
           é dessa hora que se mede a janela da escada (1h) para o
           próximo bloqueio subir de 1 para 5 e de 5 para 30 minutos. */
        if(pinGuard.until){ pinGuard.lastLockEnd = pinGuard.until; pinGuard.until = 0; pinGuard.fails = 0; pinGuardSave(); }
        return 0;
      }
      return r;
    }
    function pinGuardTriesLeft(){
      return Math.max(0, PIN_MAX_TRIES - (pinGuard.fails || 0));
    }
    /* Registra um erro de PIN atual/de entrada. Devolve {locked, left}. */
    function pinGuardFail(){
      if(pinGuardRemainingMs() > 0) return {locked: true, left: 0};
      pinGuard.fails = (pinGuard.fails || 0) + 1;
      if(pinGuard.fails >= PIN_MAX_TRIES){
        var now = Date.now();
        var lvl = pinGuard.level || 0;
        /* Fora da janela (1h desde o fim do bloqueio anterior), a
           escada recomeça do primeiro degrau: 1 minuto. */
        if(pinGuard.lastLockEnd && (now - pinGuard.lastLockEnd) > PIN_ESCALATE_WINDOW_MS) lvl = 0;
        if(lvl >= PIN_LOCK_STEPS_MS.length) lvl = PIN_LOCK_STEPS_MS.length - 1;
        if(lvl < 0) lvl = 0;
        pinGuard.until = now + PIN_LOCK_STEPS_MS[lvl];
        pinGuard.level = Math.min(lvl + 1, PIN_LOCK_STEPS_MS.length - 1);
        pinGuard.fails = 0;
        pinGuardSave();
        return {locked: true, left: 0};
      }
      pinGuardSave();
      return {locked: false, left: pinGuardTriesLeft()};
    }
    function pinGuardSuccess(){
      pinGuard.fails = 0; pinGuard.until = 0; pinGuard.level = 0; pinGuard.lastLockEnd = 0; pinGuardSave();
    }
    function pinGuardClearAll(){
      pinGuard.fails = 0; pinGuard.until = 0; pinGuard.level = 0; pinGuard.lastLockEnd = 0; pinGuardSave();
    }
    /* ===== Guarda de tentativas de senha da conta (0.97, V12) =====
       Mesma escada do PIN (3 erros → 1, 5 ou 30 minutos), numa chave
       própria, para as telas que conferem senha no servidor: Abrir
       backup e a recuperação do PIN. Sem ela, um aparelho em mãos de
       terceiros permitia tentativas ilimitadas de senha de login na
       tela (cada uma custa PBKDF2 120.000, mas sem freio). A escada é
       freio de tela, como a do PIN — a proteção de verdade continua
       sendo a cifra. */
    var AUTH_MAX_TRIES = 3;
    var AUTH_LOCK_STEPS_MS = [60 * 1000, 5 * 60 * 1000, 30 * 60 * 1000];
    var AUTH_ESCALATE_WINDOW_MS = 60 * 60 * 1000;
    var LS_AUTH_GUARD_KEY = "yourdc-auth-guard-v1";
    var authGuard = {fails: 0, until: 0, level: 0, lastLockEnd: 0};
    try{
      var agRaw = JSON.parse(localStorage.getItem(LS_AUTH_GUARD_KEY) || "null");
      if(agRaw && typeof agRaw === "object"){
        authGuard.fails = Math.max(0, parseInt(agRaw.fails, 10) || 0);
        authGuard.until = Math.max(0, parseInt(agRaw.until, 10) || 0);
        authGuard.level = Math.max(0, parseInt(agRaw.level, 10) || 0);
        authGuard.lastLockEnd = Math.max(0, parseInt(agRaw.lastLockEnd, 10) || 0);
      }
    }catch(e){}
    function authGuardSave(){
      try{ localStorage.setItem(LS_AUTH_GUARD_KEY, JSON.stringify(authGuard)); }catch(e){}
    }
    function authGuardRemainingMs(){
      var r = (authGuard.until || 0) - Date.now();
      if(r <= 0){
        if(authGuard.until){ authGuard.lastLockEnd = authGuard.until; authGuard.until = 0; authGuard.fails = 0; authGuardSave(); }
        return 0;
      }
      return r;
    }
    function authGuardTriesLeft(){
      return Math.max(0, AUTH_MAX_TRIES - (authGuard.fails || 0));
    }
    function authGuardFail(){
      if(authGuardRemainingMs() > 0) return {locked: true, left: 0};
      authGuard.fails = (authGuard.fails || 0) + 1;
      if(authGuard.fails >= AUTH_MAX_TRIES){
        var now = Date.now();
        var lvl = authGuard.level || 0;
        if(authGuard.lastLockEnd && (now - authGuard.lastLockEnd) > AUTH_ESCALATE_WINDOW_MS) lvl = 0;
        if(lvl >= AUTH_LOCK_STEPS_MS.length) lvl = AUTH_LOCK_STEPS_MS.length - 1;
        if(lvl < 0) lvl = 0;
        authGuard.until = now + AUTH_LOCK_STEPS_MS[lvl];
        authGuard.level = Math.min(lvl + 1, AUTH_LOCK_STEPS_MS.length - 1);
        authGuard.fails = 0;
        authGuardSave();
        return {locked: true, left: 0};
      }
      authGuardSave();
      return {locked: false, left: authGuardTriesLeft()};
    }
    function authGuardSuccess(){
      authGuard.fails = 0; authGuard.until = 0; authGuard.level = 0; authGuard.lastLockEnd = 0; authGuardSave();
    }
    function fmtLockClock(ms){
      var s = Math.ceil(ms / 1000);
      return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
    }
    function pinPadHTML(){
      var keys = ["1","2","3","4","5","6","7","8","9","","0","back"];
      return '<div class="pin-dots" aria-hidden="true"></div><div class="pin-err" aria-live="polite"></div><div class="pin-guard" aria-live="polite"></div><div class="pin-attempts" aria-live="polite"></div>'
        + '<div class="pin-pad">'
        + keys.map(function(k){
            if(k==="") return "<span></span>";
            if(k==="back") return '<button type="button" class="pin-key util" data-pk="back" aria-label="Apagar dígito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5H9L2 12l7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Z"/><line x1="18" x2="12" y1="9" y2="15"/><line x1="12" x2="18" y1="9" y2="15"/></svg></button>';
            return '<button type="button" class="pin-key" data-pk="'+k+'" aria-label="Dígito '+k+'">'+k+"</button>";
          }).join("")
        + "</div>";
    }
    function mountPinPad(root, onComplete){
      var val = "";
      var disabled = false;
      var errHoldUntil = 0; // a mensagem de erro fica legível por pelo menos 4,5s
      var dotsEl = root.querySelector(".pin-dots");
      var errEl = root.querySelector(".pin-err");
      var guardEl = root.querySelector(".pin-guard");
      var triesEl = root.querySelector(".pin-attempts");
      var keys = Array.prototype.slice.call(root.querySelectorAll("[data-pk]"));
      function draw(){
        if(!dotsEl) return;
        var h = "";
        for(var i=0;i<4;i++) h += '<span class="pin-dot'+(i<val.length? " on":"")+'"></span>';
        dotsEl.innerHTML = h;
      }
      function setDisabled(v){
        disabled = !!v;
        keys.forEach(function(b){ b.disabled = disabled; });
      }
      function lockFor(ms){
        setDisabled(true);
        setTimeout(function(){ setDisabled(false); }, ms);
      }
      function reset(msg){
        val = ""; draw();
        if(errEl){
          errEl.textContent = msg || "";
          errHoldUntil = msg ? Date.now() + 4500 : 0;
        }
        if(msg && dotsEl){
          dotsEl.classList.remove("pin-shake");
          void dotsEl.offsetWidth;
          dotsEl.classList.add("pin-shake");
        }
      }
      function setGuard(html){
        if(guardEl) guardEl.innerHTML = html || "";
      }
      function setTries(txt){
        if(triesEl) triesEl.textContent = txt || "";
      }
      var ctl = {reset: reset, setDisabled: setDisabled, lockFor: lockFor, setGuard: setGuard, setTries: setTries,
                 isDisabled: function(){ return disabled; }};
      draw();
      keys.forEach(function(b){
        b.addEventListener("click", function(){
          if(disabled) return;
          var k = b.getAttribute("data-pk");
          if(k==="back"){ val = val.slice(0,-1); draw(); return; }
          if(val.length>=4) return;
          val += k; draw();
          /* Só limpa o erro depois do tempo mínimo de leitura — antes
             disso, digitar de novo não apaga a mensagem na tela. */
          if(errEl && errEl.textContent && Date.now() >= errHoldUntil) errEl.textContent = "";
          if(val.length===4){
            var pin = val;
            setTimeout(function(){ onComplete(pin, ctl); }, 150);
          }
        });
      });
      return ctl;
    }
    /* Liga a guarda (3 tentativas → bloqueio da escada: 1, 5 ou 30
       minutos, sem avisar da escada na tela) a um teclado já montado:
       se estiver bloqueado, desativa as teclas e mostra a contagem
       regressiva segundo a segundo; ao liberar, reativa e limpa. */
    function attachPinGuard(root, ctl){
      var timer = null;
      function fmtClock(ms){
        var s = Math.ceil(ms / 1000);
        return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
      }
      function refresh(){
        var rem = pinGuardRemainingMs();
        if(rem > 0){
          ctl.setDisabled(true);
          ctl.setGuard("Muitas tentativas erradas. Tente de novo em <b>" + fmtClock(rem) + "</b>.");
          ctl.setTries("");
          return true;
        }
        ctl.setGuard("");
        ctl.setDisabled(false);
        if(timer){ clearInterval(timer); timer = null; }
        return false;
      }
      if(refresh()){
        timer = setInterval(refresh, 500);
      }
      return {
        refresh: refresh,
        /* Chamado a cada erro: atualiza tentativas restantes ou, na
           3ª, entra no bloqueio do degrau atual com contagem na tela. */
        failed: function(baseMsg){
          var r = pinGuardFail();
          if(r.locked){
            ctl.reset(baseMsg + " Foi a 3ª tentativa errada.");
            if(!timer) timer = setInterval(refresh, 500);
            refresh();
          } else {
            ctl.reset(baseMsg);
            ctl.setTries("Tentativas restantes: " + r.left + " de " + PIN_MAX_TRIES + ". Na 3ª errada, bloqueia por 1 minuto.");
          }
          return r;
        },
        stop: function(){ if(timer){ clearInterval(timer); timer = null; } }
      };
    }
    function openPinSheet(title, hint, onComplete, onCancel){
      openSheet(sheetHead(title)
        + '<div class="pin-sheet"><div class="pinlock-sub">'+esc(hint)+"</div>"
        + pinPadHTML()
        + '<div class="btnrow"><button class="btn ghost block" id="pinCancel">Cancelar</button></div></div>');
      var root = sheetEl.querySelector(".pin-sheet");
      var ctl = mountPinPad(root, onComplete);
      document.getElementById("pinCancel").addEventListener("click", function(){
        if(onCancel) onCancel(); else closeSheet();
      });
      return ctl;
    }
    /* Folha de verificação do PIN atual (alterar/desativar): já nasce
       com a guarda ligada — bloqueado, nem digitar dá; erro conta
       tentativa; acerto zera a contagem e chama onOk. Sem o PIN atual
       CORRETO, nada muda: não há outro caminho nesta folha. */
    function openVerifyCurrentPinSheet(title, hint, fromSettings, onOk){
      var back = pinBackTo(fromSettings);
      var guardRef = {g: null};
      var ctl = openPinSheet(title, hint, function(pin, c){
        /* O teclado trava enquanto confere: cada tentativa deriva a
           chave e tenta abrir o envelope (lento de propósito). */
        c.setDisabled(true);
        verifyPin(pin).then(function(ok){
          if(!ok){
            c.setDisabled(false);
            guardRef.g.failed("PIN atual incorreto.");
            return;
          }
          pinGuardSuccess();
          if(guardRef.g) guardRef.g.stop();
          onOk();
        });
      }, back);
      guardRef.g = attachPinGuard(sheetEl.querySelector(".pin-sheet"), ctl);
      if(pinGuardRemainingMs() <= 0 && pinGuardTriesLeft() < PIN_MAX_TRIES){
        ctl.setTries("Tentativas restantes: " + pinGuardTriesLeft() + " de " + PIN_MAX_TRIES + ". Na 3ª errada, bloqueia por 1 minuto.");
      }
      return ctl;
    }
    function pinBackTo(fromSettings){
      return function(){ if(fromSettings) openSettings("pin"); else closeSheet(); };
    }
    function createPinFlow(fromSettings){
      var back = pinBackTo(fromSettings);
      openPinSheet("Criar PIN", "Digite um PIN de 4 números para bloquear o app. Com o PIN, os dados deste aparelho ficam cifrados e só abrem com ele. Guarde bem: para recuperar o acesso sem o PIN, só com a senha da sua conta — e os dados deste aparelho são apagados (voltam do backup da nuvem, se houver).", function(pin){
        openPinSheet("Confirmar o PIN", "Digite o mesmo PIN de novo para confirmar.", function(pin2, ctl2){
          if(pin2 !== pin){
            /* Mensagem legível: o teclado trava e o fluxo só recomeça
               depois de 4,5 segundos — tempo de ler com calma. */
            ctl2.reset("Os PINs não são iguais. Digite o PIN desde o começo, com calma.");
            ctl2.lockFor(4500);
            setTimeout(function(){ createPinFlow(fromSettings); }, 4500);
            return;
          }
          setPin(pin).then(function(ok){
            if(!ok){
              ctl2.reset("Não foi possível criar o PIN agora. Tente de novo.");
              ctl2.lockFor(4500);
              return;
            }
            pinGuardClearAll();
            if(fromSettings) openSettings("pin"); else closeSheet();
            toast("PIN criado. O app vai pedir o PIN ao abrir.");
          });
        }, back);
      }, back);
    }
    function changePinFlow(fromSettings){
      var back = pinBackTo(fromSettings);
      /* Sem o PIN atual CORRETO, não há autorização para mudar:
         esta primeira folha só verifica — acertou, aí sim abre o
         PIN novo; errou, conta tentativa (3 erros = 1 minuto). */
      openVerifyCurrentPinSheet("Alterar PIN", "Para mudar o PIN, primeiro digite seu PIN atual. Sem o PIN atual correto, o PIN não pode ser alterado.", fromSettings, function(){
        openPinSheet("Novo PIN", "Agora digite o novo PIN de 4 números.", function(np){
          openPinSheet("Confirmar novo PIN", "Digite o novo PIN de novo para confirmar.", function(np2, ctl3){
            if(np2 !== np){
              ctl3.reset("Os PINs não são iguais. Para tentar de novo, confirme primeiro o seu PIN atual.");
              ctl3.lockFor(4500);
              setTimeout(function(){ changePinFlow(fromSettings); }, 4500);
              return;
            }
            setPin(np).then(function(ok){
              if(!ok){
                ctl3.reset("Não foi possível alterar o PIN agora. Tente de novo.");
                ctl3.lockFor(4500);
                return;
              }
              pinGuardClearAll();
              if(fromSettings) openSettings("pin"); else closeSheet();
              toast("PIN alterado. O acesso e a recuperação continuam protegidos pela sua conta.");
            });
          }, back);
        }, back);
      });
    }
    function disablePinFlow(fromSettings){
      /* Desativar também exige o PIN atual correto — mesma guarda. */
      openVerifyCurrentPinSheet("Desativar PIN", "Digite seu PIN atual para confirmar que é você. Sem o PIN atual correto, o bloqueio não pode ser desativado.", fromSettings, function(){
        clearPin().then(function(){
          pinGuardClearAll();
          if(fromSettings) openSettings("pin"); else closeSheet();
          toast("Bloqueio por PIN desativado.");
        });
      });
    }
    /* Bloquear pede confirmação antes: tocar no botão de bloqueio (no
       menu do + ou nas Configurações) abre esta folha; só o "Bloquear"
       dela é que bloqueia de verdade. */
    function confirmLock(){
      if(!pinEnabled()){ toast("Crie um PIN em Configurações → Segurança para poder bloquear o app."); return; }
      openSheet(sheetHead("Bloquear o app?")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Ao bloquear, o app fecha na hora e só abre de novo com o seu <b>PIN de 4 dígitos</b>.</p>'
        + '<div class="foot"><button class="btn ghost" id="cfLockCancel">Cancelar</button><button class="btn org" id="cfLockGo">Bloquear</button></div>');
      document.getElementById("cfLockCancel").addEventListener("click", closeSheet);
      document.getElementById("cfLockGo").addEventListener("click", function(){ closeSheet(); lockNow(); });
    }
    function lockNow(){
      if(!pinEnabled()) return;
      /* Trava de verdade (0.96, V1): espera a última gravação terminar,
         tira S da memória e limpa a tela — sob o bloqueio não fica dado
         nenhum, nem na tela nem na memória. */
      persistLocal().then(function(){
        S = blankState();
        localKey = null;
        var main = document.getElementById("main");
        if(main) main.innerHTML = "";
        showPinLock();
      });
    }
    function unlockDone(){
      pinLockActive = false;
      var el = document.getElementById("pinLock");
      el.hidden = true; el.innerHTML = "";
      /* 0.96: o primeiro render só acontece aqui, depois do desbloqueio
         — bloqueado, nada é renderizado. */
      render();
      if(!hasAccountNow() && !entrySheetOpen && !entryDismissed && !welcomeOpen) showWelcome();
      if(cloudUser) maybeShowGoogleWelcome(cloudUser);
      if(cloudSyncDeferred){ cloudSyncDeferred = false; readCloudBackup(); }
    }
    function showPinLock(){
      pinLockActive = true;
      var el = document.getElementById("pinLock");
      el.innerHTML = '<div class="pinlock-inner">'
        + '<span class="brand-mark" aria-hidden="true"><img src="data:image/png;base64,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" alt="Your DC"></span>'
        + '<div class="pinlock-title">App bloqueado</div>'
        + '<div class="pinlock-sub">Digite seu PIN de 4 dígitos para entrar.</div>'
        + pinPadHTML()
        + '<button type="button" class="pin-forgot" id="pinForgot">Esqueci meu PIN</button>'
        + "</div>";
      el.hidden = false;
      var guardRef = {g: null};
      var ctl = mountPinPad(el, function(pin, c){
        /* Cada tentativa deriva a chave (PBKDF2 120.000) e tenta abrir o
           envelope: sem o PIN certo, os dados não abrem — a trava de
           tentativas é só um freio extra (V4). O teclado trava enquanto
           confere. */
        c.setDisabled(true);
        unlockWithPin(pin).then(function(ok){
          if(ok){ if(guardRef.g) guardRef.g.stop(); return; }
          c.setDisabled(false);
          guardRef.g.failed("PIN incorreto.");
        });
      });
      guardRef.g = attachPinGuard(el, ctl);
      if(pinGuardRemainingMs() <= 0 && pinGuardTriesLeft() < PIN_MAX_TRIES){
        ctl.setTries("Tentativas restantes: " + pinGuardTriesLeft() + " de " + PIN_MAX_TRIES + ". Na 3ª errada, bloqueia por 1 minuto.");
      }
      document.getElementById("pinForgot").addEventListener("click", showPinRecovery);
    }
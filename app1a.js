
    "use strict";
    /* 1.3.6: captura o prompt nativo de instalação do Chrome para o
       botão "Instalar no Google Chrome" (Configurações > Baixe o app)
       disparar a instalação automática. Sem banner no site. */
    var deferredInstallPrompt = null;
    window.addEventListener("beforeinstallprompt", function(e){
      e.preventDefault();
      deferredInstallPrompt = e;
    });
    window.addEventListener("appinstalled", function(){ deferredInstallPrompt = null; });
    /* 0.97 (V13): fallback do SDK do Supabase. O script do CDN acima
       é síncrono: se ele carregou, window.supabase existe. Se não
       carregou (CDN fora do ar, sem internet na hora, ou o SRI
       barrou o arquivo), carrega a cópia LOCAL (mesma versão fixada
       2.120.0, no mesmo servidor do app) antes de qualquer uso — o
       login e a nuvem voltam sem depender do CDN. A cópia local vai
       COMPACTADA (supabase.min.js.gz, ~57 KB): o deploy não aceita
       argumento maior que ~128 KB e o SDK tem 223 KB. Baixa, tira o
       gzip, confere o SHA-384 (o MESMO hash do SRI do CDN) e injeta
       como script inline (o CSP já permite 'unsafe-inline').
       A inicialização da nuvem (bootCloud, no fim do arquivo)
       espera o fallback carregar antes de restaurar a sessão. */
    var SB_SDK_SHA384_B64 = "WNkkpSDVun++lc5olg6hk3UJoG6WIndnfdfLtjOTYBJYWqroRMUETn46wGgXAmM5";
    var sbFallbackLoading = false;
    var sbFallbackDone = false;
    function sbSdkSha384Ok(code){
      if(!window.crypto || !window.crypto.subtle) return Promise.resolve(false);
      return window.crypto.subtle.digest("SHA-384", new TextEncoder().encode(code)).then(function(buf){
        var bytes = new Uint8Array(buf), b64 = "", CH = 0x8000, i;
        for(i = 0; i < bytes.length; i += CH){
          b64 += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
        }
        return btoa(b64) === SB_SDK_SHA384_B64;
      }).catch(function(){ return false; });
    }
    function loadSbFallback(){
      if(window.supabase || sbFallbackLoading) return;
      sbFallbackLoading = true;
      (function(){
        if(typeof fetch !== "function" || typeof DecompressionStream === "undefined"){ sbFallbackDone = true; return; }
        fetch("supabase.min.js.gz").then(function(r){
          if(!r.ok) throw new Error("gz " + r.status);
          return r.arrayBuffer();
        }).then(function(buf){
          var ds = new DecompressionStream("gzip");
          var reader = ds.readable.getReader();
          var parts = [];
          /* A leitura começa ANTES da escrita: o transformador só
             processa quando há leitura pendente; escrever os 57 KB
             de uma vez sem ninguém lendo trava (backpressure). */
          var pumped = (function pump(){
            return reader.read().then(function(res){
              if(res.done) return parts;
              parts.push(res.value);
              return pump();
            });
          })();
          var writer = ds.writable.getWriter();
          return writer.write(new Uint8Array(buf)).then(function(){ return writer.close(); })
          .then(function(){ return pumped; })
          .then(function(ps){
            var total = 0, i, out, off = 0;
            for(i = 0; i < ps.length; i++) total += ps[i].length;
            out = new Uint8Array(total);
            for(i = 0; i < ps.length; i++){ out.set(ps[i], off); off += ps[i].length; }
            return new TextDecoder().decode(out);
          });
        }).then(function(code){
          return sbSdkSha384Ok(code).then(function(ok){
            if(!ok) throw new Error("sha384");
            var sc = document.createElement("script");
            sc.textContent = code;
            document.head.appendChild(sc);
          });
        }).catch(function(){ /* sem fallback: o app segue local/offline */ })
        .then(function(){ sbFallbackDone = true; });
      })();
    }
    function prefetchSbFallback(){
      /* CDN funcionou: baixa a cópia local em segundo plano para o
         cache do navegador, para o fallback existir na próxima
         abertura sem internet (quando o CDN não responder). */
      try{
        if(typeof fetch !== "function") return;
        fetch("supabase.min.js.gz", {cache: "default"}).catch(function(){});
      }catch(e){}
    }
    if(typeof window !== "undefined" && !window.supabase) loadSbFallback();
    /* =====================================================================
       CONFIGURAÇÃO DA NUVEM (Supabase) — backup com login
       ---------------------------------------------------------------------
       Preencha os dois valores abaixo para ATIVAR o login com backup em
       nuvem. Enquanto estiverem vazios (""), o app funciona exatamente
       como hoje: tudo guardado só neste aparelho, e a tela de login avisa
       que o backup em nuvem está em ativação. Nada quebra sem a config.

       SUPABASE_URL:       endereço do projeto (ex.: https://xxxx.supabase.co)
       SUPABASE_ANON_KEY:  chave pública "anon" do projeto.
       ATENÇÃO: use SOMENTE a chave anon (pública). NUNCA coloque aqui a
       chave service_role — ela é secreta e não pode ir para o app.
       ===================================================================== */
    var SUPABASE_URL = "https://hovnqlejywjhywzeybos.supabase.co";
    var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhvdm5xbGVqeXdqaHl3emV5Ym9zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MzU5NDIsImV4cCI6MjExMjMxMTk0Mn0.XseYSME2zs4eYONVyEjUrJzxJ-W7lLfGUVyH_cAvsu8";
    /* ================= State ================= */
    var LS_KEY = "controle-financas-amigos-v1";
    var CATS_OUT = [
      {name:"Lanches", icon:"🍔", subs:["Lanche","Restaurante","Delivery"]},
      {name:"Mercado", icon:"🛒", subs:["Compras","Hortifrúti","Feira"]},
      {name:"Moradia", icon:"🏠", subs:["Aluguel","Contas da casa","Condomínio"]},
      {name:"Transporte", icon:"🚗", subs:["Combustível","Mototáxi","Ônibus","Aplicativo"]},
      {name:"Saúde", icon:"💊", subs:["Farmácia","Consulta","Exames"]},
      {name:"Lazer", icon:"🎮", subs:["Streaming","Jogos","Passeio","Cigarro","Bebida","Festa","Cinema","Show"]},
      {name:"Educação", icon:"📚", subs:["Curso","Material","Livros"]},
      {name:"Vestuário", icon:"👕", subs:["Roupas","Calçados"]},
      {name:"Empréstimo concedido", icon:"💸", subs:[]},
      {name:"Outros gastos", icon:"📌", subs:[]}
    ];
    /* Categorias de RECEITA do "Lançar saldo" (padrão Nova Receita):
       cada uma tem ícone, cor do círculo e subcategorias próprias.
       Os nomes antigos ("Extra por serviço", "Juros recebidos",
       "Outras entradas") continuam valendo nos lançamentos já
       gravados — nada é renomeado nos dados; o mapa IN_CAT_ALIAS
       só liga o nome antigo ao ícone/cor do novo na exibição. */
    var CATS_IN = [
      {name:"Salário", icon:"💼", color:"#7ed957", subs:["Mensal","Quinzenal","13º salário","Férias","Horas extras","Adicional noturno","PLR / Bônus"]},
      {name:"Serviço extra", icon:"🛠️", color:"#ffb340", subs:["Frete","Manutenção","Diária","Freelance / Bico","Consultoria","Instalação","Reparo","Aula particular"]},
      {name:"Comissão", icon:"%", color:"#c39bff", subs:["Venda","Indicação","Parceria","Afiliado","Meta batida"]},
      {name:"Recebimento de juros", icon:"📈", color:"#7cc7ff", subs:["Empréstimo","Caixinha","Aplicação","Juros de atraso"]},
      {name:"Recebimento de dívida", icon:"🤝", color:"#ffd28a", subs:["Parcela","Quitação","Acordo","Fiado recebido"]},
      {name:"Venda de produto", icon:"🛍️", color:"#f49be1", subs:["À vista","A prazo","Encomenda","Revenda","Loja / Estoque"]},
      {name:"Rendimentos", icon:"📊", color:"#4fe3c1", subs:["Caixinha","CDB / Renda fixa","Fundos","Dividendos","Aluguel recebido","Cripto"]},
      {name:"Depósito", icon:"🏦", color:"#8ab8ff", subs:["Pix","Transferência","Dinheiro","Cheque","Boleto"]},
      {name:"Fixa mensal", icon:"📋", color:"#8ad0ff", subs:["Mesada","Pensão","Aposentadoria","Pró-labore","Aluguel fixo","Assinatura recebida"]},
      {name:"Benefícios", icon:"🎫", color:"#ffe066", subs:["Vale-alimentação","Vale-transporte","Auxílio","Bolsa","Benefício do governo"]},
      {name:"Reembolso", icon:"↩️", color:"#a8e063", subs:["Trabalho","Despesa dividida","Devolução","Troca"]},
      {name:"Outros", icon:"🎁", color:"#c9ced6", subs:["Presente","Ajuda da família","Prêmio","Venda de usado"]}
    ];
    var IN_CAT_ALIAS = {"Extra por serviço":"Serviço extra", "Juros recebidos":"Recebimento de juros", "Outras entradas":"Outros"};
    /* Categorias e subcategorias de receita criadas pela própria
       pessoa no seletor do Lançar saldo (botão +): ficam guardadas
       nas configurações dela e entram na mesma lista das prontas. */
    function customInCats(){
      if(!S.settings) return [];
      if(!Array.isArray(S.settings.customInCats)) S.settings.customInCats = [];
      return S.settings.customInCats;
    }
    function customOutCats(){
      if(!S.settings) return [];
      if(!Array.isArray(S.settings.customOutCats)) S.settings.customOutCats = [];
      return S.settings.customOutCats;
    }
    /* ===== Camada de categorias gerenciáveis (aba Categorias das
       Configurações) =====
       As listas prontas (CATS_IN / CATS_OUT) continuam sendo a base.
       O que a pessoa muda na aba Categorias fica guardado nas
       configurações dela, SEM tocar em nenhum lançamento, dívida ou
       valor já gravado:
       - customInCats / customOutCats: categorias criadas por ela;
       - customInSubs / customOutSubs: subcategorias criadas por ela;
       - catMeta ("tipo:Nome"): ícone e cor escolhidos para a categoria;
       - catRenames ("tipo:NomeAntigo" → nome novo): renomear só muda
         o nome de exibição — os lançamentos guardam o nome antigo e
         ele é traduzido para o novo na hora de mostrar/agrupar;
       - hiddenCats ("tipo:Nome"): categoria excluída some das listas
         e dos seletores; os lançamentos dela continuam existindo.
       O mesmo vale para as subcategorias (subMeta / subRenames /
       hiddenSubs, chave "tipo:Categoria|Subcategoria") e para as
       opções das origens (originRenames / hiddenOrigins). */
    function catKey(type, name){ return type + ":" + name; }
    function subKey(type, cat, sub){ return type + ":" + cat + "|" + sub; }
    function catMetaMap(){ if(!S.settings.catMeta || typeof S.settings.catMeta!=="object") S.settings.catMeta = {}; return S.settings.catMeta; }
    function subMetaMap(){ if(!S.settings.subMeta || typeof S.settings.subMeta!=="object") S.settings.subMeta = {}; return S.settings.subMeta; }
    function catRenamesMap(){ if(!S.settings.catRenames || typeof S.settings.catRenames!=="object") S.settings.catRenames = {}; return S.settings.catRenames; }
    function subRenamesMap(){ if(!S.settings.subRenames || typeof S.settings.subRenames!=="object") S.settings.subRenames = {}; return S.settings.subRenames; }
    function hiddenCatsList(){ if(!Array.isArray(S.settings.hiddenCats)) S.settings.hiddenCats = []; return S.settings.hiddenCats; }
    function hiddenSubsList(){ if(!Array.isArray(S.settings.hiddenSubs)) S.settings.hiddenSubs = []; return S.settings.hiddenSubs; }
    function customSubsMap(type){
      if(type==="in"){ if(!S.settings.customInSubs || typeof S.settings.customInSubs!=="object") S.settings.customInSubs = {}; return S.settings.customInSubs; }
      if(!S.settings.customOutSubs || typeof S.settings.customOutSubs!=="object") S.settings.customOutSubs = {}; return S.settings.customOutSubs;
    }
    /* Nome de exibição atual de uma categoria: traduz o nome gravado
       num lançamento (que pode ser um nome antigo, renomeado depois)
       para o nome que a categoria tem hoje. */
    function resolveCatName(type, raw){
      if(!raw) return raw;
      var n = (type==="in" && IN_CAT_ALIAS[raw])? IN_CAT_ALIAS[raw] : raw;
      var ren = (S.settings && S.settings.catRenames) || {};
      return ren[catKey(type, n)] || n;
    }
    function resolveSubName(type, catDisplay, rawSub){
      if(!rawSub) return rawSub;
      var ren = (S.settings && S.settings.subRenames) || {};
      return ren[subKey(type, catDisplay, rawSub)] || rawSub;
    }
    function subMetaFor(type, cat, sub){
      var m = (S.settings && S.settings.subMeta) || {};
      return m[subKey(type, cat, sub)] || {};
    }
    /* Subcategorias efetivas (só os nomes) de uma categoria: as da
       lista pronta + as criadas pela pessoa, com renomeações
       aplicadas e as excluídas fora. */
    function effectiveSubNames(type, catDisplay, catOrig, baseSubs){
      var hidden = (S.settings && S.settings.hiddenSubs) || [];
      var ren = (S.settings && S.settings.subRenames) || {};
      var out = [];
      function pushSub(s){
        if(!s) return;
        var disp = ren[subKey(type, catDisplay, s)] || s;
        if(hidden.indexOf(subKey(type, catDisplay, disp))>=0) return;
        if(out.indexOf(disp)<0) out.push(disp);
      }
      (baseSubs||[]).forEach(pushSub);
      var cmap = customSubsMap(type);
      [catDisplay, catOrig].forEach(function(k){
        if(k && Array.isArray(cmap[k])) cmap[k].forEach(pushSub);
      });
      return out;
    }
    /* Lista efetiva de categorias de um tipo ("in" = Receitas,
       "out" = Despesas): prontas (menos as excluídas, com nome, ícone
       e cor atuais) + as criadas pela pessoa. Cada item:
       {name (exibição), origName, icon, color, subs[], builtin}. */
    function effectiveCats(type){
      var base = type==="in"? CATS_IN : CATS_OUT;
      var hidden = (S.settings && S.settings.hiddenCats) || [];
      var ren = (S.settings && S.settings.catRenames) || {};
      var meta = (S.settings && S.settings.catMeta) || {};
      var list = [];
      base.forEach(function(c){
        var disp = ren[catKey(type, c.name)] || c.name;
        if(hidden.indexOf(catKey(type, c.name))>=0 || hidden.indexOf(catKey(type, disp))>=0) return;
        var m = meta[catKey(type, disp)] || meta[catKey(type, c.name)] || {};
        list.push({name:disp, origName:c.name, icon:(m.icon || c.icon), color:(m.color || c.color || null),
          subs:effectiveSubNames(type, disp, c.name, c.subs||[]), builtin:true});
      });
      var customs = type==="in"? customInCats() : customOutCats();
      customs.forEach(function(c){
        if(hidden.indexOf(catKey(type, c.name))>=0) return;
        var m2 = meta[catKey(type, c.name)] || {};
        list.push({name:c.name, origName:c.name, icon:(m2.icon || c.icon), color:(m2.color || c.color || null),
          subs:effectiveSubNames(type, c.name, c.name, c.subs||[]), builtin:false});
      });
      return list;
    }
    function allInCats(){ return effectiveCats("in"); }
    function allOutCats(){ return effectiveCats("out"); }
    function catByName(type, name){
      var disp = resolveCatName(type, name);
      var list = effectiveCats(type);
      for(var i=0;i<list.length;i++) if(list[i].name===disp) return list[i];
      return null;
    }
    function inCatByName(name){ return catByName("in", name); }
    function inSubs(cat){
      var disp = resolveCatName("in", cat);
      var c = inCatByName(disp);
      return c? c.subs.slice() : [];
    }
    function outSubs(cat){
      var c = catByName("out", cat);
      return c? c.subs.slice() : [];
    }
    var ACCOUNTS = [
      {id:"conta", name:"Conta Corrente", icon:"🏦"},
      {id:"dinheiro", name:"Dinheiro", icon:"💵"},
      {id:"caixinha", name:"Caixinha", icon:"🐷"}
    ];
    var PALETTE = ["#ff7a00","#2fd574","#3d9bff","#ff5252","#b388ff","#ffd740","#4dd0e1","#ff8a65","#aed581","#f06292","#90a4ae","#7986cb"];

    var ASSET_CATS = [
      {id:"clientes", name:"A receber", icon:"🤝", auto:true},
      {id:"conta", name:"Conta Corrente", icon:"🏦", auto:true},
      {id:"dinheiro", name:"Dinheiro", icon:"💵", auto:true},
      {id:"caixinha", name:"Dinheiro em caixinha", icon:"🐷", auto:true},
      {id:"acoes", name:"Dinheiro em ações", icon:"📈"},
      {id:"fundos", name:"Fundos de investimento", icon:"🧺"},
      {id:"cdb", name:"CDB / Renda fixa", icon:"🏦"},
      {id:"poupanca", name:"Poupança", icon:"💰"},
      {id:"cripto", name:"Criptomoedas", icon:"🪙"},
      {id:"imoveis", name:"Imóveis", icon:"🏠"},
      {id:"veiculos", name:"Veículos", icon:"🚗"},
      {id:"outros", name:"Outros", icon:"📦"}
    ];
    /* Grupos da aba Ativos: só organização visual — nenhuma categoria,
       dado ou valor muda. "A receber" (clientes) é um grupo
       como os outros: mesma linha simples, sem cartão, e ao clicar
       abre e mostra as dívidas, igual a Finanças, Automóveis e
       Imóveis. A categoria continua automática (auto) — não entra no
       formulário de adicionar ativo. */
    var ASSET_GROUPS = [
      {id:"dividas", name:"A receber", icon:"🤝", cats:["clientes"]},
      {id:"financas", name:"Finanças", icon:"💰", cats:["conta","dinheiro","caixinha","acoes","fundos","cdb","poupanca","cripto"]},
      {id:"automoveis", name:"Automóveis", icon:"🚗", cats:["veiculos"]},
      {id:"imoveis", name:"Imóveis", icon:"🏠", cats:["imoveis"]},
      {id:"outros", name:"Outros bens", icon:"📦", cats:["outros"]}
    ];
    /* Tipos dentro de CADA categoria, nos moldes das listas de bens
       dos apps de patrimônio: ao adicionar um ativo, TODA categoria
       de TODOS os grupos tem o campo Tipo com as opções de dentro
       dela — Finanças (Ações, Fundos, CDB/Renda fixa, Poupança,
       Cripto), Automóveis (Carro, Moto, Caminhão...), Imóveis (Casa,
       Casa de praia, Fazenda, Sítio, Chácara, Apartamento...) e
       Outros bens. O tipo é só a classificação do bem: fica salvo
       no ativo e aparece na lista, embaixo do nome. Não muda valor
       nenhum. */
    var ASSET_TYPES = {
      acoes:["Ação de empresa","FII (fundo imobiliário)","ETF","BDR","Stock / ação no exterior","Outro papel"],
      fundos:["Fundo de renda fixa","Fundo multimercado","Fundo de ações","Fundo cambial","Previdência privada","Outro fundo"],
      cdb:["CDB","LCI","LCA","Tesouro Direto","Debênture","Letra de câmbio","Outra renda fixa"],
      poupanca:["Poupança","Conta remunerada","Outra poupança"],
      cripto:["Bitcoin","Ethereum","Stablecoin (dólar)","Altcoin","Outro criptoativo"],
      veiculos:["Carro","Moto","Caminhão","Caminhonete / Picape","Van / Furgão","Ônibus","Trator","Reboque / Carreta","Barco / Lancha","Outro veículo"],
      imoveis:["Casa","Casa de praia","Apartamento","Fazenda","Sítio","Chácara","Terreno","Sala comercial","Galpão","Outro imóvel"],
      outros:["Joias","Relógio","Obra de arte","Coleção","Equipamentos","Máquinas","Instrumentos musicais","Eletrônicos","Outro bem"]
    };
    function assetGroupOf(catId){
      for(var i=0;i<ASSET_GROUPS.length;i++){ if(ASSET_GROUPS[i].cats.indexOf(catId)>=0) return ASSET_GROUPS[i]; }
      return null;
    }
    function assetGroupTotal(group){
      var v=0;
      group.cats.forEach(function(cid){ v+=categoryTotal(cid); });
      return Math.round(v*100)/100;
    }

    /* ================= Temas ================= */
    function svgI(inner){ return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px">'+inner+"</svg>"; }
    var MI = {
      home: svgI('<path d="M4 11l8-7 8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
      receipt: svgI('<path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21z"/><path d="M9 8h6M9 12h6"/>'),
      down: svgI('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7.5 12.5 12 17l4.5-4.5"/>'),
      up: svgI('<circle cx="12" cy="12" r="9"/><path d="M12 17V7M7.5 11.5 12 7l4.5 4.5"/>'),
      brief: svgI('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a3 3 0 0 1 6 0v2M3 13h18"/>'),
      chart: svgI('<path d="M4 20V11M10 20V5M16 20v-6"/><path d="M2.5 20h19"/>'),
      target: svgI('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
      burger: svgI('<path d="M4.5 9.5a7.5 7.5 0 0 1 15 0z"/><path d="M4 13.5h16"/><path d="M5 17.5h14a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17.5z"/>'),
      cart: svgI('<path d="M3 4h2.2l2.3 11h10.3l1.9-7.5H7"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>'),
      car: svgI('<path d="M5 11.5 6.6 7A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.5L19 11.5"/><path d="M4 11.5h16V17h-2"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M9.3 17.5h5.4M3 17.5h2.7"/>'),
      pill: svgI('<rect x="3.2" y="8.8" width="17.6" height="6.4" rx="3.2" transform="rotate(-45 12 12)"/><path d="M8.8 8.8l6.4 6.4"/>'),
      game: svgI('<rect x="2.5" y="8" width="19" height="9.5" rx="4.7"/><path d="M8 11v3.5M6.2 12.8h3.6"/><circle cx="16.2" cy="11.8" r=".5" fill="currentColor"/><circle cx="18.2" cy="14" r=".5" fill="currentColor"/>'),
      book: svgI('<path d="M6 3h13v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6 3z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/>'),
      shirt: svgI('<path d="M8.5 4 3.5 7l2 4 2-1v10h9V10l2 1 2-4-5-3a3.5 3.5 0 0 1-7 0z"/>'),
      note: svgI('<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5h.01M18 14.5h.01"/>'),
      tag: svgI('<path d="M3.5 3.5H12L20.5 12 12 20.5 3.5 12z"/><circle cx="8" cy="8" r="1.5"/>'),
      wrench: svgI('<path d="M14.7 6.3a4.5 4.5 0 0 1 6-4.9L17 5.1l1.3 1.3 3.7-3.7a4.5 4.5 0 0 1-6.2 5.3l-8.2 8.4a2.1 2.1 0 0 1-3-3l8.2-8.4a4.5 4.5 0 0 1 1.9.2z"/>'),
      trend: svgI('<path d="M3 17.5 9 11l4 4 7.5-7.5"/><path d="M14.5 7.5h6v6"/>'),
      bank: svgI('<path d="M3 9.5 12 4l9 5.5"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8"/><path d="M3 20.5h18"/>'),
      piggy: svgI('<circle cx="11.5" cy="13" r="7"/><path d="M5.2 9.8 3.8 6.6l3.4.6"/><circle cx="14.8" cy="11.8" r=".5" fill="currentColor"/><path d="M8.5 19.3 8 21.5M14.5 19.3l.5 2.2"/><path d="M9.5 3.2h5"/>'),
      users: svgI('<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M15.5 4.9a3.5 3.5 0 0 1 0 6.7M17.8 14.4A6 6 0 0 1 21 20"/>'),
      userplus: svgI('<circle cx="10" cy="8" r="3.5"/><path d="M4 20a6 6 0 0 1 11-3.5M18.5 8v6M15.5 11h6"/>'),
      pie: svgI('<path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z"/><path d="M15.2 2.8a9 9 0 0 1 6 6h-6z"/>'),
      donut: svgI('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.6"/><path d="M12 3.5v4.9M14.1 15l2.8 4"/>'),
      coin: svgI('<circle cx="12" cy="12" r="8.5"/><path d="M9.3 8h4.2a2.2 2.2 0 0 1 0 4.4H9.3zM9.3 12.4h4.7a2.2 2.2 0 0 1 0 4.4H9.3zM9.3 6.5v11"/>'),
      building: svgI('<rect x="5" y="3" width="14" height="18"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/><path d="M10.5 21v-3h3v3"/>'),
      box: svgI('<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>'),
      repeat: svgI('<path d="M4 8.5h12.5L13 5"/><path d="M20 15.5H7.5L11 19"/>'),
      bulb: svgI('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3.6 10.8c-.6.5-1 1-1.1 1.7H9.5c-.1-.7-.5-1.2-1.1-1.7A6 6 0 0 1 12 3z"/>'),
      sliders: svgI('<path d="M4 7h9M17.5 7H20M4 12h3.5M12 12h8M4 17h11.5"/><circle cx="15" cy="7" r="2.2"/><circle cx="9.5" cy="12" r="2.2"/><circle cx="17.5" cy="17" r="2.2"/>'),
      percent: svgI('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
      gift: svgI('<rect x="3.5" y="8" width="17" height="4"/><path d="M5.5 12v8.5h13V12M12 8v12.5"/><path d="M12 8a2.8 2.8 0 1 1 2.8-2.8C14.8 7 12 8 12 8zM12 8a2.8 2.8 0 1 0-2.8-2.8C9.2 7 12 8 12 8z"/>'),
      bag: svgI('<path d="M5 8h14l-1.2 12.5H6.2z"/><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>'),
      clipboard: svgI('<rect x="5.5" y="4.5" width="13" height="17" rx="2"/><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0M9 11h6M9 15h6"/>')
    };
    /* 17/12/2026: só dois temas — Escuro (padrão) e Claro. */
    var THEMES = {
      padrao:     {name:"Escuro", bg:"#0b0b0f", sw:["#0b0b0f","#17171f","#ff7a00"]},
      moderno:    {name:"Claro",  bg:"#edf0f6", sw:["#edf0f6","#ffffff","#4f46e5"]}
    };
    var THEME_ORDER = ["padrao","moderno"];
    /* Ícones profissionais (linhas, sem emoji) compartilhados pelos
       temas novos e pelo Minimalista. Padrão não tem conjunto próprio:
       usa os ícones padrão do app. */
    var PROF_ICONS = {
      tabs:{inicio:MI.home, extrato:MI.receipt, clientes:MI.users, pagar:MI.up, ativos:MI.brief, analise:MI.chart, projecao:MI.trend, graficos:MI.donut},
      cats:{"Lanches":MI.burger,"Mercado":MI.cart,"Moradia":MI.home,"Transporte":MI.car,"Saúde":MI.pill,"Lazer":MI.game,"Educação":MI.book,"Vestuário":MI.shirt,"Empréstimo concedido":MI.note,"Outros gastos":MI.tag,"Salário":MI.brief,"Serviço extra":MI.wrench,"Extra por serviço":MI.wrench,"Comissão":MI.percent,"Recebimento de juros":MI.trend,"Juros recebidos":MI.trend,"Recebimento de dívida":MI.coin,"Venda de produto":MI.bag,"Rendimentos":MI.pie,"Depósito":MI.bank,"Fixa mensal":MI.clipboard,"Benefícios":MI.tag,"Reembolso":MI.repeat,"Outros":MI.gift,"Outras entradas":MI.tag},
      assets:{clientes:MI.users, caixinha:MI.piggy, acoes:MI.trend, fundos:MI.pie, cdb:MI.bank, poupanca:MI.piggy, cripto:MI.coin, imoveis:MI.building, veiculos:MI.car, outros:MI.box},
      groups:{financas:MI.pie, automoveis:MI.car, imoveis:MI.building, outros:MI.box},
      acc:{conta:MI.bank, dinheiro:MI.note, caixinha:MI.piggy},
      misc:{transfer:MI.repeat, menuReceita:MI.down, menuDespesa:MI.up, menuCliente:MI.userplus, menuAtivo:MI.brief, menuConta:MI.receipt, menuTransferir:MI.repeat, menuDep:MI.down, menuCx:MI.piggy}
    };
    var THEME_ICONS = { moderno: PROF_ICONS };
    function themeId(){
      var t = (typeof S!=="undefined" && S && S.settings && S.settings.theme) || "padrao";
      if(t==="dark" || t==="escuro") t = "padrao";
      if(t==="light" || t==="claro") t = "moderno";
      /* Temas antigos (executivo, corporativo, grafite e anteriores)
         eram variantes escuras: caem no Escuro, preservando a escolha
         escuro/claro de quem já usava. Nenhum dado é tocado. */
      return THEMES[t]? t : "padrao";
    }
    function thIcon(map, key, def){
      var o = THEME_ICONS[themeId()];
      return (o && o[map] && o[map][key]) || def;
    }
    function accIcon(id){
      for(var i=0;i<ACCOUNTS.length;i++) if(ACCOUNTS[i].id===id) return thIcon("acc", id, ACCOUNTS[i].icon);
      return "";
    }
    function assetIcon(cat){ return thIcon("assets", cat.id, cat.icon); }
    function assetGroupIcon(group){ return thIcon("groups", group.id, group.icon); }
    function oi(icon){ return (icon && icon.indexOf("<svg")===0)? "" : (icon+" "); }
    var EYE_ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    var EYE_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';
    function eyeIconHTML(){
      /* Ícone do olho também é sempre o mesmo desenho padrão, em todos os temas. */
      return S.settings.hideValues? EYE_OFF : EYE_ON;
    }

    function blankState(){
      return {
        txs: [], clients: [], loans: [], bills: [], assets: [], cards: [],
        settings: {
          userName: "", salaryAmount: "", salaryDay: 30, salaryMigrated: false,
          incomeType: "salario",
          salaryINSS: "", salaryFGTS: "",
          plINSS: "", plIRRF: "",
          pensaoIRRF: "", aposIRRF: "", aposAutoIR: false, apos65: false,
          extraIncomeAmount: "", extraIncomeDay: 10,
          caixinhaRate: "", caixinhaIR: 0, caixinhaRendLast: "",
          catLimits: {}, caixinhaGoals: [],
          theme: "padrao", hideValues: false, pinOfferDismissed: false,
          bankName: "", customInCats: [], customInSubs: {},
          customOutCats: [], customOutSubs: {},
          catMeta: {}, hiddenCats: [], catRenames: {},
          subMeta: {}, hiddenSubs: [], subRenames: {},
          hiddenOrigins: [], originRenames: {},
          origins: []
        }
      };
    }
    /* ============ Estado local cifrado com o PIN (0.96, V1/V3) ============
       Com o PIN ativado, os dados NÃO ficam em texto claro no aparelho:
       ficam num envelope AES-GCM cifrado com uma chave derivada do PIN
       (PBKDF2 120.000 iterações, SHA-256, salt aleatório de 16 bytes por
       PIN). A chave vive SÓ em memória (localKey); no disco ficam só o
       envelope (LS_ENC_KEY) e o salt (LS_PIN_META_KEY). Sem o PIN, o
       envelope não abre — apagar a trava de tentativas não adianta
       (V4): a trava é só um freio, o cadeado é a cifra. Sem PIN, o
       estado continua em texto claro em LS_KEY, como antes — quem
       quiser proteger os dados do aparelho precisa criar o PIN.
       pinState: "off" (sem PIN), "legacy" (PIN antigo da 0.95, estado
       ainda em texto claro — migra no primeiro desbloqueio) ou "on"
       (PIN novo, estado cifrado). */
    var LS_ENC_KEY = "controle-financas-amigos-v1.enc";
    var LS_PIN_META_KEY = "yourdc-pin-meta-v1";
    var LS_TOMBSTONE_KEY = "yourdc-tombstone-v1";
    var localKey = null;              // chave AES-GCM do PIN (só em memória)
    var localSaveQueue = Promise.resolve(); // gravações cifradas em fila
    var pinState = "off";
    var cloudInitialReadDone = false; // a 1ª leitura da nuvem já resolveu
    var cloudConfirmedEmpty = false;  // a leitura confirmou: não há linha na nuvem
    var cloudTombstoneAt = null;      // updated_at (servidor) da lápide vista
    var cloudUploadBlockedByTombstone = false;
    var tombstoneSheetShown = false;
    var cloudSyncDeferred = false;    // a sincronização esperou o desbloqueio do PIN
    var cloudReadRetries = 0;
    var cloudReadRetryTimer = null;
    var cloudReadInFlight = null;
    function loadPinMeta(){
      try{ var m = JSON.parse(localStorage.getItem(LS_PIN_META_KEY) || "null"); if(m && m.salt) return m; }catch(e){}
      return null;
    }
    function savePinMeta(meta){ try{ localStorage.setItem(LS_PIN_META_KEY, JSON.stringify(meta)); }catch(e){} }
    function clearPinMeta(){ try{ localStorage.removeItem(LS_PIN_META_KEY); }catch(e){} }
    (function detectPinState(){
      if(loadPinMeta()){ pinState = "on"; return; }
      try{
        var raw = localStorage.getItem(LS_KEY);
        if(raw){ var tmp = JSON.parse(raw); if(tmp && tmp.settings && tmp.settings.pinHash) pinState = "legacy"; }
      }catch(e){}
    })();
    function pinEnabled(){ return pinState !== "off"; }
    function encryptLocalState(state, key, saltB64){
      if(!subtleOk() || !key) return Promise.resolve(null);
      var iv = window.crypto.getRandomValues(new Uint8Array(12));
      var enc = new window.TextEncoder();
      return window.crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, key, enc.encode(JSON.stringify(state)))
        .then(function(ct){
          return {__enc: 1, v: 1, salt: saltB64 || "", iv: bufToB64(iv.buffer), data: bufToB64(ct)};
        }).catch(function(){ return null; });
    }
    function decryptLocalState(env, key){
      if(!env || env.__enc !== 1 || !env.iv || !env.data || !key) return Promise.resolve(null);
      return window.crypto.subtle.decrypt({name: "AES-GCM", iv: new Uint8Array(b64ToBuf(env.iv))}, key, b64ToBuf(env.data))
        .then(function(pt){ try{ return JSON.parse(new window.TextDecoder().decode(pt)); }catch(e){ return null; } })
        .catch(function(){ return null; });
    }
    /* Grava o estado no aparelho. Com PIN, cifra (assíncrono, em fila);
       sem PIN, texto claro como antes. Bloqueado, NÃO grava nada: S está
       em branco na memória e gravá-lo apagaria os dados cifrados. */
    function persistLocal(){
      if(pinLockActive) return Promise.resolve(false);
      if(!pinEnabled()){
        try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); noteLocalSaved(); return Promise.resolve(true); }catch(e){ return Promise.resolve(false); }
      }
      if(!localKey || !subtleOk()) return Promise.resolve(false);
      var meta = loadPinMeta();
      var snap = JSON.stringify(S);
      var key = localKey;
      var job = localSaveQueue.then(function(){
        var st = null;
        try{ st = JSON.parse(snap); }catch(e){ return false; }
        return encryptLocalState(st, key, meta ? meta.salt : "").then(function(env){
          if(!env) return false;
          try{ localStorage.setItem(LS_ENC_KEY, JSON.stringify(env)); }catch(e){ return false; }
          noteLocalSaved();
          return true;
        });
      });
      localSaveQueue = job.catch(function(){});
      return job;
    }
    var S;
    if(pinState === "off"){
      try { S = JSON.parse(localStorage.getItem(LS_KEY)) || blankState(); }
      catch(e){ S = blankState(); }
    } else {
      /* Bloqueado (PIN novo ou antigo): NADA é carregado em memória —
         nem os dados, nem o hash antigo. O estado só entra na memória
         depois do desbloqueio (unlockWithPin / migrateLegacyPin). */
      S = blankState();
    }
    if(!S.settings) S = blankState();
    if(!Array.isArray(S.assets)) S.assets = [];
    if(!Array.isArray(S.cards)) S.cards = [];
    if(!S.settings.catLimits || typeof S.settings.catLimits!=="object") S.settings.catLimits = {};
    if(!Array.isArray(S.settings.caixinhaGoals)) S.settings.caixinhaGoals = [];
    if(!Array.isArray(S.txs)) S.txs = [];
    if(!Array.isArray(S.clients)) S.clients = [];
    if(!Array.isArray(S.loans)) S.loans = [];
    if(!Array.isArray(S.bills)) S.bills = [];
    function save(){
      if(pinLockActive) return;
      persistLocal();
      scheduleCloudBackup();
    }

    /* ============ Reconciliação dos recebimentos (0.81) ============
       Um recebimento realizado (loan_in) só existe de verdade se o
       valor dele foi abatido na dívida — o Receber sempre abate
       principal/juros e grava o lançamento na mesma operação. Se o
       aparelho (ou um backup) tiver um recebimento realizado cuja
       dívida continua aberta pelo valor cheio, o dinheiro nunca
       entrou: o lançamento é fantasma e infla o saldo real (foi o
       pisca da abertura: os R$ 85,00 vencidos de Walisson + Jorginho
       apareciam como recebidos, saldo R$ 86,00, e depois acertava
       para R$ 1,00). A verdade é a dívida: o empréstimo de dinheiro
       tem a saída (loan_out) com o valor emprestado — o que foi
       abatido é a saída menos o principal atual. O que foi recebido
       além do abatido é fantasma e sai aqui, antes do primeiro
       render, sem tocar em nenhum outro dado. Dívidas sem saída
       (serviço/venda a prazo) não têm essa prova e não são mexidas.
       Os recebimentos legítimos são os mais antigos; o excedente
       fantasma é o rabo da lista (o mais novo sai primeiro). */
    function reconcileLoanReceipts(st){
      if(!st || !Array.isArray(st.loans) || !Array.isArray(st.txs)) return 0;
      var removed = 0;
      st.loans.forEach(function(l){
        var lent = 0, hasOut = false;
        st.txs.forEach(function(t){
          if(t.kind==="loan_out" && t.loanId===l.id && t.status==="realizado"){ lent = Math.round((lent+t.amount)*100)/100; hasOut = true; }
        });
        if(!hasOut) return;
        var applied = Math.round((lent - (l.principal||0))*100)/100;
        if(applied<0) applied = 0;
        var recs = st.txs.filter(function(t){
          return t.kind==="loan_in" && t.loanId===l.id && t.status==="realizado"
            && (t.splitPrincipal!==undefined || t.splitInterest!==undefined);
        }).sort(function(a,b){
          if(a.date!==b.date) return a.date<b.date?-1:1;
          return (a.created||0)-(b.created||0);
        });
        var received = 0;
        recs.forEach(function(t){ received = Math.round((received + (t.splitPrincipal||0))*100)/100; });
        var excess = Math.round((received - applied)*100)/100;
        if(excess<=0.009) return;
        var toDrop = {}, dropped = 0;
        for(var i=recs.length-1; i>=0 && dropped<excess-0.009; i--){
          toDrop[recs[i].id] = true;
          dropped = Math.round((dropped + (recs[i].splitPrincipal||0))*100)/100;
        }
        if(dropped<=0) return;
        st.txs = st.txs.filter(function(t){ return !toDrop[t.id]; });
        removed += Object.keys(toDrop).length;
      });
      return removed;
    }
    /* Roda na abertura, antes do primeiro render: o saldo e o
       Patrimônio já nascem certos, sem piscar. Se tirou fantasma,
       grava o estado limpo (o próximo backup da nuvem já sobe
       limpo). */
    if(reconcileLoanReceipts(S)>0) save();

    /* ================= Nuvem: login, backup automático e sugestões =================
       Tudo aqui é tolerante a falhas: sem configuração, sem internet ou sem
       login, o app segue funcionando só com os dados do aparelho. */
    var sb = null;              // cliente Supabase (criado só se houver configuração)
    var cloudUser = null;       // usuário logado (objeto do Supabase) ou null
    var guestMode = false;      // 1.2.4: continuou sem conta nesta abertura — sessão salva não restaura identidade nem sincroniza
    var cloudTimer = null;      // debounce do backup automático
    var cloudPending = false;   // há mudança local ainda não confirmada na nuvem
    var lastCloudError = "";    // último erro REAL do envio à nuvem (nunca falha em silêncio)
    var cloudSyncDone = false;  // restauração inicial já feita nesta sessão
    var LS_SUG_KEY = "yourdc-sugestoes-v1";
    /* Horários do último salvamento: só metadados de exibição, guardados
       numa chave separada — não fazem parte dos dados do app (S). */
    var LS_SAVE_META_KEY = "yourdc-last-save-v1";
    var lastLocalSaveAt = null;
    var lastCloudSaveAt = null;
    try{
      var saveMeta = JSON.parse(localStorage.getItem(LS_SAVE_META_KEY) || "null");
      if(saveMeta){
        if(saveMeta.local) lastLocalSaveAt = saveMeta.local;
        if(saveMeta.cloud) lastCloudSaveAt = saveMeta.cloud;
      }
    }catch(e){}
    function persistSaveMeta(){
      try{ localStorage.setItem(LS_SAVE_META_KEY, JSON.stringify({local: lastLocalSaveAt, cloud: lastCloudSaveAt})); }catch(e){}
    }
    function fmtSaveWhen(iso){
      if(!iso) return "";
      var d = new Date(iso);
      if(isNaN(d.getTime())) return "";
      var hm = pad(d.getHours()) + ":" + pad(d.getMinutes());
      var now = new Date();
      if(d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth() && d.getDate()===now.getDate()) return "hoje às " + hm;
      var yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      if(d.getFullYear()===yest.getFullYear() && d.getMonth()===yest.getMonth() && d.getDate()===yest.getDate()) return "ontem às " + hm;
      return pad(d.getDate()) + "/" + pad(d.getMonth()+1) + " às " + hm;
    }
    function renderSaveStatus(){
      /* Atualiza TODOS os textos de último salvamento: o do cabeçalho
         (PC) e o que fica abaixo do saldo (celular) mostram a mesma
         informação, cada um visível só na sua tela. */
      var els = document.querySelectorAll(".save-status");
      if(!els.length) return;
      var lines = [];
      if(lastLocalSaveAt) lines.push("Salvo no aparelho · " + fmtSaveWhen(lastLocalSaveAt));
      else lines.push("Salvamento automático ativo");
      if(cloudUser){
        if(lastCloudError) lines.push("Nuvem · erro: " + lastCloudError);
        else if(lastCloudSaveAt) lines.push("Nuvem · " + fmtSaveWhen(lastCloudSaveAt));
        /* 0.98: o status não pode dizer "aguardando" quando o app JÁ
           sabe que a sincronização travou: backup protegido (falta a
           senha de login) ou backup apagado (lápide, nada a restaurar).
           Nos dois casos a leitura inicial já resolveu — esperar mais
           não muda nada, e o texto antigo escondia o motivo. */
        else if(backupLocked) lines.push("Nuvem · backup protegido — digite sua senha de login");
        else if(cloudTombstoneAt && localDataEmpty()) lines.push("Nuvem · backup apagado — nada para restaurar");
        else lines.push("Nuvem · aguardando sincronização");
      }
      /* 0.97 (V9): sem data confirmada pelo servidor, juros e
         rendimento ficam adiados — a pessoa vê o motivo. */
      if(dateCreditDeferred() && needsCreditDate()) lines.push("Juros e rendimento aguardando confirmação de data");
      var html = lines.map(function(x){ return esc(x); }).join("<br>");
      Array.prototype.forEach.call(els, function(el){ el.innerHTML = html; });
    }
    function noteLocalSaved(){
      lastLocalSaveAt = new Date().toISOString();
      persistSaveMeta();
      renderSaveStatus();
    }
    function noteCloudSaved(){
      lastCloudSaveAt = new Date().toISOString();
      cloudPending = false;
      lastCloudError = "";
      persistSaveMeta();
      renderSaveStatus();
    }
    /* Erro de nuvem NUNCA é engolido em silêncio: ele aparece no
       cabeçalho ("Nuvem · erro: ..."), num aviso na tela e fica
       guardado para o botão Salvar mostrar o motivo exato. O aviso
       na tela só se repete quando o erro muda, para as tentativas
       automáticas não virarem uma fila de avisos iguais. */
    function translateCloudErr(err){
      var m = String((err && (err.message || err.details || err.code)) || err || "");
      if(/does not exist|42703|PGRST204|schema cache/i.test(m)) return "a tabela de backup da nuvem está diferente do que o app espera. Avise o suporte do Your DC.";
      if(/formato inválido/i.test(m)) return "o backup da nuvem está com formato inválido. Avise o suporte do Your DC.";
      if(/permission denied|42501/i.test(m)) return "a nuvem recusou a permissão para salvar o backup desta conta. Avise o suporte do Your DC.";
      if(/row-level security|violates row/i.test(m)) return "a nuvem não aceitou o backup desta conta. Saia e entre de novo; se continuar, avise o suporte.";
      if(/JWT|jwt|token.*(expired|invalid)|401/i.test(m)) return "sua sessão expirou. Saia da conta e entre de novo para o backup voltar a subir.";
      if(/fetch|network|NetworkError|Failed to fetch|Load failed/i.test(m)) return "sem conexão com a nuvem agora. Confira sua internet.";
      if(/abort/i.test(m)) return "a leitura da nuvem demorou demais. Tentando de novo sozinha.";
      return m ? ("a nuvem respondeu: " + m) : "a nuvem não respondeu.";
    }
    var lastCloudErrorToast = "";
    function noteCloudError(err){
      var msg = translateCloudErr(err);
      lastCloudError = msg;
      renderSaveStatus();
      if(msg !== lastCloudErrorToast){
        lastCloudErrorToast = msg;
        toast("Backup na nuvem NÃO subiu: " + msg + " Seus dados continuam salvos neste aparelho.");
      }
    }

    function cloudConfigured(){
      return !!(SUPABASE_URL && SUPABASE_ANON_KEY && typeof window !== "undefined" && window.supabase);
    }
    /* A configuração da nuvem (URL + chave anon) está gravada no próprio
       app: saber se ela existe NÃO depende de rede nem de o script externo
       do Supabase ter carregado. É esta verificação — síncrona — que decide
       a tela de entrada num aparelho novo. */
    function cloudConfigPresent(){
      return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
    }
    /* ============ Manter conectado ============
       Opção da tela de login. 0.97 (V5): o padrão para quem NUNCA
       escolheu é NÃO manter — a sessão fica no sessionStorage, que o
       navegador apaga sozinho ao fechar a aba/o site, e o token não
       fica persistido no localStorage. Quem marca "Manter conectado"
       continua logado mesmo fechando o site, como antes. Quem JÁ
       usava o app com sessão guardada no localStorage mantém o
       comportamento (a preferência antiga dele não muda sozinha e a
       sessão antiga continua sendo encontrada). A preferência em si
       fica numa chave própria (não é dado da conta nem do app) para
       o cliente saber, já na abertura, onde procurar a sessão. */
    var LS_KEEP_KEY = "yourdc-keep-connected-v1";
    var LS_SESSION_ONLY_KEY = "yourdc-session-only-v1";
    var keepConnected = false;
    try{
      var _keepPref = localStorage.getItem(LS_KEEP_KEY);
      if(_keepPref === "1") keepConnected = true;
      else if(_keepPref === "0") keepConnected = false;
      else keepConnected = hasStoredAuthToken(); /* usuário antigo: mantém */
    }catch(e){}
    function setKeepConnected(v){
      keepConnected = !!v;
      try{ localStorage.setItem(LS_KEEP_KEY, keepConnected ? "1" : "0"); }catch(e){}
      try{
        if(keepConnected) localStorage.removeItem(LS_SESSION_ONLY_KEY);
        else localStorage.setItem(LS_SESSION_ONLY_KEY, "1");
      }catch(e){}
    }
    /* Adaptador de armazenamento da sessão do Supabase: a leitura
       procura nos dois lugares (sessões antigas no localStorage
       continuam valendo); a gravação vai para o lugar da preferência
       atual e some do outro; a remoção limpa os dois. */
    var authStorage = {
      getItem: function(key){
        try{ var v = localStorage.getItem(key); if(v !== null) return v; }catch(e){}
        try{ return sessionStorage.getItem(key); }catch(e){ return null; }
      },
      setItem: function(key, value){
        try{
          if(keepConnected){
            localStorage.setItem(key, value);
            try{ sessionStorage.removeItem(key); }catch(e){}
          } else {
            sessionStorage.setItem(key, value);
            try{ localStorage.removeItem(key); }catch(e){}
          }
        }catch(e){}
      },
      removeItem: function(key){
        try{ localStorage.removeItem(key); }catch(e){}
        try{ sessionStorage.removeItem(key); }catch(e){}
      }
    };
    /* Há token de sessão guardado em algum dos dois armazenamentos?
       Usado na abertura para saber se uma sessão "só desta visita"
       já acabou (o navegador apagou o sessionStorage ao fechar). */
    function hasStoredAuthToken(){
      function scan(store){
        try{
          if(!store) return false;
          for(var i = 0; i < store.length; i++){
            var k = store.key(i);
            if(k && k.indexOf("-auth-token") >= 0){
              var parsed = JSON.parse(store.getItem(k) || "null");
              if(parsed && (parsed.access_token || (parsed.currentSession && parsed.currentSession.access_token))) return true;
            }
          }
        }catch(e){}
        return false;
      }
      return scan(window.localStorage) || scan(window.sessionStorage);
    }
    /* Cria o cliente Supabase na primeira vez que ele for realmente usado.
       Se o script externo não carregou (sem internet, CDN fora do ar),
       devolve false e quem chamou mostra o aviso de conexão — a tela de
       entrada e o app continuam funcionando sem a nuvem. */
    function ensureSb(){
      if(sb) return true;
      if(!cloudConfigPresent()) return false;
      if(typeof window === "undefined" || !window.supabase) return false;
      try{ sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { storage: authStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      }); }
      catch(e){ sb = null; }
      return !!sb;
    }
    function normalizeState(o){
      var base = blankState();
      if(!o || typeof o !== "object") return base;
      if(Array.isArray(o.txs)) base.txs = o.txs;
      if(Array.isArray(o.clients)) base.clients = o.clients;
      if(Array.isArray(o.loans)) base.loans = o.loans;
      if(Array.isArray(o.bills)) base.bills = o.bills;
      if(Array.isArray(o.assets)) base.assets = o.assets;
      if(Array.isArray(o.cards)) base.cards = o.cards;
      if(o.settings && typeof o.settings === "object"){
        for(var k in base.settings){ if(o.settings[k] !== undefined) base.settings[k] = o.settings[k]; }
      }
      /* Estado vindo da nuvem passa pela mesma reconciliação: um
         backup contaminado com recebimento fantasma também é limpo
         na restauração, antes de virar o estado do aparelho. */
      /* 1.3.0 check-up: backup adulterado não injeta HTML. Ícone/cor/id/data saneados. */
      (function(){
        function safeId(v){ return (typeof v==="string" && /^[A-Za-z0-9_-]{1,80}$/.test(v)) ? v : uid(); }
        function walk(arr){ if(!Array.isArray(arr)) return; arr.forEach(function(o){ if(!o||typeof o!=="object") return;
          if("id" in o) o.id=safeId(o.id);
          if("icon" in o && (typeof o.icon!=="string" || o.icon.length>8 || /[<>]/.test(o.icon))) o.icon="📌";
          if("color" in o && !/^#[0-9a-fA-F]{6}$/.test(String(o.color))) o.color="#ff7a00";
          if("date" in o && !/^\d{4}-\d{2}-\d{2}$/.test(String(o.date))) o.date=todayStr();
          if("qty" in o) o.qty=Number(o.qty)||0;
        }); }
        [base.txs,base.clients,base.loans,base.bills,base.assets,base.cards].forEach(walk);
        var cm=base.settings && base.settings.catMeta;
        if(cm && typeof cm==="object"){ Object.keys(cm).forEach(function(k){ var m=cm[k]; if(!m||typeof m!=="object"){delete cm[k];return;}
          if(typeof m.icon!=="string"||m.icon.length>8||/[<>]/.test(m.icon)) m.icon="📌";
          if(!/^#[0-9a-fA-F]{6}$/.test(String(m.color))) m.color="#ff7a00"; }); }
      })();
      reconcileLoanReceipts(base);
      return base;
    }
    function localDataEmpty(){
      return S.txs.length===0 && S.clients.length===0 && S.loans.length===0 && S.bills.length===0 && S.assets.length===0 && S.cards.length===0;
    }
    function scheduleCloudBackup(){
      if(!sb || !cloudUser) return;
      cloudPending = true;
      clearTimeout(cloudTimer);
      cloudTimer = setTimeout(function(){ uploadBackup(); }, 1500);
    }
    /* ============ Backup criptografado (ponta a ponta) ============
       Os dados (CPF, saldos, tudo) são criptografados AQUI, no
       aparelho da pessoa, antes de subir: o que vai para a nuvem é um
       envelope ilegível ({__enc:1, salt, wk, wkIv, iv, data}) e nem
       quem abrir o banco de dados consegue ler o conteúdo.
       Como a chave funciona:
       - Cada conta tem uma chave-mestra aleatória (AES-GCM 256),
         gerada no aparelho na primeira vez.
       - Uma cópia da chave fica neste aparelho (por usuário), para o
         app abrir o backup sem pedir a senha a cada abertura — os
         dados do app já moram neste aparelho de qualquer forma.
       - Outra cópia vai no envelope, EMBRULHADA com uma chave
         derivada da senha da conta (PBKDF2): sem a senha, o envelope
         não abre. É essa cópia que permite restaurar o backup num
         aparelho novo, entrando com e-mail e senha.
       - Recuperação de senha pelo e-mail: o link do e-mail devolve a
         sessão e a pessoa cria a senha nova dentro do app. Se a
         chave-mestra está neste aparelho, ela é embrulhada de novo
         com a senha nova — a conta e os dados são os mesmos. Se o
         backup está TRAVADO neste aparelho (aparelho novo, sem a
         cópia da chave e sem a senha antiga), a recuperação NUNCA
         cria chave nova nem sobe backup: primeiro o app pede a senha
         ANTIGA para abrir o backup; só se a pessoa confirmar
         expressamente que esqueceu a senha antiga é que o backup
         antigo — que sem ela não pode ser aberto — é substituído
         pelos dados deste aparelho.
       Backups antigos, ainda sem criptografia, continuam abrindo
       normalmente (nada muda neles) e passam a subir criptografados
       a partir do próximo salvamento. Se a criptografia não estiver
       disponível no aparelho ou falhar, o backup NÃO sobe sem
       criptografia: ele fica pendente neste aparelho (onde os dados
       continuam salvos e o app segue normal) e a pessoa é avisada —
       dado legível nunca é enviado para a nuvem. */
    var LS_MK_PREFIX = "yourdc-mk-";
    var masterKey = null;        // CryptoKey da chave-mestra (em memória)
    var masterKeyRec = null;     // {k, salt, wk, wkIv} guardado neste aparelho
    var backupLocked = false;    // backup da nuvem existe, mas sem chave aqui
    var lockedEnvelope = null;   // envelope aguardando desbloqueio
    var recoveryNewPassword = ""; // senha nova criada na recuperação (só em memória): depois de abrir o backup com a senha ANTIGA, a chave é embrulhada de novo com ela
    var lockedFromRecovery = false; // o backup travado apareceu no fluxo de recuperação de senha: quem abre ele é a senha antiga, não a nova
    var lastEnteredPassword = "";// senha digitada neste login (só em memória)
    var lastEnvelope = null;     // último envelope gerado (p/ envio keepalive)
    var lastEnvelopeJson = "";   // JSON do estado que gerou lastEnvelope
    function subtleOk(){
      return !!(typeof window !== "undefined" && window.crypto && window.crypto.subtle && window.TextEncoder);
    }
    function bufToB64(buf){
      var bytes = new Uint8Array(buf); var s = "";
      for(var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
      return btoa(s);
    }
    function b64ToBuf(b64){
      var s = atob(String(b64 || ""));
      var bytes = new Uint8Array(s.length);
      for(var i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
      return bytes.buffer;
    }
    /* 0.98: base64 bem-formado (alfabeto + padding + tamanho múltiplo de 4).
       Não depende do atob() jogar erro — o formato é verificado antes. */
    function b64ShapeOk(s){
      s = String(s || "");
      return s.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(s);
    }
    function mkStoreKey(){ return LS_MK_PREFIX + (cloudUser ? cloudUser.id : ""); }
    function loadDeviceKeyRec(){
      if(masterKeyRec) return masterKeyRec;
      try{
        var raw = localStorage.getItem(mkStoreKey());
        if(raw){ masterKeyRec = JSON.parse(raw); return masterKeyRec; }
      }catch(e){}
      return null;
    }
    function saveDeviceKeyRec(rec){
      masterKeyRec = rec;
      try{ localStorage.setItem(mkStoreKey(), JSON.stringify(rec)); }catch(e){}
    }
    /* 0.96 (V2): tirar a chave-mestra do aparelho. No logout e na troca
       de conta, só a da conta que sai; no "Apagar tudo", todas. */
    function removeDeviceKeyRec(uid){
      if(!uid) return;
      try{ localStorage.removeItem(LS_MK_PREFIX + uid); }catch(e){}
      masterKey = null; masterKeyRec = null;
    }
    function removeAllDeviceKeyRecs(){
      try{
        var keys = [];
        for(var i = 0; i < localStorage.length; i++){
          var k = localStorage.key(i);
          if(k && k.indexOf(LS_MK_PREFIX) === 0) keys.push(k);
        }
        keys.forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
      }catch(e){}
      masterKey = null; masterKeyRec = null;
    }
    function importMasterKey(rawBuf){
      return window.crypto.subtle.importKey("raw", rawBuf, {name: "AES-GCM", length: 256}, true, ["encrypt", "decrypt"])
        .then(function(k){ masterKey = k; return k; });
    }
    function getMasterKey(){
      if(masterKey) return Promise.resolve(masterKey);
      var rec = loadDeviceKeyRec();
      if(rec && rec.k){
        return importMasterKey(b64ToBuf(rec.k)).catch(function(){ return null; });
      }
      return Promise.resolve(null);
    }
    function deriveWrapKey(password, saltBuf){
      var enc = new window.TextEncoder();
      return window.crypto.subtle.importKey("raw", enc.encode(String(password || "")), "PBKDF2", false, ["deriveKey"])
        .then(function(km){
          return window.crypto.subtle.deriveKey(
            {name: "PBKDF2", salt: saltBuf, iterations: 120000, hash: "SHA-256"},
            km, {name: "AES-GCM", length: 256}, false, ["encrypt", "decrypt"]);
        });
    }
    /* Embrulha a chave-mestra com a senha informada e atualiza a cópia
       guardada neste aparelho (salt + chave embrulhada). */
    function wrapMasterKey(password){
      if(!masterKey || !password) return Promise.resolve(false);
      var salt = window.crypto.getRandomValues(new Uint8Array(16));
      var iv = window.crypto.getRandomValues(new Uint8Array(12));
      return window.crypto.subtle.exportKey("raw", masterKey).then(function(raw){
        return deriveWrapKey(password, salt.buffer).then(function(wk){
          return window.crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, wk, raw);
        }).then(function(ct){
          var rec = loadDeviceKeyRec() || {};
          rec.k = bufToB64(raw);
          rec.salt = bufToB64(salt.buffer);
          rec.wk = bufToB64(ct);
          rec.wkIv = bufToB64(iv.buffer);
          saveDeviceKeyRec(rec);
          return true;
        });
      }).catch(function(){ return false; });
    }
    /* Desembrulha a chave-mestra de um envelope usando a senha. */
    function unwrapMasterKey(password, env){
      if(!env || !env.salt || !env.wk || !env.wkIv) return Promise.resolve(null);
      return deriveWrapKey(password, b64ToBuf(env.salt)).then(function(wk){
        return window.crypto.subtle.decrypt({name: "AES-GCM", iv: new Uint8Array(b64ToBuf(env.wkIv))}, wk, b64ToBuf(env.wk));
      }).then(function(raw){
        var rec = {k: bufToB64(raw), salt: env.salt, wk: env.wk, wkIv: env.wkIv};
        saveDeviceKeyRec(rec);
        return importMasterKey(raw);
      }).catch(function(){ return null; });
    }
    /* Cria a chave-mestra da conta (primeiro backup criptografado) e,
       se houver senha conhecida deste login, já a embrulha com ela. */
    function createMasterKey(password){
      return window.crypto.subtle.generateKey({name: "AES-GCM", length: 256}, true, ["encrypt", "decrypt"])
        .then(function(k){
          masterKey = k;
          return window.crypto.subtle.exportKey("raw", k);
        }).then(function(raw){
          saveDeviceKeyRec({k: bufToB64(raw), salt: "", wk: "", wkIv: ""});
          if(password) return wrapMasterKey(password).then(function(){ return masterKey; });
          return masterKey;
        }).catch(function(){ return null; });
    }
    function encryptWithKey(k, state){
      var iv = window.crypto.getRandomValues(new Uint8Array(12));
      var enc = new window.TextEncoder();
      return window.crypto.subtle.encrypt({name: "AES-GCM", iv: iv}, k, enc.encode(JSON.stringify(state)))
        .then(function(ct){
          var rec = loadDeviceKeyRec() || {};
          var env = {__enc: 1, v: 1, salt: rec.salt || "", wk: rec.wk || "", wkIv: rec.wkIv || "",
                     iv: bufToB64(iv.buffer), data: bufToB64(ct)};
          lastEnvelope = env;
          lastEnvelopeJson = JSON.stringify(state);
          return env;
        });
    }
    /* O PIN é DESTE aparelho: o hash dele nunca viaja no backup da
       nuvem (V3) — nem no envelope novo, nem no keepalive de saída. */
    function stateForCloud(state){
      if(!state || !state.settings || !("pinHash" in state.settings)) return state;
      var c = JSON.parse(JSON.stringify(state));
      delete c.settings.pinHash;
      return c;
    }
    /* Prepara o que vai para a nuvem: o envelope criptografado. Sem
       chave ainda (conta nova), cria a chave-mestra primeiro. Se a
       criptografia estiver indisponível ou falhar, devolve null —
       e quem chamou NÃO envia nada: sem envelope, sem upload. */
    function encryptBackupData(state){
      /* Backup travado NUNCA gera chave nova nem envelope novo: criar
         uma chave aqui e subir o estado local apagaria o backup da
         nuvem, que só a senha antiga abre. */
      if(backupLocked) return Promise.resolve(null);
      if(!subtleOk() || !cloudUser) return Promise.resolve(null);
      state = stateForCloud(state);
      return getMasterKey().then(function(k){
        if(k) return encryptWithKey(k, state);
        return createMasterKey(lastEnteredPassword || "").then(function(k2){
          if(!k2) return null;
          return encryptWithKey(k2, state);
        });
      }).catch(function(){ return null; });
    }
    var encFailWarned = false;
    function warnEncUnavailable(){
      if(encFailWarned) return;
      encFailWarned = true;
      toast("Backup na nuvem não enviado: a criptografia não está disponível neste aparelho. Seus dados continuam salvos no aparelho.");
    }
    function decryptWithKey(k, env){
      return window.crypto.subtle.decrypt({name: "AES-GCM", iv: new Uint8Array(b64ToBuf(env.iv))}, k, b64ToBuf(env.data))
        .then(function(pt){
          var txt = new window.TextDecoder().decode(pt);
          return {state: JSON.parse(txt)};
        }).catch(function(){ return {locked: true}; });
    }
    /* Abre o que veio da nuvem: envelope → estado; backup antigo sem
       criptografia → o próprio estado (legado, sem mudar nada). */
    function decryptBackupData(dados){
      if(!dados || dados.__enc !== 1) return Promise.resolve({state: dados, legacy: true});
      if(!subtleOk()) return Promise.resolve({locked: true});
      /* 0.98: envelope com base64 inválido não é "backup travado" — é
         envelope corrompido. Validar o formato AQUI (antes da chave):
         o catch abaixo converteria o erro em {locked:true} e o status
         ficaria preso em "aguardando" em silêncio. A rejeição chega
         ao handler do chamador (B3), que mostra o erro e agenda retry. */
      if(!b64ShapeOk(dados.iv) || !b64ShapeOk(dados.data) || !b64ShapeOk(dados.salt) || !b64ShapeOk(dados.wk) || !b64ShapeOk(dados.wkIv)){
        return Promise.reject(new Error("backup da nuvem com formato inválido"));
      }
      return getMasterKey().then(function(k){
        if(k) return decryptWithKey(k, dados);
        if(lastEnteredPassword){
          return unwrapMasterKey(lastEnteredPassword, dados).then(function(k2){
            if(!k2) return {locked: true};
            return decryptWithKey(k2, dados);
          });
        }
        return {locked: true};
      }).catch(function(){ return {locked: true}; });
    }
    /* Zera o estado da sincronização (logout, troca e exclusão de
       conta): a próxima entrada lê a nuvem do zero, sem aproveitar
       leitura, lápide ou bloqueio da conta anterior. */
    function resetCloudSyncState(){
      cloudSyncDone = false; cloudPending = false;
      cloudInitialReadDone = false; cloudConfirmedEmpty = false;
      cloudTombstoneAt = null; cloudUploadBlockedByTombstone = false; tombstoneSheetShown = false;
      cloudSyncDeferred = false; cloudReadRetries = 0;
      if(cloudReadRetryTimer){ clearTimeout(cloudReadRetryTimer); cloudReadRetryTimer = null; }
      cloudReadInFlight = null;
    }
    function uploadBackup(opts){
      opts = opts || {};
      if(!sb || !cloudUser){ cloudPending = false; return Promise.resolve(false); }
      if(pinLockActive){ cloudPending = false; return Promise.resolve(false); }
      if(backupLocked){ cloudPending = false; return Promise.resolve(false); }
      if(isCloudWiped()){
        /* Nuvem apagada pelo usuário (0.85): enquanto o aparelho não
           tiver dado de verdade, não sobe nada — não recria a linha.
           Com dado, a marca sai e o upload segue normal. */
        if(localDataEmpty()){ cloudPending = false; return Promise.resolve(false); }
        clearCloudWiped();
      }
      /* 0.96 (V14): sem a primeira leitura da nuvem resolvida, não se
         sabe o que há lá — subir agora poderia apagar um backup bom.
         Espera a leitura (o retry dela já está agendado). */
      if(!cloudInitialReadDone){ cloudPending = true; return Promise.resolve(false); }
      /* 0.96 (V14): estado local vazio sem confirmação de nuvem vazia
         não sobe — com estado vazio, um upload apagaria o backup bom.
         A substituição expressa ("Esqueci a senha antiga") usa force. */
      if(localDataEmpty() && !cloudConfirmedEmpty && !opts.force){ cloudPending = false; return Promise.resolve(false); }
      /* 0.96 (V15): lê a linha antes de subir — se virou lápide, o
         backup foi apagado e este aparelho NÃO o ressuscita. */
      return readCloudRowForUpload().then(function(row){
        if(!cloudUser) return false;
        if(row && row.error){ noteCloudError(row.error); cloudPending = true; scheduleCloudReadRetry(); return false; }
        if(row && row.data && row.data.__wiped === 1){
          var at = row.updated_at || row.data.wiped_at || null;
          cloudTombstoneAt = at; noteTombstoneSeen(at);
          if(tombstoneBlocked()){
            cloudUploadBlockedByTombstone = true;
            lastCloudError = "Backup apagado em outro aparelho — os dados deste aparelho não foram enviados.";
            renderSaveStatus();
            if(!tombstoneSheetShown) showTombstoneSheet();
            return false;
          }
          /* Lápide autorizada por este aparelho: o upload abaixo a substitui. */
        } else if(row && !row.data){
          cloudConfirmedEmpty = true;
        }
        cloudPending = true;
        return encryptBackupData(S).then(function(payload){
        if(!payload){
          /* Sem envelope criptografado, nada é enviado: o backup fica
             pendente neste aparelho e tenta de novo no próximo
             salvamento — nunca sobe legível. */
          cloudPending = true;
          warnEncUnavailable();
          return false;
        }
        try{
          /* A coluna do conteúdo na tabela public.backups chama-se
             "data" (é o nome criado no banco). Usar outro nome faz o
             Supabase recusar TODOS os envios com erro 42703 — foi esse
             desencontro que manteve a tabela vazia e o cabeçalho preso
             em "aguardando sincronização". */
          return Promise.resolve(sb.from("backups").upsert(
            {user_id: cloudUser.id, data: payload, updated_at: new Date().toISOString()},
            {onConflict: "user_id"}
          )).then(function(res){
            if(res && res.error){ noteCloudError(res.error); return false; }
            noteCloudSaved();
            return true;
          }, function(err){ noteCloudError(err); return false; });
        }catch(e){ noteCloudError(e); return false; }
      }, function(err){ noteCloudError(err); return false; });
      });
    }
    /* Lê a linha do backup para o upload decidir (V15): sem ler, um
       aparelho desatualizado subiria os dados antigos por cima da
       lápide. Erro de leitura aqui também não sobe nada (V14). */
    function readCloudRowForUpload(){
      if(!sb || !cloudUser) return Promise.resolve({error: "sem sessão"});
      try{
        return Promise.resolve(sb.from("backups").select("data,updated_at").eq("user_id", cloudUser.id).maybeSingle()).then(function(res){
          if(res && res.error) return {error: res.error};
          return {data: (res && res.data) ? res.data.data : null, updated_at: (res && res.data) ? res.data.updated_at : null};
        }, function(err){ return {error: err}; });
      }catch(e){ return Promise.resolve({error: e}); }
    }
    /* Envio que sobrevive ao fechamento da página (keepalive): usado ao
       sair do app/site para não perder o que estiver pendente. Como não dá
       para confirmar a resposta com a página fechando, ele NÃO atualiza a
       hora da nuvem — essa hora só muda numa sincronização confirmada. */
    function getCloudAccessToken(){
      /* A sessão pode estar no localStorage (Manter conectado) ou no
         sessionStorage (sem manter): procura nos dois. */
      function scan(store){
        try{
          if(!store) return null;
          for(var i = 0; i < store.length; i++){
            var k = store.key(i);
            if(k && k.indexOf("-auth-token") >= 0){
              var parsed = JSON.parse(store.getItem(k) || "null");
              if(parsed && parsed.access_token) return parsed.access_token;
              if(parsed && parsed.currentSession && parsed.currentSession.access_token) return parsed.currentSession.access_token;
            }
          }
        }catch(e){}
        return null;
      }
      return scan(window.localStorage) || scan(window.sessionStorage);
    }
    function uploadBackupKeepalive(){
      if(!cloudUser || !cloudConfigPresent() || typeof fetch === "undefined") return false;
      if(backupLocked) return false;
      if(pinLockActive) return false;
      /* 0.96 (V15): lápide conhecida — o keepalive não pode ressuscitar
         o backup apagado. (Ressalva: se a lápide ainda não foi lida
         neste aparelho, o keepalive pode subir antes do próximo
         pré-read — janela estreita, documentada no registro da 0.96.) */
      if(cloudTombstoneAt || cloudUploadBlockedByTombstone) return false;
      if(isCloudWiped()){
        if(localDataEmpty()) return false;
        clearCloudWiped();
      }
      var token = getCloudAccessToken();
      if(!token) return false;
      /* Criptografar é assíncrono e a página está fechando: o envio de
         saída usa o último envelope já criptografado DESTE estado. Se
         o estado mudou depois do último envelope, ele não serve — o
         próximo salvamento (debounce/abertura) cobre a diferença. */
      var payload = null;
      if(lastEnvelope && lastEnvelopeJson === JSON.stringify(stateForCloud(S))) payload = lastEnvelope;
      if(!payload) return false;
      try{
        fetch(SUPABASE_URL + "/rest/v1/backups?on_conflict=user_id", {
          method: "POST",
          keepalive: true,
          headers: {
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": "Bearer " + token,
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal"
          },
          body: JSON.stringify({user_id: cloudUser.id, data: payload, updated_at: new Date().toISOString()})
        });
        return true;
      }catch(e){ return false; }
    }
    /* Ao sair do app/site (ou escondê-lo), o que estiver pendente vai para
       a nuvem na hora, sem esperar o debounce do salvamento automático. */
    function flushPendingOnExit(useKeepalive){
      persistLocal();
      if(!sb || !cloudUser || !cloudPending) return;
      if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; }
      if(useKeepalive) uploadBackupKeepalive();
      uploadBackup();
      try{ flushSugestoes(); }catch(e){}
    }
    /* Botão Salvar: grava na hora no aparelho e, se estiver logado,
       sincroniza na hora com a nuvem, com confirmação curta na tela. */
    function saveNow(){
      fetchServerTime(); /* 0.97 (V9): retenta a data do servidor ao salvar */
      /* Anima o botão Salvar do cabeçalho (PC). Quem chama esta
         função é sempre o SEGUNDO clique/toque: no PC, o segundo
         clique no botão Salvar do cabeçalho (o primeiro só arma);
         no celular, o segundo toque no botão de disquete da fileira
         das abas. A confirmação no celular é o ✓ sobre o disquete,
         o toast e a hora atualizada no último salvamento. */
      var btns = document.querySelectorAll(".save-btn");
      function setBtn(text, cls){
        Array.prototype.forEach.call(btns, function(btn){
          var span = btn.querySelector("span");
          if(!span) return;
          btn.classList.remove("saved", "saving");
          if(cls) btn.classList.add(cls);
          span.textContent = text;
        });
      }
      function revertBtn(){
        setTimeout(function(){ setBtn("Salvar", null); }, 1800);
      }
      /* Grava no aparelho (cifrado, se houver PIN) e só então decide a
         nuvem — o resto desta função roda depois da gravação. */
      persistLocal().then(function(ok){
      try{ saveSug(); }catch(e){}
      if(!cloudUser){
        setBtn("Salvo ✓", "saved"); revertBtn();
        toast(ok ? "Salvo neste aparelho ✓" : "Não foi possível salvar neste aparelho.");
        return;
      }
      if(!sb) ensureSb();
      if(!sb){
        setBtn("Salvo ✓", "saved"); revertBtn();
        toast("Salvo neste aparelho. Sem conexão com a nuvem agora.");
        return;
      }
      if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; }
      setBtn("Salvando…", "saving");
      var settled = false;
      function done(success){
        if(settled) return;
        settled = true;
        if(success){
          setBtn("Salvo ✓", "saved"); revertBtn();
          toast("Salvo no aparelho e na nuvem ✓");
        }else{
          setBtn("Salvar", null);
          if(lastCloudError) toast("Salvo neste aparelho, mas o backup NÃO subiu: " + lastCloudError);
          else toast("Salvo neste aparelho. A nuvem tenta de novo sozinha.");
          /* 0.96 (V14): sem a primeira leitura da nuvem, o Salvar tenta
             ler de novo na hora — e ganha uma série nova de retries. */
          if(cloudUser && !cloudInitialReadDone){ cloudReadRetries = 0; readCloudBackup(); }
          scheduleCloudBackup();
        }
      }
      Promise.resolve(uploadBackup()).then(function(r){ done(!!r); }, function(){ done(false); });
      setTimeout(function(){ done(false); }, 8000);
      });
    }
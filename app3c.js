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

    function origensPanelHTML(){
      var html = "";
      var hiddenO = hiddenOriginsList();
      ["vendas","servicos","outros","emprestimo"].forEach(function(g){
        html += '<div class="cat-group-h"><span class="t">'+LOAN_ORIGIN_GROUPS[g]+"</span>"
          + (g!=="emprestimo"? '<button class="cat-plus sm" data-orgnew="'+g+'" aria-label="Nova opção em '+LOAN_ORIGIN_GROUPS[g]+'">+</button>' : "")
          + "</div>";
        if(g==="emprestimo"){
          ACCOUNTS.forEach(function(a){ html += originRowHTML(g, a.id, accName(a.id), "Conta do app", false); });
          return;
        }
        Object.keys(LOAN_ORIGINS_NOCASH).forEach(function(k){
          if(ORIGIN_GROUP_OF[k]!==g) return;
          if(k==="venda" || k==="fiado") return; // nomes antigos: só valem nos registros já salvos
          if(hiddenO.indexOf(k)>=0) return;
          html += originRowHTML(g, k, originLabel(k), "Padrão", true);
        });
        customOrigins().forEach(function(o){
          if(originGroupOf(o.id)!==g || hiddenO.indexOf(o.id)>=0) return;
          html += originRowHTML(g, o.id, o.label, "Adicionada por você", true);
        });
      });
      return html;
    }

    function catPanelHTML(){
      var html = '<div class="seg" style="display:flex">'
        + '<button data-cseg="in" class="'+(catTab==="in"? "on":"")+'">Receitas</button>'
        + '<button data-cseg="out" class="'+(catTab==="out"? "on":"")+'">Despesas</button>'
        + '<button data-cseg="origens" class="'+(catTab==="origens"? "on":"")+'">Origens</button></div>';
      if(catTab==="origens"){ html += origensPanelHTML(); return html; }
      var type = catTab;
      html += '<div class="cat-group-h"><span class="t">'+typeLabel(type)+'</span><button class="cat-plus" data-catnew aria-label="Nova categoria de '+typeLabel(type)+'">+</button></div>';
      var list = effectiveCats(type);
      if(!list.length) html += '<div class="empty">Nenhuma categoria.</div>';
      list.forEach(function(c){ html += catRowHTML(type, c); });
      return html;
    }

    function refreshCatPanel(){
      var panel = document.getElementById("catPanel");
      if(!panel) return;
      panel.innerHTML = catPanelHTML();
      bindCatPanel();
    }
    function closeKebabMenus(scope){
      Array.prototype.forEach.call((scope||document).querySelectorAll(".kebab-menu"), function(m){ m.hidden = true; });
      Array.prototype.forEach.call((scope||document).querySelectorAll("[data-kebab]"), function(b){ b.setAttribute("aria-expanded","false"); });
    }
    function bindCatPanel(){
      var panel = document.getElementById("catPanel");
      if(!panel) return;
      Array.prototype.forEach.call(panel.querySelectorAll("[data-cseg]"), function(el){
        el.addEventListener("click", function(){ catTab = el.getAttribute("data-cseg"); catExpanded = null; refreshCatPanel(); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-kebab]"), function(btn){
        btn.addEventListener("click", function(){
          var wrap = btn.parentNode;
          var menu = wrap? wrap.querySelector(".kebab-menu") : null;
          var willOpen = !!(menu && menu.hidden);
          closeKebabMenus(panel);
          if(menu && willOpen){ menu.hidden = false; btn.setAttribute("aria-expanded","true"); }
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-catexp]"), function(el){
        el.addEventListener("click", function(){
          var k = el.getAttribute("data-ctype") + ":" + el.getAttribute("data-catexp");
          catExpanded = catExpanded===k? null : k;
          refreshCatPanel();
        });
      });
      var newBtn = panel.querySelector("[data-catnew]");
      if(newBtn) newBtn.addEventListener("click", function(){ catReturn = "settings"; openCatEditor(catTab, null); });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-catact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-catact"), nm = el.getAttribute("data-name"), tp = el.getAttribute("data-type");
          closeKebabMenus(panel);
          if(act==="edit"){ catReturn = "settings"; openCatEditor(tp, nm); }
          else if(act==="newsub"){ openSubEditor(tp, nm, null); }
          else if(act==="del"){ catReturn = "settings"; openCatDeleteConfirm(tp, nm); }
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-subact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-subact"), ct = el.getAttribute("data-cat"), sb = el.getAttribute("data-sub"), tp = el.getAttribute("data-type");
          closeKebabMenus(panel);
          if(act==="edit") openSubEditor(tp, ct, sb);
          else if(act==="del") openSubDeleteConfirm(tp, ct, sb);
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-subnew]"), function(el){
        el.addEventListener("click", function(){ openSubEditor(el.getAttribute("data-type"), el.getAttribute("data-subnew"), null); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-orgnew]"), function(el){
        el.addEventListener("click", function(){ openOriginEditor(el.getAttribute("data-orgnew"), null); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-orgact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-orgact"), id = el.getAttribute("data-id"), g = el.getAttribute("data-group");
          closeKebabMenus(panel);
          if(act==="edit") openOriginEditor(g, id);
          else if(act==="del") openOriginDeleteConfirm(g, id);
        });
      });
    }
    /* Tocar fora de um menu de três pontos (Categorias) fecha o menu. */
    document.addEventListener("click", function(e){
      var t = e.target;
      if(t && typeof t.closest==="function" && (t.closest("[data-kebab]") || t.closest(".kebab-menu"))) return;
      closeKebabMenus(document);
    });

    /* ---------- Escolha de ícone e cor (categoria e subcategoria) ---------- */
    var CAT_ICON_CHOICES = ["🍔","🛒","🏠","🚗","💊","🎮","📚","👕","💸","💵","📌","💼","🛠️","%","📈","🤝","🛍️","📊","🏦","📋","🎫","↩️","🎁","⭐","❤️","⚽","✈️","🐶","💡","📱","🎵","🍕","☕","🔧","💰","🎓","🚌","⛽","🎬","📦","🏷️","🎯"];
    var CAT_COLOR_CHOICES = PALETTE.concat(["#7ed957","#ffb340","#c39bff","#7cc7ff","#ffd28a","#f49be1","#4fe3c1","#8ab8ff","#ffe066","#a8e063","#c9ced6"]);
    function iconColorPickersHTML(selIcon, selColor){
      return '<div class="field"><label>Ícone</label><div class="icon-grid" id="pickIcons">'
        + CAT_ICON_CHOICES.map(function(ic){ return '<button type="button" data-pickicon="'+esc(ic)+'" class="'+(ic===selIcon? "sel":"")+'" aria-label="Ícone '+esc(ic)+'">'+ic+"</button>"; }).join("")
        + '</div></div>'
        + '<div class="field"><label>Cor do círculo</label><div class="color-grid" id="pickColors">'
        + CAT_COLOR_CHOICES.map(function(col){ return '<button type="button" data-pickcolor="'+col+'" class="'+(col===selColor? "sel":"")+'" style="background:'+col+'" aria-label="Cor '+col+'"></button>'; }).join("")
        + "</div></div>";
    }
    function bindIconColorPickers(state){
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickicon]"), function(b){
        b.addEventListener("click", function(){
          state.icon = b.getAttribute("data-pickicon");
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickicon]"), function(x){ x.classList.toggle("sel", x===b); });
        });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickcolor]"), function(b){
        b.addEventListener("click", function(){
          state.color = b.getAttribute("data-pickcolor");
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickcolor]"), function(x){ x.classList.toggle("sel", x===b); });
        });
      });
    }
    function backToCatSettings(subTab, expandKey){
      if(subTab) catTab = subTab;
      if(expandKey) catExpanded = expandKey;
      openSettings("categorias");
    }

    /* ---------- Editor de categoria ---------- */
    function openCatEditor(type, name){
      var isNew = !name;
      var c = isNew? null : catByName(type, name);
      if(!isNew && !c){ toast("Categoria não encontrada."); return; }
      var state = {
        icon: c? (typeof c.icon==="string" && c.icon.indexOf("<svg")!==0? c.icon : "🏷️") : "🏷️",
        color: c? (c.color || catColor(c.name)) : PALETTE[0]
      };
      if(CAT_ICON_CHOICES.indexOf(state.icon)<0) state.icon = "🏷️";
      var banner = isNew
        ? 'Nova categoria — grupo <b>'+typeLabel(type)+"</b>"
        : 'Editando a categoria <b>“'+esc(name)+'”</b> — grupo <b>'+typeLabel(type)+"</b>";
      openSheet(sheetHead(isNew? "Nova categoria" : "Editar categoria")
        + '<div class="ctx-banner">'+banner+"</div>"
        + '<div class="field"><label>Nome da categoria</label><input id="ceName" type="text" value="'+(isNew? "" : esc(name))+'" placeholder="Nome da categoria"></div>'
        + iconColorPickersHTML(state.icon, state.color)
        + '<div class="foot"><button class="btn ghost" id="ceCancel">Cancelar</button><button class="btn org" id="ceSave">Salvar</button></div>', true);
      bindIconColorPickers(state);
      document.getElementById("ceCancel").addEventListener("click", function(){
        if(catReturn==="detail" && catDetailCtx) openCatDetail(catDetailCtx.type, catDetailCtx.name);
        else if(catReturn==="settings") backToCatSettings(type);
        else { closeSheet(); render(); }
      });
      document.getElementById("ceSave").addEventListener("click", function(){
        var newName = fieldVal("ceName").trim();
        if(!newName){ toast("Coloque o nome da categoria."); return; }
        var list = effectiveCats(type);
        var dup = list.some(function(x){ return x.name.toLowerCase()===newName.toLowerCase() && (isNew || x.name!==name); });
        if(dup){ toast("Já existe uma categoria com esse nome em "+typeLabel(type)+"."); return; }
        if(isNew){
          var customs = type==="in"? customInCats() : customOutCats();
          customs.push({name:newName, icon:state.icon, color:state.color, subs:[]});
        } else if(!c.builtin){
          var customs2 = type==="in"? customInCats() : customOutCats();
          for(var i=0;i<customs2.length;i++){
            if(customs2[i].name===c.origName){ customs2[i].name = newName; customs2[i].icon = state.icon; customs2[i].color = state.color; break; }
          }
          if(newName!==name){
            catRenamesMap()[catKey(type, name)] = newName;
            var cmap = customSubsMap(type);
            if(cmap[name]){ cmap[newName] = cmap[name]; delete cmap[name]; }
          }
        } else {
          catMetaMap()[catKey(type, newName)] = {icon:state.icon, color:state.color};
          if(newName!==name) catRenamesMap()[catKey(type, c.origName)] = newName;
        }
        save();
        toast("Categoria “"+newName+"” de "+typeLabel(type)+" salva.");
        if(catReturn==="detail"){ catDetailCtx = {type:type, name:newName}; openCatDetail(type, newName); }
        else if(catReturn==="settings") backToCatSettings(type, type+":"+newName);
        else { closeSheet(); render(); }
      });
    }

    /* ---------- Editor de subcategoria ---------- */
    function openSubEditor(type, catName, sub){
      var isNew = !sub;
      var m = isNew? {} : subMetaFor(type, catName, sub);
      var state = { icon: m.icon || "🏷️", color: m.color || catColor(catName) };
      if(CAT_ICON_CHOICES.indexOf(state.icon)<0) state.icon = "🏷️";
      var banner = isNew
        ? 'Nova subcategoria — dentro da categoria <b>“'+esc(catName)+'”</b> · grupo <b>'+typeLabel(type)+"</b>"
        : 'Editando a subcategoria <b>“'+esc(sub)+'”</b> — dentro da categoria <b>“'+esc(catName)+'”</b> · grupo <b>'+typeLabel(type)+"</b>";
      openSheet(sheetHead(isNew? "Nova subcategoria" : "Editar subcategoria")
        + '<div class="ctx-banner">'+banner+"</div>"
        + '<div class="field"><label>Nome da subcategoria</label><input id="seName" type="text" value="'+(isNew? "" : esc(sub))+'" placeholder="Nome da subcategoria"></div>'
        + iconColorPickersHTML(state.icon, state.color)
        + '<div class="foot"><button class="btn ghost" id="seCancel">Cancelar</button><button class="btn org" id="seSave">Salvar</button></div>', true);
      bindIconColorPickers(state);
      document.getElementById("seCancel").addEventListener("click", function(){ backToCatSettings(type, type+":"+catName); });
      document.getElementById("seSave").addEventListener("click", function(){
        var newName = fieldVal("seName").trim();
        if(!newName){ toast("Coloque o nome da subcategoria."); return; }
        var c = catByName(type, catName);
        var subs = c? c.subs : [];
        var dup = subs.some(function(x){ return x.toLowerCase()===newName.toLowerCase() && (isNew || x!==sub); });
        if(dup){ toast("Já existe essa subcategoria em “"+catName+"”."); return; }
        subMetaMap()[subKey(type, catName, newName)] = {icon:state.icon, color:state.color};
        if(isNew){
          var cmap = customSubsMap(type);
          if(!Array.isArray(cmap[catName])) cmap[catName] = [];
          if(cmap[catName].indexOf(newName)<0) cmap[catName].push(newName);
        } else if(newName!==sub){
          subRenamesMap()[subKey(type, catName, sub)] = newName;
          var cmap2 = customSubsMap(type);
          if(Array.isArray(cmap2[catName])){
            var ix = cmap2[catName].indexOf(sub);
            if(ix>=0) cmap2[catName][ix] = newName;
          }
          var oldMeta = subMetaMap()[subKey(type, catName, sub)];
          if(oldMeta) delete subMetaMap()[subKey(type, catName, sub)];
        }
        save();
        toast("Subcategoria “"+newName+"” de “"+catName+"” ("+typeLabel(type)+") salva.");
        backToCatSettings(type, type+":"+catName);
      });
    }

    /* ---------- Excluir categoria / subcategoria (confirmação explícita) ---------- */
    function openCatDeleteConfirm(type, name){
      var c = catByName(type, name);
      openSheet(sheetHead("Excluir categoria")
        + '<div class="ctx-banner">Você vai excluir a categoria <b>“'+esc(name)+'”</b> do grupo <b>'+typeLabel(type)+"</b>.</div>"
        + '<p style="font-size:14.5px;line-height:1.55;color:var(--mut);margin:0 0 4px">Os lançamentos já feitos não mudam: valores e histórico continuam como estão. A categoria só some das listas e dos seletores.</p>'
        + '<div class="foot"><button class="btn ghost" id="cdCancel">Cancelar</button><button class="btn org" id="cdDel" style="background:var(--red);color:#fff">Excluir categoria</button></div>', true);
      document.getElementById("cdCancel").addEventListener("click", function(){
        if(catReturn==="detail" && catDetailCtx) openCatDetail(catDetailCtx.type, catDetailCtx.name);
        else if(catReturn==="settings") backToCatSettings(type);
        else { closeSheet(); render(); }
      });
      document.getElementById("cdDel").addEventListener("click", function(){
        if(c && !c.builtin){
          var customs = type==="in"? customInCats() : customOutCats();
          var ix = -1;
          for(var i=0;i<customs.length;i++) if(customs[i].name===c.origName) ix = i;
          if(ix>=0) customs.splice(ix,1);
          var cmap = customSubsMap(type);
          if(cmap[name]) delete cmap[name];
        } else {
          var hidden = hiddenCatsList();
          [catKey(type, name), c? catKey(type, c.origName) : null].forEach(function(k){
            if(k && hidden.indexOf(k)<0) hidden.push(k);
          });
        }
        if(catExpanded === type+":"+name) catExpanded = null;
        save();
        toast("Categoria “"+name+"” de "+typeLabel(type)+" excluída.");
        if(catReturn==="settings") backToCatSettings(type);
        else { catDetailCtx = null; closeSheet(); render(); }
      });
    }
    function openSubDeleteConfirm(type, catName, sub){
      openSheet(sheetHead("Excluir subcategoria")
        + '<div class="ctx-banner">Você vai excluir a subcategoria <b>“'+esc(sub)+'”</b> de dentro da categoria <b>“'+esc(catName)+'”</b> · grupo <b>'+typeLabel(type)+"</b>.</div>"
        + '<p style="font-size:14.5px;line-height:1.55;color:var(--mut);margin:0 0 4px">Os lançamentos já feitos não mudam: valores e histórico continuam como estão.</p>'
        + '<div class="foot"><button class="btn ghost" id="sdCancel">Cancelar</button><button class="btn org" id="sdDel" style="background:var(--red);color:#fff">Excluir subcategoria</button></div>', true);
      document.getElementById("sdCancel").addEventListener("click", function(){ backToCatSettings(type, type+":"+catName); });
      document.getElementById("sdDel").addEventListener("click", function(){
        var cmap = customSubsMap(type);
        if(Array.isArray(cmap[catName])){
          var ix = cmap[catName].indexOf(sub);
          if(ix>=0) cmap[catName].splice(ix,1);
          else { var hidden = hiddenSubsList(); var k = subKey(type, catName, sub); if(hidden.indexOf(k)<0) hidden.push(k); }
        } else {
          var hidden2 = hiddenSubsList(); var k2 = subKey(type, catName, sub);
          if(hidden2.indexOf(k2)<0) hidden2.push(k2);
        }
        var mm = subMetaMap(); if(mm[subKey(type, catName, sub)]) delete mm[subKey(type, catName, sub)];
        save();
        toast("Subcategoria “"+sub+"” de “"+catName+"” ("+typeLabel(type)+") excluída.");
        backToCatSettings(type, type+":"+catName);
      });
    }

    /* ---------- Origens: editar / excluir (confirmação explícita) ---------- */
    function originIsCustom(id){ return customOrigins().some(function(o){ return o.id===id; }); }
    function originDisplayLabel(id){
      var f = customOrigins().filter(function(o){ return o.id===id; })[0];
      return f? f.label : originLabel(id);
    }
    function openOriginEditor(group, id){
      var isNew = !id;
      var curLabel = isNew? "" : originDisplayLabel(id);
      var gLabel = LOAN_ORIGIN_GROUPS[group] || group;
      var banner = isNew
        ? 'Nova opção — grupo <b>'+gLabel+'</b> · Origens da venda'
        : 'Editando a opção <b>“'+esc(curLabel)+'”</b> — grupo <b>'+gLabel+'</b> · Origens da venda';
      openSheet(sheetHead(isNew? "Nova opção de origem" : "Editar opção de origem")
        + '<div class="ctx-banner">'+banner+"</div>"
        + '<div class="field"><label>Nome da opção</label><input id="oeName" type="text" value="'+esc(curLabel)+'" placeholder="Ex.: Camisas"></div>'
        + '<div class="foot"><button class="btn ghost" id="oeCancel">Cancelar</button><button class="btn org" id="oeSave">Salvar</button></div>', true);
      document.getElementById("oeCancel").addEventListener("click", function(){ backToCatSettings("origens"); });
      document.getElementById("oeSave").addEventListener("click", function(){
        var newName = fieldVal("oeName").trim();
        if(!newName){ toast("Coloque o nome da opção."); return; }
        if(isNew){
          var o = createCustomOrigin(newName, group);
          if(!o){ toast("Não foi possível criar a opção."); return; }
          save();
          toast("Opção “"+o.label+"” criada no grupo "+gLabel+" (Origens da venda).");
        } else if(originIsCustom(id)){
          customOrigins().forEach(function(x){ if(x.id===id) x.label = newName; });
          save();
          toast("Opção “"+newName+"” do grupo "+gLabel+" (Origens da venda) salva.");
        } else {
          if(!S.settings.originRenames || typeof S.settings.originRenames!=="object") S.settings.originRenames = {};
          S.settings.originRenames[id] = newName;
          save();
          toast("Opção “"+newName+"” do grupo "+gLabel+" (Origens da venda) salva.");
        }
        backToCatSettings("origens");
      });
    }
    function openOriginDeleteConfirm(group, id){
      var label = originDisplayLabel(id);
      var gLabel = LOAN_ORIGIN_GROUPS[group] || group;
      openSheet(sheetHead("Excluir opção de origem")
        + '<div class="ctx-banner">Você vai excluir a opção <b>“'+esc(label)+'”</b> do grupo <b>'+gLabel+'</b> · Origens da venda.</div>'
        + '<p style="font-size:14.5px;line-height:1.55;color:var(--mut);margin:0 0 4px">As vendas já registradas não mudam: elas guardam o nome da origem da época. A opção só some da lista de escolha.</p>'
        + '<div class="foot"><button class="btn ghost" id="odCancel">Cancelar</button><button class="btn org" id="odDel" style="background:var(--red);color:#fff">Excluir opção</button></div>', true);
      document.getElementById("odCancel").addEventListener("click", function(){ backToCatSettings("origens"); });
      document.getElementById("odDel").addEventListener("click", function(){
        if(originIsCustom(id)){
          S.settings.origins = customOrigins().filter(function(o){ return o.id!==id; });
        } else {
          var hidden = hiddenOriginsList();
          if(hidden.indexOf(id)<0) hidden.push(id);
        }
        save();
        toast("Opção “"+label+"” do grupo "+gLabel+" (Origens da venda) excluída.");
        backToCatSettings("origens");
      });
    }

    /* ---------- Detalhe da categoria (a partir dos gráficos) ---------- */
    function openCatDetail(type, name){
      var c = catByName(type, name);
      var mk = curMonthKey();
      var tot = catMonthTotal(type, name, mk);
      catDetailCtx = {type:type, name:name};
      var html = sheetHead("Categoria")
        + '<div style="display:flex;align-items:center;gap:13px;margin:4px 0 6px">'
        + (c? catCircleHTML(type, c) : '<span class="cat-circ" style="background:'+catColor(name)+'">'+catIcon(type, name)+"</span>")
        + '<span style="flex:1;min-width:0"><span style="display:block;font-size:19px;font-weight:800">'+esc(name)+'</span>'
        + '<span style="display:block;color:var(--mut);font-size:13.5px">Grupo '+typeLabel(type)+"</span></span></div>"
        + '<div class="kv"><span class="k">Total em '+monthName(mk)+'</span><span class="v">'+fmt(tot)+"</span></div>";
      if(c && c.subs.length){
        html += '<div class="sec-title">Subcategorias</div>';
        c.subs.forEach(function(s){
          html += '<div class="sub-block" style="padding-left:2px">'+subCircleHTML(type, name, s)+'<span class="nm">'+esc(s)+'</span><span class="vl">'+fmt(subMonthTotal(type, name, s, mk))+"</span></div>";
        });
      }
      if(c){
        html += '<div class="foot"><button class="btn ghost" id="ctClose">Fechar</button><button class="btn org" id="ctEdit">Editar categoria</button></div>'
          + '<div class="btnrow"><button class="btn red-ghost block" id="ctDel">Excluir categoria</button></div>';
      } else {
        html += '<div class="foot"><button class="btn ghost block" id="ctClose">Fechar</button></div>';
      }
      openSheet(html, true);
      document.getElementById("ctClose").addEventListener("click", function(){ catDetailCtx = null; closeSheet(); render(); });
      var ed = document.getElementById("ctEdit");
      if(ed) ed.addEventListener("click", function(){ catReturn = "detail"; openCatEditor(type, name); });
      var dl = document.getElementById("ctDel");
      if(dl) dl.addEventListener("click", function(){ catReturn = "detail"; openCatDeleteConfirm(type, name); });
    }

    /* ================= Gráficos: projeção de meses futuros =================
       Navegar para um mês FUTURO na aba Gráficos não mostra zero:
       calcula uma PROJEÇÃO daquele mês com o que se repete — os
       lançamentos com Repetição (todo dia, toda semana, todo mês,
       todo ano), as contas a pagar recorrentes (e as que vencem
       naquele mês) e a renda mensal do Perfil. É só cálculo de
       exibição: nenhum lançamento é criado e nenhum dado muda.
       Meses atuais e passados continuam só com o realizado. */
    function grafIsFuture(mk){ return mk > curMonthKey(); }
    /* Dias do mês mk em que um item com esta data e repetição cai. */
    function grafOccDays(dateStr, repeat, mk){
      if(!dateStr || !repeat || repeat==="none") return [];
      var p = mk.split("-");
      var y = parseInt(p[0],10), mo = parseInt(p[1],10);
      var dim = new Date(y, mo, 0).getDate();
      var start = dateStr;
      if(monthKey(start) > mk) return [];
      var sd = parseInt(start.split("-")[2],10) || 1;
      if(repeat==="mensal") return [Math.min(sd, dim)];
      if(repeat==="anual") return (start.split("-")[1]===p[1])? [Math.min(sd, dim)] : [];
      if(repeat==="diaria"){
        var from = (monthKey(start)===mk)? sd : 1;
        var days = [];
        for(var d=from; d<=dim; d++) days.push(d);
        return days;
      }
      if(repeat==="semanal"){
        var out = [];
        var cur = start;
        var guard = 0;
        while(monthKey(cur) <= mk && guard < 600){
          if(monthKey(cur)===mk) out.push(parseInt(cur.split("-")[2],10));
          var nd = new Date(cur+"T12:00:00"); nd.setDate(nd.getDate()+7);
          cur = nd.getFullYear()+"-"+pad(nd.getMonth()+1)+"-"+pad(nd.getDate());
          guard++;
        }
        return out;
      }
      return [];
    }
    /* Entradas e saídas projetadas do mês futuro mk: uma entrada por
       ocorrência, com tipo, categoria, valor, dia e se é recorrente. */
    function grafProjected(mk){
      var entries = [];
      var p = mk.split("-");
      var dim = new Date(parseInt(p[0],10), parseInt(p[1],10), 0).getDate();
      /* Lançamentos já marcados naquele mês (realizados ou previstos). */
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.type==="transfer") return;
        if(t.status!=="realizado" && t.status!=="previsto") return;
        entries.push({type:t.type, category:t.category||"", amount:t.amount, desc:t.desc||t.category||"", day:parseInt(t.date.split("-")[2],10)||1, recurring:!!(t.repeat && t.repeat!=="none"), repeat:t.repeat||"none"});
      });
      /* Lançamentos recorrentes de meses anteriores: projetam as
         ocorrências que caem neste mês. */
      S.txs.forEach(function(t){
        if(t.type==="transfer" || !t.repeat || t.repeat==="none") return;
        if(monthKey(t.date) >= mk) return;
        grafOccDays(t.date, t.repeat, mk).forEach(function(d){
          entries.push({type:t.type, category:t.category||"", amount:t.amount, desc:t.desc||t.category||"", day:d, recurring:true, repeat:t.repeat});
        });
      });
      /* Contas a pagar: as que vencem neste mês e as recorrentes de
         meses anteriores (pelo valor que falta pagar). */
      S.bills.forEach(function(b){
        if(b.paid) return;
        var rest = Math.round((b.amount-(b.paidAmount||0))*100)/100;
        if(rest<=0) return;
        if(monthKey(b.dueDate)===mk){
          entries.push({type:"out", category:b.category||"Outros gastos", amount:rest, desc:b.desc||b.category||"Conta a pagar", day:parseInt(b.dueDate.split("-")[2],10)||1, recurring:!!(b.repeat && b.repeat!=="none"), repeat:b.repeat||"none"});
        } else if(monthKey(b.dueDate) < mk && b.repeat && b.repeat!=="none"){
          grafOccDays(b.dueDate, b.repeat, mk).forEach(function(d){
            entries.push({type:"out", category:b.category||"Outros gastos", amount:rest, desc:b.desc||b.category||"Conta a pagar", day:d, recurring:true, repeat:b.repeat});
          });
        }
      });
      /* Renda mensal do Perfil (salário, pró-labore...): entra como
         recebimento recorrente projetado, como na aba Projeção. */
      var sal = salaryInfo();
      if(sal.net > 0){
        var hasSalTx = S.txs.some(function(t){ return t.kind==="salario" && monthKey(t.date)===mk; });
        if(!hasSalTx){
          var lbl = INCOME_TYPES[incomeType()].label;
          var sDay = Math.min(parseInt(S.settings.salaryDay,10)||30, dim);
          entries.push({type:"in", category:lbl, amount:sal.net, desc:lbl, day:sDay, recurring:true, repeat:"mensal"});
        }
      }
      var inc = 0, out = 0;
      entries.forEach(function(e){ if(e.type==="in") inc += e.amount; else if(e.type==="out") out += e.amount; });
      return {entries:entries, inc:Math.round(inc*100)/100, out:Math.round(out*100)/100};
    }
    /* Totais de um mês para a Evolução Mensal: realizado nos meses
       atuais/passados, projeção nos futuros. */
    function grafMonthTotals(m2){
      if(grafIsFuture(m2)){ var pr = grafProjected(m2); return {inc:pr.inc, out:pr.out}; }
      var inc = 0, out = 0;
      S.txs.forEach(function(t){ if(monthKey(t.date)===m2 && t.status==="realizado"){ if(t.type==="in") inc += t.amount; else if(t.type==="out") out += t.amount; } });
      return {inc:Math.round(inc*100)/100, out:Math.round(out*100)/100};
    }

    /* Onda da Evolução (Dia / Semana / Mês / Ano): duas linhas
       suaves na MESMA escala — verde para as entradas e vermelha
       para as saídas — ligando os valores de cada balde do período,
       com um ponto em cada balde e um preenchimento suave embaixo
       de cada linha, como no gráfico de referência. A onda de quem
       movimentou mais fica mais alta, então dá para comparar
       entradas x saídas de relance. Os valores são exatamente os
       dos baldes (inc/out) — nenhum dado muda. thinLabels afina os
       rótulos do eixo (primeiro, último e de 5 em 5), como antes. */
    function evoWaveSVG(buckets, maxV, thinLabels){
      var W = 640, H = 196, padX = 26, top = 18, base = 162;
      var n = buckets.length;
      function X(i){ return n<=1? W/2 : padX + (W-2*padX) * i/(n-1); }
      function Y(v){ return base - (Math.max(0,v)/maxV) * (base-top); }
      function pts(key){ return buckets.map(function(b,i){ return [X(i), Y(b[key])]; }); }
      function clampY(y){ return Math.min(base, Math.max(top-4, y)); }
      function smooth(p){
        if(p.length===1) return "M "+(p[0][0]-34).toFixed(1)+" "+p[0][1].toFixed(1)+" L "+(p[0][0]+34).toFixed(1)+" "+p[0][1].toFixed(1);
        var d = "M "+p[0][0].toFixed(1)+" "+p[0][1].toFixed(1);
        for(var i=0;i<p.length-1;i++){
          var p0 = p[Math.max(0,i-1)], p1 = p[i], p2 = p[i+1], p3 = p[Math.min(p.length-1,i+2)];
          var c1x = p1[0]+(p2[0]-p0[0])/6, c1y = clampY(p1[1]+(p2[1]-p0[1])/6);
          var c2x = p2[0]-(p3[0]-p1[0])/6, c2y = clampY(p2[1]-(p3[1]-p1[1])/6);
          d += " C "+c1x.toFixed(1)+" "+c1y.toFixed(1)+", "+c2x.toFixed(1)+" "+c2y.toFixed(1)+", "+p2[0].toFixed(1)+" "+p2[1].toFixed(1);
        }
        return d;
      }
      function area(p){
        var d = smooth(p);
        if(p.length===1) return d+" L "+(p[0][0]+34).toFixed(1)+" "+base+" L "+(p[0][0]-34).toFixed(1)+" "+base+" Z";
        return d+" L "+p[p.length-1][0].toFixed(1)+" "+base+" L "+p[0][0].toFixed(1)+" "+base+" Z";
      }
      function dots(p, color, label){
        var s = "";
        p.forEach(function(pt,i){
          s += '<circle cx="'+pt[0].toFixed(1)+'" cy="'+pt[1].toFixed(1)+'" r="4.6" style="fill:'+color+';stroke:var(--card2)" stroke-width="2"><title>'+label+": "+fmtPlain(buckets[i][label==="Entradas"? "inc":"out"])+"</title></circle>";
        });
        return s;
      }
      var pI = pts("inc"), pO = pts("out");
      var svg = '<svg class="evo-wave" viewBox="0 0 '+W+" "+H+'" role="img" aria-label="Gráfico de onda de entradas e saídas">'
        + '<line x1="'+padX+'" y1="'+base+'" x2="'+(W-padX)+'" y2="'+base+'" style="stroke:var(--line)" stroke-width="1"/>'
        + '<path d="'+area(pO)+'" style="fill:var(--red)" fill-opacity="0.13"/>'
        + '<path d="'+area(pI)+'" style="fill:var(--grn)" fill-opacity="0.13"/>'
        + '<path d="'+smooth(pO)+'" fill="none" style="stroke:var(--red)" stroke-width="2.6" stroke-linecap="round"/>'
        + '<path d="'+smooth(pI)+'" fill="none" style="stroke:var(--grn)" stroke-width="2.6" stroke-linecap="round"/>'
        + dots(pO, "var(--red)", "Saídas")
        + dots(pI, "var(--grn)", "Entradas");
      buckets.forEach(function(b,i){
        var show = !thinLabels || i===0 || i===n-1 || i%5===0;
        if(!show) return;
        svg += '<text class="wv-lbl" x="'+X(i).toFixed(1)+'" y="'+(H-6)+'" text-anchor="middle">'+esc(b.axis)+"</text>";
      });
      svg += "</svg>";
      return svg;
    }

    /* ================= View: Gráficos =================
       Tela da aba Gráficos, com os dados do app: Despesas por
       categoria (donut, sempre visível — mês anterior, atual e
       posteriores — com os números da legenda embaixo), Despesas
       por recorrência e, só no mês atual e nos já virados, Evolução
       Mensal e Evolução Diária com dados reais. No mês futuro o
       donut vira projeção e o cartão de projeção entra logo abaixo
       dele. Tocar numa categoria do
       gráfico abre a categoria (openCatDetail), de onde dá para
       editar — as cores e os ícones são os da aba Categorias das
       Configurações. */
    function viewGraficos(){
      if(!grafMonth) grafMonth = curMonthKey();
      var mk = grafMonth;
      var future = grafIsFuture(mk);
      var proj = future? grafProjected(mk) : null;
      /* Despesas do mês: no mês atual/passado, só o realizado; num
         mês futuro, a projeção (recorrentes + marcados naquele mês). */
      var expEntries = [];
      if(future){
        proj.entries.forEach(function(e){ if(e.type==="out") expEntries.push(e); });
      } else {
        S.txs.forEach(function(t){
          if(monthKey(t.date)!==mk || t.type!=="out" || t.status!=="realizado") return;
          expEntries.push({type:"out", category:t.category||"", amount:t.amount, desc:t.desc||"", day:parseInt(t.date.split("-")[2],10)||1, recurring:!!(t.repeat && t.repeat!=="none"), repeat:t.repeat||"none"});
        });
      }
      var groups = {}, total = 0;
      expEntries.forEach(function(e){
        var gn = resolveCatName("out", e.category);
        var g = groups[gn] || (groups[gn] = {total:0, subs:{}});
        g.total += e.amount; total += e.amount;
      });
      total = Math.round(total*100)/100;
      var arr = Object.keys(groups).map(function(k){ return {name:k, total:Math.round(groups[k].total*100)/100, subs:groups[k].subs}; });
      arr.sort(function(a,b){ return b.total - a.total; });
      var data = {arr:arr, total:total};
      var html = '<div class="graf-nav"><button data-gnav="-1" aria-label="Mês anterior">‹</button><span class="ttl">'+monthName(mk)+'</span><button data-gnav="1" aria-label="Próximo mês">›</button></div>';
      /* Cartão da projeção do mês futuro: totais e os itens
         recorrentes que formam o cálculo, agrupados por item.
         Ele é montado aqui, mas entra na tela DEPOIS do donut de
         Despesas por categoria: no mês futuro, primeiro o donut,
         depois o cartão de projeção. */
      var projHtml = "";
      var projWaveHtml = "";
      if(future){
        var bal = Math.round((proj.inc-proj.out)*100)/100;
        projHtml += '<div class="card"><div class="donut-head"><h2>Projeção de '+monthName(mk).split(" de ")[0]+'</h2></div>'
          + '<div class="kv"><span class="k">Recebimentos projetados</span><span class="v" style="color:var(--grn)">'+fmt(proj.inc)+'</span></div>'
          + '<div class="kv"><span class="k">Gastos projetados</span><span class="v" style="color:var(--red)">'+fmt(proj.out)+'</span></div>'
          + '<div class="kv total"><span class="k">Saldo do mês</span><span class="v" style="color:'+(bal>0? "var(--grn)" : bal<0? "var(--red)" : "var(--mut)")+'">'+fmt(bal)+'</span></div>';
        if(!proj.entries.length){
          projHtml += '<div class="empty">Nenhum gasto ou recebimento recorrente para projetar neste mês.</div>';
        } else {
          var agg = {}, aggOrder = [];
          proj.entries.forEach(function(e){
            var key = e.type+"|"+e.desc+"|"+(e.repeat||"");
            if(!agg[key]){ agg[key] = {desc:e.desc, type:e.type, repeat:e.repeat, recurring:e.recurring, total:0, count:0}; aggOrder.push(key); }
            agg[key].total += e.amount; agg[key].count += 1;
          });
          aggOrder.sort(function(a,b){ return agg[b].total - agg[a].total; });
          aggOrder.forEach(function(key){
            var a = agg[key];
            var meta = a.recurring? nrRepeatLabel(a.repeat) : "Marcado neste mês";
            if(a.recurring && a.count>1) meta += " · "+a.count+"× no mês";
            projHtml += '<div class="kv"><span class="k">'+esc(a.desc)+' <span style="color:var(--mut2);font-size:12.5px">· '+esc(meta)+'</span></span><span class="v" style="color:'+(a.type==="in"? "var(--grn)":"var(--red)")+'">'+(a.type==="in"? "+ ":"− ")+fmt(Math.round(a.total*100)/100)+'</span></div>';
          });
        }
        projHtml += '<div style="color:var(--mut);font-size:12.5px;margin-top:10px">Calculado com os gastos e recebimentos recorrentes e com o que já está marcado neste mês.</div></div>';
        /* Onda projetada do mês futuro: os MESMOS itens de
           grafProjected(mk), agrupados por dia do mês — verde para
           o que vai entrar, vermelho para o que vai sair, na mesma
           escala (evoWaveSVG), para comparar de relance se o gasto
           projetado fica abaixo ou acima do que vai entrar. É só
           leitura dos mesmos valores: nenhum dado muda. Sem nada
           projetado, a onda aparece parada no zero com os dias
           embaixo, como na Evolução. */
        var pwDim = new Date(parseInt(mk.split("-")[0],10), parseInt(mk.split("-")[1],10), 0).getDate();
        var pwBuckets = [];
        for(var pwD=1; pwD<=pwDim; pwD++) pwBuckets.push({label:"Dia "+pwD, sub:"", axis:String(pwD), inc:0, out:0});
        proj.entries.forEach(function(e){
          var pwIdx = (e.day||1)-1;
          if(pwIdx<0 || pwIdx>=pwBuckets.length) return;
          if(e.type==="in") pwBuckets[pwIdx].inc = Math.round((pwBuckets[pwIdx].inc + e.amount)*100)/100;
          else if(e.type==="out") pwBuckets[pwIdx].out = Math.round((pwBuckets[pwIdx].out + e.amount)*100)/100;
        });
        var pwMax = 1;
        pwBuckets.forEach(function(b){ pwMax = Math.max(pwMax, b.inc, b.out); });
        var pwHas = proj.inc>0 || proj.out>0;
        var pwBalColor = bal>0? "var(--grn)" : bal<0? "var(--red)" : "var(--mut)";
        projWaveHtml += '<div class="card"><h2 style="font-size:19px;margin:0">Entradas e saídas projetadas</h2>'
          + '<div class="evo-context">Projeção de '+esc(monthName(mk))+' — o que vai entrar e o que vai sair, dia a dia</div>'
          + '<div class="evo-summary">'
          + '<div class="evo-sum"><div class="sl">Vai entrar</div><div class="sv grn">'+fmt(proj.inc)+'</div></div>'
          + '<div class="evo-sum"><div class="sl">Vai sair</div><div class="sv red">'+fmt(proj.out)+'</div></div>'
          + '<div class="evo-sum"><div class="sl">Saldo</div><div class="sv" style="color:'+pwBalColor+'">'+fmt(bal)+'</div></div>'
          + '</div>'
          + '<div class="evo-chartbox">'+evoWaveSVG(pwBuckets, pwMax, true)+'</div>'
          + '<div class="evo-legend"><span class="li"><span class="dt" style="background:var(--grn)"></span>Entradas</span><span class="li"><span class="dt" style="background:var(--red)"></span>Saídas</span></div>';
        if(!pwHas){
          projWaveHtml += '<div class="evo-flat-note">Sem entradas ou saídas projetadas neste mês — a onda fica parada no zero.</div>';
        } else {
          if(bal>0) projWaveHtml += '<div class="evo-compare">Vai entrar mais do que vai sair: sobram <span style="color:var(--grn)">'+fmt(bal)+'</span> neste mês.</div>';
          else if(bal<0) projWaveHtml += '<div class="evo-compare">Vai sair mais do que vai entrar: faltam <span style="color:var(--red)">'+fmt(Math.abs(bal))+'</span> neste mês.</div>';
          else projWaveHtml += '<div class="evo-compare">O que vai entrar e o que vai sair se equilibram neste mês.</div>';
          var pwDetail = pwBuckets.filter(function(b){ return b.inc>0 || b.out>0; });
          projWaveHtml += '<div class="evo-detail"><div class="evo-dhead"><span>Dia</span><span>Entradas</span><span>Saídas</span><span>Saldo</span></div>';
          pwDetail.forEach(function(b){
            var pwBb = Math.round((b.inc-b.out)*100)/100;
            var pwBc = pwBb>0? "var(--grn)" : pwBb<0? "var(--red)" : "var(--mut)";
            projWaveHtml += '<div class="evo-drow"><span class="dl2">'+esc(b.label)+'</span><span class="dv grn">'+fmt(b.inc)+'</span><span class="dv red">'+fmt(b.out)+'</span><span class="dv" style="color:'+pwBc+'">'+fmt(pwBb)+'</span></div>';
          });
          projWaveHtml += '</div>';
        }
        projWaveHtml += '</div>';
      }
      html += '<div class="card"><div class="donut-head"><h2>'+(future? "Despesa projetada" : "Despesas por categoria")+'</h2></div>'
        + '<div class="donut-box" style="position:relative">' + donutSVG(data)
        + '<div class="donut-center" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%)">'
        + '<div class="donut-total">'+fmt(total)+'</div><div class="donut-sub">'+(future? "projeção de " : "despesas de ")+monthName(mk).split(" de ")[0]+"</div></div></div>";
      if(!arr.length){
        html += '<div class="empty">'+(future? "Nenhum gasto projetado para este mês." : "Nenhuma despesa neste mês ainda.")+'</div>';
      } else {
        html += '<div class="legend">';
        arr.forEach(function(g){
          var pc = total>0? Math.round(g.total/total*100) : 0;
          html += '<button class="leg-row" data-gcat="'+esc(g.name)+'">'
            + '<span class="dot" style="background:'+catColor(g.name)+'"></span>'
            + '<span class="nm">'+catIcon("out", g.name)+" "+esc(g.name)+'</span>'
            + '<span class="pc">'+pc+'%</span><span class="vl">'+fmt(g.total)+'</span>'
            + '<span style="color:var(--mut)">›</span></button>';
        });
        html += "</div>";
      }
      html += "</div>";
      /* No mês futuro, logo embaixo do donut de Despesa projetada
         entra a onda projetada daquele mês (o que vai entrar x o
         que vai sair, dia a dia) e depois o cartão de projeção com
         os totais e os itens — nunca em cima do donut. */
      html += projWaveHtml;
      html += projHtml;
      /* Despesas por recorrência: Fixas (Moradia), Recorrentes
         (lançamentos com Repetição) e Variáveis (o resto). */
      var rec = {"Fixas":0, "Recorrentes":0, "Variáveis":0};
      expEntries.forEach(function(e){
        if(resolveCatName("out", e.category)==="Moradia" || e.category==="Moradia") rec["Fixas"] += e.amount;
        else if(e.recurring) rec["Recorrentes"] += e.amount;
        else rec["Variáveis"] += e.amount;
      });
      var recTotal = Math.round((rec["Fixas"]+rec["Recorrentes"]+rec["Variáveis"])*100)/100;
      if(recTotal<=0){
        html += '<div class="card"><div class="donut-head"><h2>Despesas por recorrência</h2></div><div class="empty">'+(future? "Nenhum gasto projetado para este mês." : "Nenhuma despesa neste mês ainda.")+'</div></div>';
      }
      if(recTotal>0){
        var recArr = Object.keys(rec).map(function(k){ return {name:k, total:Math.round(rec[k]*100)/100, subs:{}}; }).filter(function(x){ return x.total>0; });
        var recColors = {"Fixas":"#3d9bff", "Recorrentes":"#b388ff", "Variáveis":"#ff8a65"};
        var recData = {arr:recArr, total:recTotal};
        /* Mesma rosca do donut de categorias: anel marcado, fatias
           separadas e furo bem visível no meio. */
        html += '<div class="card"><div class="donut-head"><h2>Despesas por recorrência</h2></div>'
          + '<div class="donut-box" style="position:relative">'+donutRingSVG(recData, function(name){ return recColors[name]; }, false)
          + '<div class="donut-center" style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%)">'
          + '<div class="donut-total">'+fmt(recTotal)+'</div><div class="donut-sub">no mês</div></div></div>'
          + '<div class="legend">'
          + recArr.map(function(g){
              var pc = Math.round(g.total/recTotal*100);
              return '<div class="leg-row" style="cursor:default"><span class="dot" style="background:'+recColors[g.name]+'"></span><span class="nm">'+esc(g.name)+'</span><span class="pc">'+pc+'%</span><span class="vl">'+fmt(g.total)+"</span></div>";
            }).join("")
          + "</div></div>";
      }
      /* Evolução (um cartão só, com período clicável): só aparece
         com dados REAIS — no mês atual e nos meses que já viraram
         (passados). Num mês FUTURO ela some da tela: enquanto o mês
         não vira, o que vale é a projeção (donut de projeção +
         cartão de projeção, acima). Quando o mês virar o atual, a
         evolução aparece aqui com os dados reais dele. */
      if(!future){
      /* Evolução com período clicável: Dia, Semana, Mês e Ano.
         Um cartão só — o período escolhido troca o título e o
         gráfico. Todos os períodos somam os MESMOS lançamentos
         já usados antes (nenhum dado ou valor muda): Dia = despesas
         de cada dia do mês exibido; Semana = entradas x saídas de
         cada semana desse mês; Mês = entradas x saídas dos 6 meses
         até o mês exibido; Ano = entradas x saídas dos 12 meses do
         ano do mês exibido. */
      var evoTitles = {dia:"Evolução do dia", semana:"Evolução da semana", mes:"Evolução do mês", ano:"Evolução do ano"};
      if(!evoTitles[evoPeriod]) evoPeriod = "dia";
      /* ===== Evolução organizada =====
         Primeiro os dados são separados em baldes do período
         (label = nome no detalhe, sub = complemento, axis = rótulo
         do gráfico, inc/out = entradas e saídas do balde), sempre
         dos MESMOS lançamentos e valores de antes — nenhum dado
         muda. Depois a tela monta, nesta ordem: contexto, totais
         (Entradas / Saídas / Saldo), gráfico de onda (linha verde
         = entradas, linha vermelha = saídas, ligando os baldes do
         período), legenda e o detalhe em linhas por balde. */
      var evoBuckets = [], evoDetail = null, evoContext = "";
      var evoDim = new Date(parseInt(mk.split("-")[0],10), parseInt(mk.split("-")[1],10), 0).getDate();
      if(evoPeriod==="dia"){
        /* Dia: entradas e saídas de cada dia do mês exibido. O
           gráfico COMEÇA no primeiro dia com movimento e termina
           no último dia com movimento (se o mês só teve dado a
           partir do dia 7, nada dos dias 1–6 aparece) — dias sem
           nada nas pontas só ocupavam espaço e confundiam. */
        var pdI = [], pdO = [];
        for(var d0=0; d0<evoDim; d0++){ pdI.push(0); pdO.push(0); }
        S.txs.forEach(function(t){
          if(monthKey(t.date)!==mk || t.status!=="realizado") return;
          var dd = parseInt(t.date.split("-")[2],10)||1;
          if(dd<1 || dd>evoDim) return;
          if(t.type==="in") pdI[dd-1] += t.amount;
          else if(t.type==="out") pdO[dd-1] += t.amount;
        });
        var fIx = -1, lIx = -1;
        for(var d1=0; d1<evoDim; d1++){ if(pdI[d1]>0 || pdO[d1]>0){ if(fIx<0) fIx = d1; lIx = d1; } }
        if(fIx>=0){
          for(var d2=fIx; d2<=lIx; d2++) evoBuckets.push({label:"Dia "+(d2+1), sub:"", axis:String(d2+1), inc:Math.round(pdI[d2]*100)/100, out:Math.round(pdO[d2]*100)/100});
          evoContext = (fIx===lIx? "Dia "+(fIx+1)+" de " : "De "+(fIx+1)+" a "+(lIx+1)+" de ") + monthName(mk);
        } else {
          /* Sem movimento: mantém todos os dias do mês como baldes
             no zero, para a onda aparecer parada (reta no zero) com
             os dias embaixo — em vez de sumir e ficar só o aviso. */
          for(var d3=0; d3<evoDim; d3++) evoBuckets.push({label:"Dia "+(d3+1), sub:"", axis:String(d3+1), inc:0, out:0});
          evoContext = monthName(mk);
        }
      } else if(evoPeriod==="semana"){
        /* Semana: entradas x saídas de cada semana do mês exibido
           (Sem 1 = dias 1–7, Sem 2 = 8–14, Sem 3 = 15–21,
           Sem 4 = 22–28, Sem 5 = 29 até o fim do mês). Como no Dia,
           semanas sem movimento nas pontas ficam fora. */
        var wkR = ["dias 1 a 7","dias 8 a 14","dias 15 a 21","dias 22 a 28","dias 29 a "+evoDim];
        var weeks = [{inc:0,out:0},{inc:0,out:0},{inc:0,out:0},{inc:0,out:0},{inc:0,out:0}];
        S.txs.forEach(function(t){
          if(monthKey(t.date)!==mk || t.status!=="realizado") return;
          var wd = parseInt(t.date.split("-")[2],10)||1;
          var wi = Math.min(4, Math.floor((wd-1)/7));
          if(t.type==="in") weeks[wi].inc += t.amount;
          else if(t.type==="out") weeks[wi].out += t.amount;
        });
        var wF = -1, wL = -1;
        weeks.forEach(function(w, wi){ if(w.inc>0 || w.out>0){ if(wF<0) wF = wi; wL = wi; } });
        if(wF>=0) for(var w2=wF; w2<=wL; w2++) evoBuckets.push({label:"Semana "+(w2+1), sub:wkR[w2], axis:"Sem "+(w2+1), inc:Math.round(weeks[w2].inc*100)/100, out:Math.round(weeks[w2].out*100)/100});
        else for(var w3=0; w3<5; w3++) evoBuckets.push({label:"Semana "+(w3+1), sub:wkR[w3], axis:"Sem "+(w3+1), inc:0, out:0});
        evoContext = "Semanas de "+monthName(mk);
      } else if(evoPeriod==="mes"){
        /* Mês: entradas x saídas dos 6 meses até o mês exibido. */
        var months = [];
        for(var i=5;i>=0;i--) months.push(addMonths(mk+"-01", -i).slice(0,7));
        months.forEach(function(m2){
          var tt = grafMonthTotals(m2);
          evoBuckets.push({label:monthName(m2), sub:"", axis:m2.split("-")[1]+"/"+m2.split("-")[0].slice(2), inc:tt.inc, out:tt.out});
        });
        evoContext = "Últimos 6 meses até "+monthName(mk);
      } else {
        /* Ano: entradas x saídas dos 12 meses do ano do mês
           exibido. O gráfico mostra o ano inteiro; no detalhe
           entram só os meses com movimento, para a lista ficar
           limpa. */
        var yr = mk.split("-")[0];
        var mNames = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
        var mFull = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
        for(var mi=1; mi<=12; mi++){
          var mkY = yr+"-"+pad(mi);
          var ttY = grafMonthTotals(mkY);
          evoBuckets.push({label:mFull[mi-1], sub:"", axis:mNames[mi-1], inc:ttY.inc, out:ttY.out});
        }
        evoDetail = evoBuckets.filter(function(b){ return b.inc>0 || b.out>0; });
        evoContext = "Meses de "+yr;
      }
      if(!evoDetail) evoDetail = evoBuckets;
      /* Totais do período (soma dos mesmos baldes do gráfico). */
      var totI = 0, totO = 0, maxB = 1;
      evoBuckets.forEach(function(b){ totI += b.inc; totO += b.out; maxB = Math.max(maxB, b.inc, b.out); });
      totI = Math.round(totI*100)/100; totO = Math.round(totO*100)/100;
      var totB = Math.round((totI-totO)*100)/100;
      var balColor = totB>0? "var(--grn)" : totB<0? "var(--red)" : "var(--mut)";
      var hasMove = totI>0 || totO>0;
      html += '<div class="card"><h2 style="font-size:19px;margin:0">'+esc(evoTitles[evoPeriod])+'</h2>'
        + '<div class="evo-periods" role="group" aria-label="Período da evolução">'
        + '<button data-evo="dia" class="'+(evoPeriod==="dia"? "on":"")+'">Dia</button>'
        + '<button data-evo="semana" class="'+(evoPeriod==="semana"? "on":"")+'">Semana</button>'
        + '<button data-evo="mes" class="'+(evoPeriod==="mes"? "on":"")+'">Mês</button>'
        + '<button data-evo="ano" class="'+(evoPeriod==="ano"? "on":"")+'">Ano</button>'
        + '</div>'
        + '<div class="evo-context">'+esc(evoContext)+'</div>'
        + '<div class="evo-summary">'
        + '<div class="evo-sum"><div class="sl">Entradas</div><div class="sv grn">'+fmt(totI)+'</div></div>'
        + '<div class="evo-sum"><div class="sl">Saídas</div><div class="sv red">'+fmt(totO)+'</div></div>'
        + '<div class="evo-sum"><div class="sl">Saldo</div><div class="sv" style="color:'+balColor+'">'+fmt(totB)+'</div></div>'
        + '</div>';
      if(!hasMove){
        /* Onda inerte: mesmo sem nenhum movimento, o gráfico aparece
           com as duas linhas paradas e retas no zero (todos os baldes
           valem 0, então a onda fica na base) e os rótulos do período
           embaixo — dias, semanas, meses ou ano, conforme o período.
           Nenhum dado ou valor muda: é só a leitura visual do zero. */
        html += '<div class="evo-chartbox">'
          + evoWaveSVG(evoBuckets, 1, evoPeriod==="dia" && evoBuckets.length>12)
          + '</div>'
          + '<div class="evo-legend"><span class="li"><span class="dt" style="background:var(--grn)"></span>Entradas</span><span class="li"><span class="dt" style="background:var(--red)"></span>Saídas</span></div>'
          + '<div class="evo-flat-note">Sem entradas ou saídas neste período — a onda fica parada no zero.</div>';
      } else {
        /* Gráfico de onda: a linha verde (entradas) e a vermelha
           (saídas) sobem e descem ao longo do período, na mesma
           escala dos baldes — a onda de quem movimentou mais fica
           mais alta, para comparar de relance. */
        html += '<div class="evo-chartbox">'
          + evoWaveSVG(evoBuckets, maxB, evoPeriod==="dia" && evoBuckets.length>12)
          + '</div>'
          + '<div class="evo-legend"><span class="li"><span class="dt" style="background:var(--grn)"></span>Entradas</span><span class="li"><span class="dt" style="background:var(--red)"></span>Saídas</span></div>'
          + '<div class="evo-detail"><div class="evo-dhead"><span>Período</span><span>Entradas</span><span>Saídas</span><span>Saldo</span></div>';
        evoDetail.forEach(function(b){
          var bb = Math.round((b.inc-b.out)*100)/100;
          var bc = bb>0? "var(--grn)" : bb<0? "var(--red)" : "var(--mut)";
          html += '<div class="evo-drow"><span class="dl2">'+esc(b.label)+(b.sub? "<small>"+esc(b.sub)+"</small>" : "")+'</span><span class="dv grn">'+fmt(b.inc)+'</span><span class="dv red">'+fmt(b.out)+'</span><span class="dv" style="color:'+bc+'">'+fmt(bb)+"</span></div>";
        });
        html += "</div>";
      }
      html += "</div>";
      }
      return html;
    }

    /* ================= Bindings ================= */
    function bindView(){
      var eye = document.getElementById("eyeBtn");
      if(eye) eye.addEventListener("click", function(){ S.settings.hideValues = !S.settings.hideValues; save(); render(); });
      var dc = document.getElementById("depConta");
      if(dc) dc.addEventListener("click", function(){ openDepositForm("conta"); });
      var dx = document.getElementById("depCaixinha");
      if(dx) dx.addEventListener("click", function(){ openDepositForm("caixinha"); });
      var cp = document.getElementById("caixinhaPlus");
      if(cp) cp.addEventListener("click", function(){ openDepositForm("caixinha"); });
      var vb = document.getElementById("vencBtn");
      if(vb) vb.addEventListener("click", function(){ curTab="clientes"; render(); });
      Array.prototype.forEach.call(document.querySelectorAll("[data-scope]"), function(el){
        el.addEventListener("click", function(){ donutScope = el.getAttribute("data-scope"); render(); });
      });
      /* Botão único "Previsto" do donut da Início: Realizado é o
         padrão sempre selecionado (sem botão); tocar em Previsto
         liga a visão com previstos e tocar de novo volta ao
         Realizado. */
      Array.prototype.forEach.call(document.querySelectorAll("[data-previsto-toggle]"), function(el){
        el.addEventListener("click", function(){ donutScope = donutScope==="previsto" ? "realizado" : "previsto"; render(); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-dmode]"), function(el){
        el.addEventListener("click", function(){ donutMode = el.getAttribute("data-dmode"); donutExpanded=null; render(); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-cat]"), function(el){
        el.addEventListener("click", function(){
          var c = el.getAttribute("data-cat");
          donutExpanded = donutExpanded===c? null : c; render();
        });
      });
      /* "Editar categoria" dentro da legenda expandida do gráfico:
         abre a categoria (detalhe com subcategorias) e dela dá para
         editar — a mesma categoria gerenciada na aba Categorias das
         Configurações. */
      Array.prototype.forEach.call(document.querySelectorAll("[data-catedit]"), function(el){
        el.addEventListener("click", function(ev){
          if(ev && ev.stopPropagation) ev.stopPropagation();
          openCatDetail(el.getAttribute("data-cattype"), el.getAttribute("data-catedit"));
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-tx]"), function(el){
        el.addEventListener("click", function(){ openTxDetail(el.getAttribute("data-tx")); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-client]"), function(el){
        el.addEventListener("click", function(){ openClientProfile(el.getAttribute("data-client")); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-client-edit]"), function(el){
        el.addEventListener("click", function(){ openClientEditForm(el.getAttribute("data-client-edit")); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-client-del]"), function(el){
        el.addEventListener("click", function(){ openClientDeleteConfirm(el.getAttribute("data-client-del")); });
      });
      /* Três pontos do cartão do cliente: abre/fecha o menu daquele
         cartão (Editar/Excluir) e fecha qualquer outro menu aberto.
         O clique NÃO abre o perfil — o botão do menu fica fora do
         botão do cartão justamente para os dois não se misturarem. */
      Array.prototype.forEach.call(document.querySelectorAll("[data-client-menu]"), function(btn){
        btn.addEventListener("click", function(){
          var wrap = btn.parentNode;
          var menu = wrap ? wrap.querySelector(".client-menu") : null;
          var willOpen = !!(menu && menu.hidden);
          Array.prototype.forEach.call(document.querySelectorAll(".client-menu"), function(m){ m.hidden = true; });
          Array.prototype.forEach.call(document.querySelectorAll("[data-client-menu]"), function(b){ b.setAttribute("aria-expanded", "false"); });
          if(menu && willOpen){ menu.hidden = false; btn.setAttribute("aria-expanded", "true"); }
        });
      });
      var acb = document.getElementById("addClientBtn");
      if(acb) acb.addEventListener("click", function(){ openClientForm(); });
      /* "Adicionar venda" da aba Clientes: o mesmo formulário do
         botão "Adicionar venda" do perfil do cliente — abre com o
         seletor de cliente para escolher um cliente que já existe. */
      var adb = document.getElementById("addDebtBtn");
      if(adb) adb.addEventListener("click", function(){
        if(!S.clients.length){ toast("Cadastre um cliente primeiro para adicionar uma venda."); openClientForm(); return; }
        openLoanForm();
      });
      var csi = document.getElementById("clientSearchInput");
      if(csi) csi.addEventListener("input", function(){
        clientSearch = csi.value;
        render();
        var n = document.getElementById("clientSearchInput");
        if(n){ n.focus(); try{ n.setSelectionRange(n.value.length, n.value.length); }catch(e){} }
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-paybill]"), function(el){
        el.addEventListener("click", function(){ var b = billById(el.getAttribute("data-paybill")); if(b) openPayBillSheet(b); });
      });
      var aab = document.getElementById("addAssetBtn");
      if(aab) aab.addEventListener("click", function(){ openAssetForm(); });
      Array.prototype.forEach.call(document.querySelectorAll("[data-assetgroup]"), function(el){
        el.addEventListener("click", function(){
          var g = el.getAttribute("data-assetgroup");
          assetsGroupOpen[g] = !assetsGroupOpen[g]; render();
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-assetcat]"), function(el){
        el.addEventListener("click", function(){
          var c = el.getAttribute("data-assetcat");
          assetsOpen[c] = !assetsOpen[c]; render();
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-assetitem]"), function(el){
        el.addEventListener("click", function(){ var a = assetById(el.getAttribute("data-assetitem")); if(a) openAssetForm(a); });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-cycle]"), function(el){
        el.addEventListener("click", function(){
          var body = document.getElementById("cycle-"+el.getAttribute("data-cycle"));
          if(body) body.style.display = body.style.display==="none"? "block":"none";
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-projmonth]"), function(el){
        el.addEventListener("click", function(){ openProjDetail(el.getAttribute("data-projmonth")); });
      });
      /* Prazo da Projeção: tocar num botão só troca o período exibido
         (1, 6, 9 ou 12 meses) e redesenha — nenhum dado muda. */
      Array.prototype.forEach.call(document.querySelectorAll("[data-projperiod]"), function(el){
        el.addEventListener("click", function(){ projPeriod = parseInt(el.getAttribute("data-projperiod"),10)||6; render(); });
      });
      var sg = document.getElementById("salaryGot");
      if(sg) sg.addEventListener("click", function(){
        var sp = salaryPending(); if(!sp) return;
        /* Receber a renda do Perfil (salário, pró-labore etc.) grava
           uma entrada realizada comum na Conta Corrente — o mesmo
           caminho de qualquer adição de saldo: soma no saldo, no
           extrato e nas receitas do mês, com o nome do tipo de renda
           escolhido no Perfil. */
        S.txs.push({id:uid(), type:"in", kind:"salario", desc:sp.label, amount:sp.amount, category:sp.label, subcategory:"", account:"conta", date:todayStr(), time:nowTime(), status:"realizado", created:Date.now()});
        save(); render(); toast("Recebimento de "+sp.label+" registrado na Conta Corrente.");
      });
      var sn = document.getElementById("salaryNot");
      if(sn) sn.addEventListener("click", function(){ var sp2 = salaryPending(); toast((sp2? sp2.label : "A renda")+" continua como previsto a receber."); });
      [["fPeriod","period"],["fType","type"],["fStatus","status"],["fAccount","account"]].forEach(function(pair){
        var el = document.getElementById(pair[0]);
        if(el) el.addEventListener("change", function(){ extratoFilter[pair[1]] = el.value; render(); });
      });
      /* Aba Gráficos: setas do mês e toque numa categoria do gráfico
         (abre a categoria, de onde dá para editar). */
      Array.prototype.forEach.call(document.querySelectorAll("[data-gnav]"), function(el){
        el.addEventListener("click", function(){
          grafMonth = addMonths((grafMonth || curMonthKey()) + "-01", parseInt(el.getAttribute("data-gnav"),10)).slice(0,7);
          render();
        });
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-gcat]"), function(el){
        el.addEventListener("click", function(){ openCatDetail("out", el.getAttribute("data-gcat")); });
      });
      /* Evolução: período clicável (Dia / Semana / Mês / Ano) —
         só troca o período exibido e redesenha; nenhum dado muda. */
      Array.prototype.forEach.call(document.querySelectorAll("[data-evo]"), function(el){
        el.addEventListener("click", function(){ evoPeriod = el.getAttribute("data-evo"); render(); });
      });
      var calBtn = document.getElementById("calBtn");
      if(calBtn) calBtn.addEventListener("click", function(){ openCalendarSheet(); });
      var calClear = document.getElementById("calClear");
      if(calClear) calClear.addEventListener("click", function(){ extratoCal = null; render(); });
    }

    document.getElementById("fab").addEventListener("click", openMenu);
    document.getElementById("saveBtn").addEventListener("click", saveNow);
    /* Salvar do celular (só ícone do disquete na fileira das abas):
       o primeiro toque só arma o botão e troca o disquete pela
       palavra "Salvar" dentro do mesmo círculo, sem mudar o tamanho;
       o segundo toque é que chama o mesmo saveNow de sempre.
       Sem o segundo toque em 4 segundos, ele desarma. */
    var saveTabBtn = document.getElementById("saveTabBtn");
    var saveTabTimer = null;
    var saveTabFlashTimer = null;
    function disarmSaveTab(){
      if(!saveTabBtn) return;
      saveTabBtn.classList.remove("armed");
      saveTabBtn.setAttribute("aria-expanded", "false");
      if(saveTabTimer){ clearTimeout(saveTabTimer); saveTabTimer = null; }
    }
    /* Depois de salvar, o botão volta ao disquete com um ✓ suave sobre
       o ícone (classe saved-flash), que some sozinho e devolve o botão
       ao normal. É só a confirmação visual: quem salva é o saveNow. */
    function flashSaveTabCheck(){
      if(!saveTabBtn) return;
      saveTabBtn.classList.remove("saved-flash");
      void saveTabBtn.offsetWidth; /* reinicia a animação se tocar de novo */
      saveTabBtn.classList.add("saved-flash");
      if(saveTabFlashTimer) clearTimeout(saveTabFlashTimer);
      saveTabFlashTimer = setTimeout(function(){ saveTabBtn.classList.remove("saved-flash"); }, 1250);
    }
    if(saveTabBtn) saveTabBtn.addEventListener("click", function(){
      if(!saveTabBtn.classList.contains("armed")){
        saveTabBtn.classList.add("armed");
        saveTabBtn.setAttribute("aria-expanded", "true");
        saveTabTimer = setTimeout(disarmSaveTab, 4000);
        return;
      }
      disarmSaveTab();
      saveNow();
      flashSaveTabCheck();
    });
    /* Salvamento automático continua sozinho, inclusive ao sair: ao fechar,
       trocar de app ou esconder a página, o pendente é enviado na hora. */
    window.addEventListener("pagehide", function(){ flushPendingOnExit(true); });
    window.addEventListener("beforeunload", function(){ flushPendingOnExit(true); });
    document.addEventListener("visibilitychange", function(){
      if(document.visibilityState === "hidden") flushPendingOnExit(false);
    });
    renderSaveStatus();
    document.getElementById("gearBtn").addEventListener("click", openSettings);
    document.getElementById("footPriv").addEventListener("click", openPrivacidade);
    document.getElementById("footTermos").addEventListener("click", openTermos);
    cloudInit();
    /* Quem entrou SEM "Manter conectado" e já fechou o site: o
       navegador apagou a sessão (sessionStorage) ao fechar, então a
       conta saiu — a escolha de entrada é desfeita aqui para a tela
       de login pedir o acesso de novo nesta abertura. Quem marcou
       "Manter conectado" (ou nunca entrou) não é afetado. */
    try{
      if(localStorage.getItem(LS_SESSION_ONLY_KEY) && !hasStoredAuthToken()){
        localStorage.removeItem(LS_ENTRY_KEY);
        localStorage.removeItem(LS_SESSION_ONLY_KEY);
      }
    }catch(e){}
    /* Portão de entrada: num aparelho novo (sem escolha registrada), a tela
       de entrada abre de forma SÍNCRONA, antes do primeiro render. A decisão
       lê só o localStorage e a configuração gravada no app — não espera o
       script externo do Supabase nem nenhuma resposta de rede. */
    if(!entryChoiceDone()){ openLoginSheet(); }
    render();
    /* Salvamento automático a cada 30 minutos, além do botão Salvar e
       do salvamento a cada lançamento: grava no aparelho e, estando
       logado, sobe para a nuvem (criptografado). Cada salvamento de
       verdade atualiza a hora exibida em "último salvamento" — a hora
       mostrada é sempre a do último salvamento real, automático ou
       pelo botão. Silencioso: sem aviso na tela a cada ciclo. */
    function autoSaveThirty(){
      var okAuto = false;
      try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); okAuto = true; }catch(e){}
      if(okAuto) noteLocalSaved();
      try{ saveSug(); }catch(e){}
      if(cloudUser){
        if(!sb) ensureSb();
        if(sb){
          if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; }
          uploadBackup();
        }
      }
    }
    setInterval(autoSaveThirty, 30 * 60 * 1000);
    
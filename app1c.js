    /* Grava o marcador "já tem senha de login" na conta (só o fato,
       nunca a senha) para nenhum aparelho voltar a oferecer criar. */
    /* 1.2.6: marcador 2 = senha de login REALMENTE gravada no
       Supabase Auth (updateUser com password). O marcador 1, de
       versões anteriores, só embrulhava a chave do backup e NÃO
       criava a senha de login — entrar por e-mail dizia senha
       errada. Quem tem só o 1 volta a ver a tela uma vez para
       gravar a mesma senha como senha de login. */
    function loginPasswordConfirmed(){
      var md = (cloudUser && cloudUser.user_metadata) || {};
      return Number(md.yourdc_login_pw || 0) >= 2;
    }
    function markLoginPasswordCreated(){
      if(!cloudUser) return;
      cloudUser.user_metadata = cloudUser.user_metadata || {};
      if(Number(cloudUser.user_metadata.yourdc_login_pw || 0) >= 2) return;
      cloudUser.user_metadata.yourdc_login_pw = 2;
      if(sb && ensureSb()){
        try{ sb.auth.updateUser({data: {yourdc_login_pw: 2}}).then(function(){}, function(){}); }catch(e){}
      }
    }
    var createBackupPwOpen = false;         // a página de criar senha do backup está aberta
    var createBackupPwShownSession = false; // já oferecida nesta abertura (não repetir)
    /* Oferece a página de criar senha do backup (uma vez por
       abertura) quando a pessoa entrou com o Google e ainda não tem
       senha do backup. Só oferece se nenhuma folha estiver na tela
       (não atropela o boas-vindas do Google nem outra tela). */
    function maybeOfferCreateBackupPassword(){
      if(createBackupPwShownSession) return;
      if(createBackupPwOpen) return;
      if(!cloudUser || !isGoogleAccountUser()) return;
      if(loginPasswordConfirmed()) return;
      /* 1.2.2: criação automática logo após o login Google — se outra
         tela (boas-vindas/PIN) estiver na frente, espera ela fechar
         em vez de desistir. Backup travado decide na tela dele. */
      if(backupLocked) return;
      try{
        if(pinLockActive || (overlay && overlay.classList && overlay.classList.contains("open"))){
          setTimeout(maybeOfferCreateBackupPassword, 900);
          return;
        }
      }catch(e){}
      openCreateBackupPasswordPage({locked: false});
    }
    function openCreateBackupPasswordPage(opts){
      opts = opts || {};
      if(createBackupPwOpen) return;
      /* 1.2.2: senha já criada nunca volta para a tela de criar —
         com backup travado, é só digitar a senha ou esqueci. */
      if(loginPasswordConfirmed() && !opts.replace){
        if(opts.locked) showBackupLockedSheet();
        return;
      }
      createBackupPwOpen = true;
      createBackupPwShownSession = true;
      var locked = !!opts.locked;
      openSheet(sheetHead(opts.cadastro ? "Cadastrar senha" : (opts.replace ? "Criar nova senha" : "Criar senha de login"))
        + '<div class="field"><label>Senha de login</label><input id="bpPass" type="password" autocomplete="new-password" placeholder="Crie sua senha de login"></div>'
        + '<div class="pw-rules bp-rules" aria-live="polite"><div class="pw-title">A senha precisa ter:</div><ul>'
        + '<li class="pw-rule" id="bpLen"><span class="pw-ic">✓</span>Pelo menos 8 caracteres</li>'
        + '<li class="pw-rule" id="bpUpper"><span class="pw-ic">✓</span>Pelo menos uma letra maiúscula</li>'
        + '<li class="pw-rule" id="bpLower"><span class="pw-ic">✓</span>Pelo menos uma letra minúscula</li>'
        + '</ul></div>'
        + '<div class="err-msg" id="bpErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn org block" id="bpSave" disabled>' + (opts.cadastro ? "Cadastrar senha" : "Salvar senha de login") + '</button></div>'
        + '<div class="btnrow"><button class="btn ghost block" id="bpLater">Agora não</button></div>', true);
      var passEl = document.getElementById("bpPass");
      var saveBtn = document.getElementById("bpSave");
      function refreshBpRules(){
        var c = backupPwChecks(passEl.value);
        [["bpLen", c.len], ["bpUpper", c.upper], ["bpLower", c.lower]].forEach(function(pair){
          var li = document.getElementById(pair[0]);
          if(li) li.classList.toggle("ok", !!pair[1]);
        });
        if(saveBtn) saveBtn.disabled = !backupPwValid(passEl.value);
      }
      passEl.addEventListener("input", refreshBpRules);
      refreshBpRules();
      document.getElementById("bpLater").addEventListener("click", function(){
        createBackupPwOpen = false;
        closeSheet();
        if(locked) showBackupLockedSheet({skipCadastro: true});
      });
      saveBtn.addEventListener("click", function(){
        var pass = fieldVal("bpPass");
        if(!backupPwValid(pass)){ showFieldError("bpErr", "A senha precisa ter pelo menos 8 caracteres, com uma letra maiúscula e uma minúscula."); return; }
        if(!ensureSb() || !subtleOk()){ showFieldError("bpErr", "Sem conexão agora. Tente de novo em instantes."); return; }
        showFieldError("bpErr", null);
        saveBtn.disabled = true;
        /* Embrulha a chave que já existe neste aparelho com a senha
           nova; se não houver chave aqui (backup travado), cria uma
           chave nova já embrulhada com ela — os próximos backups já
           nascem protegidos por esta senha. Nada do backup antigo é
           enviado nem apagado aqui. */
        /* 1.2.6: grava a senha como senha de LOGIN da conta
           (Supabase Auth) junto do marcador — sem isto, entrar
           por e-mail dizia "senha errada" mesmo após cadastrar. */
        sb.auth.updateUser({password: pass, data: {yourdc_login_pw: 2}}).then(function(ures){
          if(ures && ures.error) throw new Error(ures.error.message || "auth");
          if(cloudUser){ cloudUser.user_metadata = cloudUser.user_metadata || {}; cloudUser.user_metadata.yourdc_login_pw = 2; }
          authGuardSuccess();
          return getMasterKey();
        }).then(function(k){
          /* 1.3.4: backup travado e sem chave legível aqui: NÃO cria
             chave nem sobe nada — guarda a senha nova e volta à tela
             do backup, onde substituir exige confirmação expressa. */
          if(backupLocked && lockedEnvelope){
            if(k) return decryptWithKey(k, lockedEnvelope).then(function(out){
              if(out && out.state){
                backupLocked = false; lockedEnvelope = null; lockedFromRecovery = false;
                if(localDataEmpty()){ S = normalizeState(out.state); syncProfileName(); save(); }
                return wrapMasterKey(pass).then(function(){ uploadBackup(); return true; });
              }
              return false;
            });
            return false;
          }
          if(k) return wrapMasterKey(pass);
          return createMasterKey(pass);
        }).then(function(res){
          lastEnteredPassword = pass;
          createBackupPwOpen = false;
          if(backupLocked && lockedEnvelope && !res){
            recoveryNewPassword = pass;
            closeSheet();
            toast("Senha nova criada. O backup antigo continua fechado: confirme na tela se quer substituí-lo pelos dados deste aparelho.");
            showBackupLockedSheet();
            var rb = document.getElementById("lkReplaceBox");
            if(rb){ rb.style.display = ""; if(rb.scrollIntoView) rb.scrollIntoView({block:"nearest"}); }
            return;
          }
          if(!res){
            showFieldError("bpErr", "Não foi possível criar a senha agora. Tente de novo.");
            saveBtn.disabled = false;
            return;
          }
          closeSheet();
          toast(opts.replace ? "Nova senha criada. O backup abre com ela." : "Senha de login criada. O backup abre com ela em qualquer aparelho.");
          uploadBackup();
          render();
        }, function(){
          showFieldError("bpErr", "Não foi possível criar a senha agora. Tente de novo.");
          saveBtn.disabled = false;
        });
      });
    }
    /* Nova senha depois do link de recuperação do e-mail: atualiza a
       senha da MESMA conta (updateUser). Se a chave-mestra do backup
       está neste aparelho, ela é embrulhada de novo com a senha nova
       e os dados — do aparelho e da nuvem — não mudam. Se o backup
       está TRAVADO neste aparelho (aparelho novo, sem a cópia da
       chave), a senha nova sozinha NÃO abre o backup antigo: nada é
       criado nem enviado aqui — ao salvar, o app abre a tela do
       backup protegido pedindo a SENHA ANTIGA, e o backup antigo só
       é substituído se a pessoa confirmar expressamente que a
       esqueceu e aceita perdê-lo. */
    var newPassSheetOpen = false;
    function openNewPasswordSheet(){
      if(newPassSheetOpen) return;
      newPassSheetOpen = true;
      openSheet(sheetHead("Criar nova senha")
        + '<div class="verify-box"><p>Você entrou pelo link enviado para o seu e-mail.</p>'
        + '<p>Crie a <b>senha nova</b> da sua conta — é a mesma conta de sempre.</p>'
        + '<p>Se o seu backup estiver protegido e este aparelho não tiver a chave dele, a senha nova <b>não abre</b> esse backup: depois de salvar, o app vai pedir a sua <b>senha antiga</b> para abri-lo. Sem a senha antiga, o backup antigo não pode ser aberto.</p></div>'
        + '<div class="pw-grid"><div class="field"><label>Nova senha</label><input id="npPass" type="password" autocomplete="new-password" placeholder="Crie a nova senha"></div>'
        + '<div class="pw-rules" aria-live="polite"><div class="pw-title">A senha precisa ter:</div><ul>'
        + '<li class="pw-rule" id="npLen"><span class="pw-ic">✓</span>Pelo menos 8 caracteres</li>'
        + '<li class="pw-rule" id="npLetter"><span class="pw-ic">✓</span>Pelo menos uma letra</li>'
        + '<li class="pw-rule" id="npUpper"><span class="pw-ic">✓</span>Pelo menos uma letra maiúscula</li>'
        + '<li class="pw-rule" id="npNum"><span class="pw-ic">✓</span>Pelo menos um número</li>'
        + '</ul></div></div>'
        + '<div class="field"><label>Confirmar nova senha</label><input id="npPass2" type="password" autocomplete="new-password" placeholder="Digite a nova senha de novo"></div>'
        + '<div class="err-msg" id="npErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn org block" id="npSave">Salvar nova senha</button></div>');
      var passEl = document.getElementById("npPass");
      function refreshNpRules(){
        var c = pwChecks(passEl.value);
        [["npLen", c.len], ["npLetter", c.letter], ["npUpper", c.upper], ["npNum", c.num]].forEach(function(pair){
          var li = document.getElementById(pair[0]);
          if(li) li.classList.toggle("ok", !!pair[1]);
        });
      }
      passEl.addEventListener("input", refreshNpRules);
      refreshNpRules();
      document.getElementById("npSave").addEventListener("click", function(){
        var pass = fieldVal("npPass");
        var pass2 = fieldVal("npPass2");
        if(!pwValid(pass)){ showFieldError("npErr", "Senha inválida: ela precisa de pelo menos 8 caracteres, com letras e números, incluindo pelo menos uma letra maiúscula."); return; }
        if(pass !== pass2){ showFieldError("npErr", "As senhas não são iguais. Digite a mesma senha nos dois campos."); return; }
        if(!ensureSb()){ showFieldError("npErr", "Sem conexão agora. Tente de novo em instantes."); return; }
        showFieldError("npErr", null);
        sb.auth.updateUser({password: pass, data: {yourdc_login_pw: 2}}).then(function(res){
          if(res && res.error){ showFieldError("npErr", translateAuthErr(res.error.message)); return; }
          lastEnteredPassword = pass;
          /* Guarda a senha nova para o desbloqueio que pode vir logo
             depois: se o backup travado só aparecer na tela após este
             salvamento (a busca na nuvem ainda estava a caminho), a
             tela dele usa esta senha para embrulhar a chave de novo
             depois que a senha antiga abrir o backup. */
          if(lockedFromRecovery) recoveryNewPassword = pass;
          newPassSheetOpen = false;
          closeSheet();
          /* Com a chave no aparelho: embrulha de novo com a senha nova
             e sobe o mesmo backup — aí sim conta e dados continuam os
             mesmos. Com o backup TRAVADO neste aparelho: NÃO cria
             chave nova e NÃO sobe nada (subir o estado local apagaria
             o backup da nuvem, que só a senha antiga abre). O backup
             continua travado e a tela dele abre pedindo a senha
             ANTIGA; a substituição só existe lá dentro, com a
             confirmação expressa da pessoa. */
          getMasterKey().then(function(k){
            if(backupLocked && lockedEnvelope){
              recoveryNewPassword = pass;
              toast("Senha atualizada. Seu backup continua protegido pela senha antiga: digite ela para abrir — nada foi apagado nem enviado.");
              render();
              showBackupLockedSheet();
              return;
            }
            if(k){
              recoveryNewPassword = "";
              lockedFromRecovery = false;
              wrapMasterKey(pass).then(function(){ uploadBackup(); });
              toast("Senha atualizada. Sua conta e seus dados continuam os mesmos.");
              render();
              return;
            }
            toast("Senha atualizada.");
            render();
          });
        }, function(){ showFieldError("npErr", "Não foi possível conectar. Tente de novo."); });
      });
    }
    function cloudSignOut(opts){
      opts = opts || {};
      var uid = cloudUser ? cloudUser.id : null;
      if(sb){ try{ sb.auth.signOut(); }catch(e){} }
      cloudUser = null; resetCloudSyncState();
      backupLocked = false; lockedEnvelope = null; lastEnteredPassword = "";
      recoveryNewPassword = ""; lockedFromRecovery = false;
      /* 0.96 (V2): sair remove a cópia da chave-mestra deste aparelho —
         a próxima pessoa no aparelho não abre o backup sem a senha. */
      removeDeviceKeyRec(uid);
      /* Sair por escolha própria não é "sessão que acabou": limpa o
         marcador de sessão só-desta-visita para a tela de entrada não
         reaparecer na próxima abertura por causa desta saída. */
      try{ localStorage.removeItem(LS_SESSION_ONLY_KEY); }catch(e){}
      renderSaveStatus();
      if(opts.silent) return;
      toast("Você saiu da conta. Os dados continuam neste aparelho.");
      openSettings("conta");
    }
    /* Sair e apagar os dados DESTE aparelho (0.97, V11): para aparelho
       compartilhado/familiar — a próxima pessoa não vê nada de quem
       saiu. Antes de apagar, o app envia o backup desta conta (como
       na troca de conta): o backup na nuvem NÃO é apagado e, ao entrar
       de novo, os dados voltam dele. Diferente do "Apagar todos os
       dados", que apaga o backup junto. */
    function signOutAndWipeDevice(){
      if(!cloudUser) return;
      var email = cloudUser.email || "";
      openSheet(sheetHead("Sair")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Sair da conta <b>'+esc(email)+'</b>? Os dados não ficam na tela deste aparelho.</p>'
        + '<p style="font-size:14px;line-height:1.55;color:var(--mut);margin:0">O backup na nuvem <b>não</b> é apagado.</p>'
        + '<div class="foot"><button class="btn ghost" id="sowBack">Voltar</button><button class="btn red-ghost" id="sowGo">Sair</button></div>');
      document.getElementById("sowBack").addEventListener("click", function(){ openSettings("conta"); });
      document.getElementById("sowGo").addEventListener("click", function(){
        var goBtn = document.getElementById("sowGo");
        if(goBtn){ goBtn.disabled = true; goBtn.textContent = "Saindo…"; }
        function finishSignOutWipe(){
          cloudSignOut({silent: true});
          S = blankState();
          clearAllLocalData();
          try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
          curTab = "inicio";
          renderSaveStatus();
          render();
          toast("Você saiu.");
          openLoginSheet();
        }
        /* Envia o backup da conta atual antes de sair; se a rede
           demorar demais, a saída continua mesmo assim (o backup
           automático já sobe a cada salvamento). */
        var uploaded = Promise.resolve(uploadBackup());
        var timeout = new Promise(function(res){ setTimeout(res, 6000); });
        Promise.race([uploaded, timeout]).then(finishSignOutWipe, finishSignOutWipe);
      });
    }
    /* Trocar de conta (Configurações → Conta e backup): sai da conta
       atual e abre a entrada para OUTRA conta no mesmo aparelho —
       pensado para um familiar que usa o mesmo aparelho. Antes de
       sair, os dados atuais são enviados para o backup DESTA conta:
       eles ficam salvos na conta dela, não são apagados. Depois o
       aparelho é zerado (estado em branco) para a outra conta entrar
       limpa: ao entrar, o app baixa o backup DELA e carrega os dados
       dela (onCloudSignedIn restaura quando o aparelho está vazio) —
       sem misturar com os dados de quem saiu. */
    function swapAccountFlow(){
      if(!cloudUser) return;
      var email = cloudUser.email || "";
      openSheet(sheetHead("Trocar de conta")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Você vai sair da conta <b>'+esc(email)+'</b> e entrar com outra conta neste aparelho.</p>'
        + '<p style="font-size:14px;line-height:1.55;color:var(--mut);margin:0">Antes de trocar, o app envia os dados atuais para o backup desta conta — eles ficam salvos nela, nada é apagado. Ao entrar com a outra conta, o app carrega os dados dela.</p>'
        + '<div class="foot"><button class="btn ghost" id="swapBack">Voltar</button><button class="btn blu" id="swapGo">Trocar de conta</button></div>');
      document.getElementById("swapBack").addEventListener("click", function(){ openSettings("conta"); });
      document.getElementById("swapGo").addEventListener("click", function(){
        var goBtn = document.getElementById("swapGo");
        if(goBtn){ goBtn.disabled = true; goBtn.textContent = "Trocando…"; }
        function finishSwap(){
          var uid = cloudUser ? cloudUser.id : null;
          if(sb){ try{ sb.auth.signOut(); }catch(e){} }
          cloudUser = null; resetCloudSyncState();
          backupLocked = false; lockedEnvelope = null; lastEnteredPassword = "";
          recoveryNewPassword = ""; lockedFromRecovery = false;
          /* 0.96 (V2): a chave-mestra da conta que sai não fica no disco. */
          removeDeviceKeyRec(uid);
          try{ localStorage.removeItem(LS_SESSION_ONLY_KEY); }catch(e){}
          S = blankState();
          persistLocal();
          curTab = "inicio";
          renderSaveStatus();
          render();
          toast("Você saiu da conta. Entre com a outra conta.");
          openLoginSheet();
        }
        /* Envia o backup da conta atual antes de sair; se a rede
           demorar demais, a troca continua mesmo assim (o backup
           automático já sobe a cada salvamento). */
        var uploaded = Promise.resolve(uploadBackup());
        var timeout = new Promise(function(res){ setTimeout(res, 6000); });
        Promise.race([uploaded, timeout]).then(finishSwap, finishSwap);
      });
    }

    /* Excluir conta (0.82, Configurações → Conta e backup): para quem
       não quer mais usar o app. Separada do "Apagar todos os dados",
       que só limpa os dados e mantém a conta. A confirmação é digitar
       o próprio e-mail: só apaga se for IGUAL ao e-mail da conta
       (sem contar maiúscula/minúscula nem espaços nas pontas); se for
       diferente, mostra erro e não apaga nada. Ao excluir: chama a
       Edge Function delete-auth-user (0.99, V16), que apaga no servidor
       as sugestões, o backup E o registro do usuário no Supabase Auth,
       nesta ordem; só depois do OK do servidor o app limpa todos os
       dados do aparelho, sai da conta e volta para a tela de entrada.
       Se a função falhar e o Auth continuar vivo, NADA é apagado e a
       pessoa pode tentar de novo. Nunca apaga dado de outro usuário
       nem toca no MY CD. */
    /* ---- Exclusão do registro Auth via Edge Function (0.99, V16) ----
       A service_role NUNCA entra no app: quem apaga o Auth é a Edge
       Function delete-auth-user, no servidor. O app só envia o token
       da sessão (JWT) e o e-mail digitado na confirmação. A identidade
       é o JWT — nenhum `user_id` é enviado (a função ignoraria mesmo).
       Ordem no servidor: sugestões → backup → Auth por último.
       Devolução de requestDeleteAuth: "deleted" (pode limpar o aparelho
       e sair), "retry" (a função respondeu que não apagou — nada foi
       apagado, mostrar erro e deixar tentar de novo) ou "unconfirmed"
       (sem resposta do servidor e sem conseguir confirmar o que
       aconteceu — nada foi apagado, mostrar erro e deixar tentar). */
    var EDGE_DELETE_AUTH_URL = SUPABASE_URL + "/functions/v1/delete-auth-user";
    function callDeleteAuthUser(accessToken, email){
      return fetch(EDGE_DELETE_AUTH_URL, {
        method: "POST",
        headers: {
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": "Bearer " + accessToken,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({email: email})
      }).then(function(res){
        return res.json().catch(function(){ return null; }).then(function(body){
          return {http: res.status, body: body};
        });
      });
    }
    /* A sessão morreu no servidor? Só conta o NÃO do servidor ao token
       (HTTP 401/403 ao validar a sessão): é o sinal de que o usuário
       não existe mais — a exclusão aconteceu e a resposta se perdeu.
       "Auth session missing!" (400, falha local, sem HTTP) NÃO conta:
       sessão só expirada/ausente não prova que o Auth sumiu. Erro de
       rede também não conta (devolve false → "unconfirmed"). */
    function authSessionGone(){
      if(!sb) return Promise.resolve(false);
      try{
        return Promise.resolve(sb.auth.getUser()).then(function(res){
          if(res && res.data && res.data.user) return false;
          var e = (res && res.error) || null;
          if(!e) return true;
          var st = e.status || 0;
          return st === 401 || st === 403;
        }, function(){ return false; });
      }catch(e){ return Promise.resolve(false); }
    }
    function requestDeleteAuth(accessToken, email){
      return callDeleteAuthUser(accessToken, email).then(function(out){
        var body = (out && out.body) || null;
        if(body && body.ok) return "deleted";
        var partial = (body && body.partial) || {};
        /* Auth apagado mas resposta de falha (só acontece se a função
           responder parcial com authDeleted): a sessão está morta e não
           dá para repetir — os dados já tinham sumido antes do Auth. */
        if(partial.authDeleted) return "deleted";
        return "retry";
      }, function(){
        return authSessionGone().then(function(gone){
          return gone ? "deleted" : "unconfirmed";
        }, function(){ return "unconfirmed"; });
      });
    }
    function deleteAccountFlow(){
      if(!cloudUser) return;
      var email = String(cloudUser.email || "");
      openSheet(sheetHead("Excluir conta")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Isso apaga <b>o backup na nuvem, as sugestões enviadas e todos os dados</b> deste app e sai da conta. Não dá para desfazer.</p>'
        + '<p style="font-size:14px;line-height:1.55;color:var(--mut);margin:0">Isso apaga também o seu cadastro de login: depois, não dá mais para entrar com este e-mail — seria preciso criar outra conta. O que some são seus dados, o backup, as sugestões e o cadastro. Para confirmar, digite o e-mail da conta: <b>'+esc(email)+'</b></p>'
        + '<div class="field" style="margin-top:12px"><label>Seu e-mail</label><input id="delEmail" type="email" inputmode="email" autocomplete="off" placeholder="Digite o e-mail da conta"></div>'
        + '<p id="delErr" style="display:none;font-size:14px;color:var(--red);margin:8px 0 0"></p>'
        + '<div class="foot"><button class="btn ghost" id="delBack">Voltar</button><button class="btn red-ghost sm" id="delGo">Excluir conta</button></div>');
      document.getElementById("delBack").addEventListener("click", function(){ openSettings("conta"); });
      document.getElementById("delGo").addEventListener("click", function(){
        var typed = String(((document.getElementById("delEmail")||{}).value) || "").trim().toLowerCase();
        var errEl = document.getElementById("delErr");
        if(typed !== email.trim().toLowerCase()){
          if(errEl){ errEl.style.display = "block"; errEl.textContent = "O e-mail digitado não é igual ao e-mail da conta. Nada foi apagado."; }
          return;
        }
        var goBtn = document.getElementById("delGo");
        if(goBtn){ goBtn.disabled = true; goBtn.textContent = "Excluindo…"; }
        function showDelErr(msg){
          if(errEl){ errEl.style.display = "block"; errEl.textContent = msg; }
          if(goBtn){ goBtn.disabled = false; goBtn.textContent = "Excluir conta"; }
        }
        function finishDelete(){
          /* 0.99 (V16): a limpeza local só acontece AGORA, depois que o
             servidor confirmou a exclusão. Na 0.97 o aparelho era limpo
             ANTES do delete na nuvem, e se a nuvem falhasse o usuário
             via "Conta excluída." com tudo ainda existindo. A ordem
             aqui é: estado em branco + limpar o aparelho (a cópia da
             chave-mestra sai do disco junto — 0.96, V2) + trava "nuvem
             apagada" com o uid antigo (0.85) + sair + tela de entrada. */
          S = blankState();
          clearAllLocalData();
          try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
          var uid = cloudUser ? cloudUser.id : null;
          markCloudWiped(uid); // 0.85: se entrar de novo, nenhum backup vazio é recriado
          removeDeviceKeyRec(uid);
          if(sb){ try{ sb.auth.signOut(); }catch(e){} }
          cloudUser = null; resetCloudSyncState();
          backupLocked = false; lockedEnvelope = null; lastEnteredPassword = "";
          recoveryNewPassword = ""; lockedFromRecovery = false;
          try{ localStorage.removeItem(LS_SESSION_ONLY_KEY); }catch(e){}
          curTab = "inicio"; renderSaveStatus(); render();
          toast("Conta excluída.");
          openLoginSheet();
        }
        /* 0.86: resolve a sessão antes de decidir — sem isso, excluir
           a conta antes da sessão restaurar pulava o delete da nuvem
           e a próxima entrada restaurava tudo. */
        resolveCloudUser().then(function(user){
          if(!user || !ensureSb()){
            showDelErr("Sua sessão expirou. Entre de novo e repita a exclusão. Nada foi apagado.");
            return;
          }
          try{ if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; } }catch(e){}
          cloudPending = false;
          var token = null;
          function afterToken(){
            if(!token) token = getCloudAccessToken();
            if(!token){
              showDelErr("Não foi possível confirmar sua sessão. Entre de novo e repita a exclusão. Nada foi apagado.");
              return;
            }
            /* 0.99 (V16): a Edge Function apaga sugestões + backup +
               Auth, nesta ordem, no servidor. O app NÃO apaga mais nada
               na nuvem neste fluxo — deleteCloudBackup() e
               deleteMySuggestions() ficam só para o "Apagar todos os
               dados" e viram código morto aqui (ver Hunk 5). */
            requestDeleteAuth(token, email).then(function(decision){
              if(decision === "deleted"){ finishDelete(); return; }
              if(decision === "unconfirmed"){
                showDelErr("Não foi possível confirmar a exclusão. Nada foi apagado — tente de novo.");
                return;
              }
              showDelErr("Não foi possível excluir a conta agora. Nada foi apagado — tente de novo.");
            });
          }
          try{
            Promise.resolve(sb.auth.getSession()).then(function(res){
              var sess = (res && res.data) ? res.data.session : null;
              token = sess ? sess.access_token : null;
              afterToken();
            }, function(){ afterToken(); });
          }catch(e){ afterToken(); }
        }, function(){
          showDelErr("Sua sessão expirou. Entre de novo e repita a exclusão. Nada foi apagado.");
        });
      });
    }

    /* ---- Sugestões: fila local + envio para a nuvem ---- */
    var sugList = [];
    try{ sugList = JSON.parse(localStorage.getItem(LS_SUG_KEY)) || []; }catch(e){ sugList = []; }
    if(!Array.isArray(sugList)) sugList = [];
    function saveSug(){ try{ localStorage.setItem(LS_SUG_KEY, JSON.stringify(sugList)); }catch(e){} }
    function flushSugestoes(){
      if(!sb || !cloudUser) return;
      var pending = sugList.filter(function(x){ return !x.sent; });
      if(!pending.length) return;
      var rows = pending.map(function(x){
        return {user_id: cloudUser.id, email: cloudUser.email || "", texto: x.text, created_at: x.createdAt};
      });
      try{
        sb.from("sugestoes").insert(rows).then(function(res){
          if(res && !res.error){
            pending.forEach(function(x){ x.sent = true; });
            saveSug();
          }
        }, function(){});
      }catch(e){}
    }
    function fetchCloudSugestoes(){
      if(!sb || !cloudUser) return;
      try{
        sb.from("sugestoes").select("texto, created_at").eq("user_id", cloudUser.id)
          .order("created_at", {ascending: true}).then(function(res){
            if(!res || res.error || !Array.isArray(res.data)) return;
            var changed = false;
            res.data.forEach(function(r){
              var exists = sugList.some(function(x){ return x.text === r.texto && x.createdAt === r.created_at; });
              if(!exists){ sugList.push({id: uid(), text: r.texto, createdAt: r.created_at, sent: true}); changed = true; }
            });
            if(changed){
              sugList.sort(function(a, b){ return a.createdAt < b.createdAt ? 1 : -1; });
              saveSug();
            }
          }, function(){});
      }catch(e){}
    }

    /* ================= Utils ================= */
    function uid(){ try{ if(window.crypto && crypto.randomUUID) return crypto.randomUUID(); }catch(e){} return Date.now().toString(36) + Math.random().toString(36).slice(2,10); }
    function pad(n){ return (n<10?"0":"")+n; }
    function todayStr(){ var d=new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
    /* ============ Data confirmada pelo servidor (0.97, V9) ============
       Juros de empréstimo e rendimento da caixinha são DINHEIRO: não
       podem ser decididos só pelo relógio do aparelho (adiantar a
       data fabricava juros/rendimento, sem volta). A data que vale
       para CREDITAR vem do servidor (cabeçalho Date de qualquer
       resposta do Supabase): sem conexão, o crédito NÃO acontece —
       fica adiado, não inventado. Regras:
       - com data do servidor desta abertura, credita até ela;
       - sem ela (offline), credita só até a ÚLTIMA data confirmada
         guardada (o resto adia para quando voltar a conexão);
       - sem nenhuma data confirmada, não credita nada;
       - a data confirmada é monotônica: nunca volta (se o servidor
         disser uma data anterior à última confirmada, vale a última).
       Só o CRÉDITO usa esta data: datas de lançamentos novos, telas
       e vencimentos continuam usando o relógio do aparelho, como
       sempre — o que muda é só o que entra de dinheiro automático. */
    var LS_DATE_KEY = "yourdc-date-confirmed-v1";
    var serverNowOffsetMs = null;   // Date do servidor - Date.now(), desta abertura
    var serverDateFetchDone = false;
    function readConfirmedDate(){
      try{ var m = JSON.parse(localStorage.getItem(LS_DATE_KEY) || "null"); if(m && m.date) return m; }catch(e){}
      return null;
    }
    function writeConfirmedDate(isoDate){
      try{ localStorage.setItem(LS_DATE_KEY, JSON.stringify({date: isoDate, at: new Date().toISOString()})); }catch(e){}
    }
    function nowMs(){ return serverNowOffsetMs !== null ? Date.now() + serverNowOffsetMs : Date.now(); }
    /* Data de hoje para CREDITAR juros/rendimento, ou null quando não
       há data confirmada (não creditar — adiar). */
    function creditTodayStr(){
      var iso;
      if(serverNowOffsetMs !== null){
        var d = new Date(Date.now() + serverNowOffsetMs);
        iso = d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
      } else {
        var c = readConfirmedDate();
        if(!c) return null;
        return c.date;
      }
      var prev = readConfirmedDate();
      if(prev && prev.date > iso) return prev.date;
      return iso;
    }
    function creditMonthKey(){
      var t = creditTodayStr();
      return t ? t.slice(0,7) : null;
    }
    function dateCreditDeferred(){ return creditTodayStr() === null; }
    function needsCreditDate(){
      if(S.loans.some(function(l){ return l.status==="aberto" && (l.rate||0)>0; })) return true;
      if(parseVal(S.settings.caixinhaRate)>0 && balances().caixinha>0) return true;
      return false;
    }
    /* Busca a hora do servidor (cabeçalho Date da resposta). Não
       precisa de login nem de token: qualquer resposta do Supabase
       traz a data. Ao confirmar, credita o que estava adiado. Se a
       busca falhar (offline), tenta de novo no próximo login ou
       salvamento — nunca trava a data como "nunca confirmada". */
    var serverDateFetchInFlight = false;
    function fetchServerTime(){
      if(serverDateFetchDone || serverDateFetchInFlight) return;
      if(!cloudConfigPresent() || typeof fetch === "undefined") return;
      serverDateFetchInFlight = true;
      try{
        fetch(SUPABASE_URL + "/rest/v1/", {method: "GET", cache: "no-store"}).then(function(res){
          serverDateFetchInFlight = false;
          var dh = null;
          try{ dh = res && res.headers && res.headers.get ? res.headers.get("date") : null; }catch(e){}
          if(!dh) return;
          var srv = new Date(dh);
          if(isNaN(srv.getTime())) return;
          serverDateFetchDone = true;
          serverNowOffsetMs = srv.getTime() - Date.now();
          var iso = srv.getFullYear()+"-"+pad(srv.getMonth()+1)+"-"+pad(srv.getDate());
          var prev = readConfirmedDate();
          if(!prev || iso > prev.date) writeConfirmedDate(iso);
          /* A data chegou: credita agora o que estava adiado. */
          if(!pinLockActive){ refreshAllLoans(); if(applyCaixinhaYield()) save(); render(); }
        }, function(){ serverDateFetchInFlight = false; });
      }catch(e){ serverDateFetchInFlight = false; }
    }
    function nowTime(){ var d=new Date(); return pad(d.getHours())+":"+pad(d.getMinutes()); }
    function fmt(v){
      if(S.settings.hideValues) return "R$ ••••";
      return "R$ " + Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2, maximumFractionDigits:2});
    }
    function fmtPlain(v){
      /* 0.99.3: o olho pequeno ao lado do saldo oculta TODOS os
         valores exibidos, não só o saldo — fmtPlain era a brecha. */
      if(S.settings.hideValues) return "R$ ••••";
      return "R$ " + Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2, maximumFractionDigits:2});
    }
    function parseVal(str){
      if(str==null) return 0;
      str = String(str).replace(/[^\d.,-]/g,"").trim();
      if(!str) return 0;
      if(str.indexOf(",")>=0) str = str.replace(/\./g,"").replace(",",".");
      var n = parseFloat(str); return isNaN(n)?0:Math.round(n*100)/100;
    }
    /* Valor em dinheiro, do jeito que dinheiro se escreve: milhar com
       ponto e SEMPRE duas casas de centavos (ex.: 1.800,50). É o
       formato de exibição dos campos de valor e da máscara abaixo —
       o parseVal de sempre lê esse formato de volta sem perda. */
    function fmtMoneyInput(v){
      return Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2, maximumFractionDigits:2});
    }
    /* Máscara de dinheiro dos campos de valor: a pessoa digita o valor
       e o campo se escreve sozinho como dinheiro — ponto de milhar e
       vírgula com duas casas de centavos, na hora: digitar 15000 vira
       "15.000,00". Os dígitos formam os reais; tocando na vírgula, os
       próximos dois dígitos são os centavos (15000,50 → "15.000,50").
       Apagar desfaz na ordem inversa (centavos, vírgula, reais).
       Vale para todo campo de valor (placeholder "0,00") de qualquer
       folha aberta, mais o campo de pagar conta (pVal). Porcentagens
       (juros, IR da caixinha), quantidades e o dia NÃO são dinheiro e
       ficam fora da máscara. O valor gravado continua o mesmo número
       de sempre: o parseVal lê o texto formatado de volta. */
    function bindMoneyMasks(){
      var els = sheetEl.querySelectorAll('input[placeholder="0,00"], #pVal');
      Array.prototype.forEach.call(els, function(el){
        if(el._moneyMask) return;
        el._moneyMask = true;
        var st = {int:"", cents:"", comma:false};
        function render(){
          if(!st.int && !st.comma){ el.value = ""; return; }
          var iv = st.int? parseInt(st.int,10) : 0;
          var cs = st.comma? (st.cents+"00").slice(0,2) : "00";
          el.value = iv.toLocaleString("pt-BR") + "," + cs;
        }
        function notify(){
          el._mvSync = true;
          try{ el.dispatchEvent(new Event("input",{bubbles:true})); }catch(e){}
          el._mvSync = false;
        }
        function setFromNumber(v){
          var n = Math.round(Number(v||0)*100)/100;
          var ii = Math.floor(n);
          var cc = Math.round((n-ii)*100);
          st.int = ii>0? String(ii) : "";
          st.cents = cc>0? (cc<10? "0"+cc : String(cc)) : "";
          st.comma = cc>0;
          render();
        }
        if(el.value) setFromNumber(parseVal(el.value));
        el.addEventListener("beforeinput", function(e){
          var it = e.inputType || "";
          if(it.indexOf("insert")===0){
            if(e.data==null) return; /* colar/arrastar: o evento input resolve */
            e.preventDefault();
            if(el.selectionStart!==el.selectionEnd){ st.int=""; st.cents=""; st.comma=false; }
            for(var k=0;k<e.data.length;k++){
              var ch = e.data.charAt(k);
              if(ch>="0" && ch<="9"){
                if(st.comma){ if(st.cents.length<2) st.cents += ch; }
                else st.int = (st.int + ch).replace(/^0+(?=\d)/,"");
              } else if((ch==="," || ch===".") && !st.comma){ st.comma = true; }
            }
            render(); notify();
          } else if(it.indexOf("delete")===0){
            e.preventDefault();
            if(el.selectionStart!==el.selectionEnd){ st.int=""; st.cents=""; st.comma=false; }
            else if(st.cents) st.cents = st.cents.slice(0,-1);
            else if(st.comma) st.comma = false;
            else st.int = st.int.slice(0,-1);
            render(); notify();
          }
        });
        el.addEventListener("input", function(){
          if(el._mvSync) return;
          /* Caminho de reserva (colar, arrastar, teclados sem
             beforeinput): relê o texto cru como reais + centavos
             depois da vírgula e reescreve formatado. */
          var raw = el.value;
          if(!raw){ st.int=""; st.cents=""; st.comma=false; return; }
          var hasComma = raw.indexOf(",")>=0;
          var parts = raw.split(",");
          st.int = (parts[0]||"").replace(/\D/g,"").replace(/^0+(?=\d)/,"");
          st.cents = hasComma? parts.slice(1).join("").replace(/\D/g,"").slice(0,2) : "";
          st.comma = hasComma;
          el._mvSync = true; render(); el._mvSync = false;
        });
      });
    }
    function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
    function dstr(iso){ if(!iso) return ""; var p=iso.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
    /* 0.91: lê uma data digitada como dd/mm/aaaa e devolve ISO
       (aaaa-mm-dd) — ou "" quando inválida (dia/mês fora do alcance
       ou data inexistente, ex.: 31/02). Usado pelo Vencimento do
       formulário de venda/empréstimo, que é texto digitável. */
    function parseDateBR(s){
      if(!s) return "";
      var m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if(!m) return "";
      var d = parseInt(m[1],10), mo = parseInt(m[2],10), y = parseInt(m[3],10);
      if(mo<1 || mo>12 || d<1 || d>31) return "";
      var dt = new Date(y, mo-1, d);
      if(dt.getFullYear()!==y || dt.getMonth()!==mo-1 || dt.getDate()!==d) return "";
      return y+"-"+pad(mo)+"-"+pad(d);
    }
    function monthKey(iso){ return (iso||"").slice(0,7); }
    function curMonthKey(){ var d=new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1); }
    function monthName(iso){
      var names=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
      var p=(iso||curMonthKey()).split("-"); return names[parseInt(p[1],10)-1]+" de "+p[0];
    }
    function addMonths(iso, n){
      var p=iso.split("-"); var d=new Date(parseInt(p[0],10), parseInt(p[1],10)-1+n, 1);
      var day=Math.min(parseInt(p[2],10), new Date(d.getFullYear(), d.getMonth()+1, 0).getDate());
      return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(day);
    }
    function fullMonthsBetween(a, b){ // full monthly cycles from a to b (b>=a)
      if(b<=a) return 0;
      var n=0; var cur=a;
      while(addMonths(cur,1) <= b){ cur=addMonths(cur,1); n++; if(n>600) break; }
      return n;
    }
    function catIcon(type, name){
      var list = type==="in"? allInCats() : allOutCats();
      var lookup = resolveCatName(type, name);
      var def = "📌";
      for(var i=0;i<list.length;i++) if(list[i].name===lookup) def = list[i].icon;
      return thIcon("cats", lookup, def);
    }
    function catColor(name){
      var all = allOutCats().concat(allInCats()); var idx=0;
      var lookup = resolveCatName("in", name);
      if(allOutCats().some(function(c){ return c.name===resolveCatName("out", name); })) lookup = resolveCatName("out", name);
      for(var i=0;i<all.length;i++){ if(all[i].name===lookup){ idx=i; if(all[i].color) return all[i].color; break; } }
      var h=0; for(var j=0;j<name.length;j++) h=(h*31+name.charCodeAt(j))%997;
      return PALETTE[(idx+h)%PALETTE.length];
    }
    function toast(msg){
      var t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show");
      clearTimeout(t._h); t._h=setTimeout(function(){ t.classList.remove("show"); },2400);
    }

    /* ================= Dados do cliente: CPF, telefone, nascimento ================= */
    function digitsOnly(s){ return String(s==null?"":s).replace(/\D/g,""); }
    function isValidCPF(str){
      var d = digitsOnly(str);
      if(d.length!==11) return false;
      if(/^(\d)\1{10}$/.test(d)) return false; // 000.000.000-00, 111.111.111-11 etc.
      var sum = 0, i, dv;
      for(i=0;i<9;i++) sum += parseInt(d.charAt(i),10)*(10-i);
      dv = (sum*10)%11; if(dv===10) dv = 0;
      if(dv !== parseInt(d.charAt(9),10)) return false;
      sum = 0;
      for(i=0;i<10;i++) sum += parseInt(d.charAt(i),10)*(11-i);
      dv = (sum*10)%11; if(dv===10) dv = 0;
      return dv === parseInt(d.charAt(10),10);
    }
    function formatCPF(str){
      var d = digitsOnly(str);
      if(d.length!==11) return String(str||"");
      return d.slice(0,3)+"."+d.slice(3,6)+"."+d.slice(6,9)+"-"+d.slice(9,11);
    }
    function phoneDigits(str){
      var d = digitsOnly(str);
      if(d.indexOf("55")===0 && (d.length===12 || d.length===13)) d = d.slice(2); // código do país
      return d;
    }
    /* DDDs válidos no Brasil (ANATEL): 67 códigos. O resto (20, 23,
       25, 26, 30, 36, 40, 50, 52, 56, 60, 70, 72, 76, 78, 80, 90…)
       não existe e era aceito antes (0.97, V17). */
    var DDD_VALIDOS = [11,12,13,14,15,16,17,18,19,21,22,24,27,28,31,32,33,34,35,37,38,41,42,43,44,45,46,47,48,49,51,53,54,55,61,62,63,64,65,66,67,68,69,71,73,74,75,77,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99];
    function isValidPhoneBR(str){
      var d = phoneDigits(str);
      if(d.length!==10 && d.length!==11) return false;
      var ddd = parseInt(d.slice(0,2),10);
      if(DDD_VALIDOS.indexOf(ddd) < 0) return false;
      if(d.length===11) return d.charAt(2)==="9"; // celular: 9 dígitos começando com 9
      return d.charAt(2)!=="9"; // fixo: 8 dígitos, não começa com 9 (celular sem o 9 não passa como fixo)
    }
    function formatPhoneBR(str){
      var d = phoneDigits(str);
      if(d.length===11) return "("+d.slice(0,2)+") "+d.slice(2,7)+"-"+d.slice(7,11);
      if(d.length===10) return "("+d.slice(0,2)+") "+d.slice(2,6)+"-"+d.slice(6,10);
      return String(str||"");
    }
    function isValidBirthDate(iso){
      if(!iso) return true;
      var p = String(iso).split("-");
      if(p.length!==3) return false;
      var y = parseInt(p[0],10), m = parseInt(p[1],10), d = parseInt(p[2],10);
      if(isNaN(y)||isNaN(m)||isNaN(d)) return false;
      var dt = new Date(y, m-1, d);
      if(dt.getFullYear()!==y || dt.getMonth()!==m-1 || dt.getDate()!==d) return false; // data real do calendário
      var now = new Date(); var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if(dt > today) return false; // não pode ser no futuro
      var min = new Date(today.getFullYear()-120, today.getMonth(), today.getDate());
      if(dt < min) return false; // no máximo 120 anos atrás
      return true;
    }
    /* Taxa de juros mensal válida (0.97, V17): 0 a 100%/mês. Negativa
       vira 0; acima de 100 vira 100. Taxa absurda (ex.: 10.000%/mês)
       capitalizava normalmente antes. */
    var LOAN_RATE_MAX = 100;
    function clampRate(v){
      v = parseVal(v);
      if(!(v>0)) return 0;
      if(v>LOAN_RATE_MAX) return LOAN_RATE_MAX;
      return v;
    }
    // Retorna a mensagem de erro do primeiro campo inválido, ou null se tudo ok. Campo vazio é sempre ok (opcional).
    function validateClientData(cpf, phone, dob){
      if(String(cpf||"").trim() && !isValidCPF(cpf)) return "CPF inválido. Confira os 11 dígitos e tente de novo.";
      if(String(phone||"").trim() && !isValidPhoneBR(phone)) return "Telefone inválido. Use DDD + número, ex.: (11) 99999-9999.";
      if(String(dob||"").trim() && !isValidBirthDate(dob)) return "Data de nascimento inválida. Confira a data e tente de novo.";
      return null;
    }
    /* Duplicidade no cadastro: outro cliente já com o mesmo CPF ou o
       mesmo telefone (comparando só os dígitos, sem formatação). */
    function clientByCpf(cpf, exceptId){
      var d = digitsOnly(cpf);
      if(d.length!==11) return null;
      var f = S.clients.filter(function(c){ return c.id!==exceptId && digitsOnly(c.cpf)===d; });
      return f.length? f[0] : null;
    }
    function clientByPhone(phone, exceptId){
      var d = phoneDigits(phone);
      if(!d) return null;
      var f = S.clients.filter(function(c){ return c.id!==exceptId && phoneDigits(c.phone)===d; });
      return f.length? f[0] : null;
    }
    function showFieldError(id, msg){
      var el = document.getElementById(id);
      if(!el) return;
      if(msg){ el.textContent = msg; el.style.display = "block"; }
      else { el.textContent = ""; el.style.display = "none"; }
    }
    function bindClientFieldFormat(cpfId, phoneId){
      var cpfEl = document.getElementById(cpfId);
      if(cpfEl) cpfEl.addEventListener("blur", function(){ if(cpfEl.value.trim()) cpfEl.value = formatCPF(cpfEl.value); });
      var phEl = document.getElementById(phoneId);
      if(phEl) phEl.addEventListener("blur", function(){ if(phEl.value.trim()) phEl.value = formatPhoneBR(phEl.value); });
    }

    /* ================= Balances ================= */
    function balances(){
      var b={conta:0, dinheiro:0, caixinha:0};
      var hojeB = todayStr();
      S.txs.forEach(function(t){
        if(t.status!=="realizado") return;
        /* Reanalise 20/12/2026: lancamento realizado com data FUTURA
           (recorrencia agendada) ainda nao e saldo de hoje — entra
           na projecao/grafico do mes dele, nao no disponivel. */
        if(t.date > hojeB) return;
        if(t.type==="in") b[t.account]+=t.amount;
        else if(t.type==="out") b[t.account]-=t.amount;
        else if(t.type==="transfer"){ b[t.account]-=t.amount; b[t.toAccount]+=t.amount; }
      });
      Object.keys(b).forEach(function(k){ b[k]=Math.round(b[k]*100)/100; });
      return b;
    }
    /* Banco da conta corrente: a pessoa escolhe o banco dela nas
       Configurações e o nome da conta corrente passa a mostrar o
       banco ("Banco Inter - Conta Corrente"). Sem banco escolhido,
       continua só "Conta Corrente". É só o nome de exibição — a
       conta continua sendo a mesma (id "conta") e nenhum saldo,
       lançamento ou valor muda. */
    var BANKS = ["Banco Inter","Nubank","Caixa Econômica Federal","Banco do Brasil","Bradesco","Itaú","Santander","C6 Bank","BTG Pactual","PagBank","Mercado Pago","PicPay","Sicredi","Sicoob","Banco Pan","Agibank","Neon","Banco Original","Next","Safra","Outro banco"];
    function bankName(){ return (S.settings && S.settings.bankName)? String(S.settings.bankName) : ""; }
    function contaLabel(){ var b = bankName(); return b? b+" - Conta Corrente" : "Conta Corrente"; }
    function accName(id){
      if(id==="conta") return esc(contaLabel());
      for(var i=0;i<ACCOUNTS.length;i++) if(ACCOUNTS[i].id===id) return esc(ACCOUNTS[i].name);
      return esc(id);
    }
    /* Conta de onde o dinheiro do empréstimo saiu: nas dívidas novas ela
       fica gravada na própria dívida (fromAccount); nas antigas, vale a
       conta do lançamento de saída (loan_out) ligado a ela. É só leitura
       — nenhum dado existente é alterado. */
    function loanOutAccount(loan){
      if(!loan) return null;
      if(loan.fromAccount) return loan.fromAccount;
      var acc = null;
      S.txs.forEach(function(t){ if(t.kind==="loan_out" && t.loanId===loan.id) acc = t.account; });
      return acc;
    }
    /* Origem no formulário da dívida: pode ser dinheiro emprestado, que
       sai de uma das três contas (com o saldo atual de cada uma), ou uma
       dívida que NÃO é dinheiro emprestado — serviço prestado, venda
       fiado ou outra origem — caso em que nenhum dinheiro sai de conta
       nenhuma: não nasce lançamento de saída e nenhum saldo muda.
       Exceção: a venda À VISTA (botão "À vista" nos grupos Vendas e
       Serviços) não fica como dívida aberta — o valor entra na hora
       pela forma de pagamento que a pessoa escolhe (Pix ou Dinheiro)
       e a venda já nasce quitada (ver openLoanForm). As origens
       antigas "venda" (Venda à vista) e "fiado" (A prazo) continuam
       valendo para os registros já salvos; no formulário novo elas
       não aparecem mais no seletor de Vendas — quem decide à vista
       ou a prazo são os botões, e a origem genérica do grupo é
       "venda_geral" (Venda). */
    var LOAN_ORIGINS_NOCASH = {
      servico:"Prestação de serviço",
      manutencao:"Manutenção",
      frete:"Frete",
      venda_geral:"Venda",
      camisas:"Camisas",
      saias:"Saias",
      produto:"Produto",
      perfumaria:"Perfumaria",
      vestuario:"Vestuário",
      venda:"Venda à vista",
      fiado:"A prazo",
      aluguel:"Aluguel",
      mensalidade:"Mensalidade",
      comissao:"Comissão",
      reembolso:"Reembolso",
      rateio:"Despesa dividida",
      outra:"Outra origem"
    };
    function isAccountId(id){ return ACCOUNTS.some(function(a){ return a.id===id; }); }
    /* Origens personalizadas: criadas pela própria pessoa ali mesmo,
       no cadastro do cliente ou na dívida (ex.: quem tem loja de
       roupa escolhe o grupo Vendas e cria "Camisas", "Saias"...),
       guardadas na lista de origens da pessoa (settings.origins:
       [{id, label, group}]) e oferecidas na mesma lista das origens
       prontas. Elas nascem e são escolhidas no próprio formulário e
       são gerenciadas (editar/excluir) na aba Categorias das
       Configurações, junto com as categorias. Criar, editar ou
       excluir uma origem não muda nenhum dado ou valor: dívidas e
       clientes guardam o nome da origem (originLabel) e continuam
       mostrando ele. */
    function customOrigins(){
      if(!S.settings) return [];
      if(!Array.isArray(S.settings.origins)) S.settings.origins = [];
      return S.settings.origins;
    }
    function createCustomOrigin(label, group){
      label = String(label||"").trim();
      if(!label) return null;
      var norm = label.toLowerCase();
      for(var k in LOAN_ORIGINS_NOCASH){ if(LOAN_ORIGINS_NOCASH[k].toLowerCase()===norm) return {id:k, label:LOAN_ORIGINS_NOCASH[k]}; }
      var ex = customOrigins().filter(function(o){ return String(o.label||"").toLowerCase()===norm; })[0];
      if(ex) return ex;
      var o = {id:"c_"+uid(), label:label, group: LOAN_ORIGIN_GROUPS[group]? group : "outros"};
      customOrigins().push(o);
      return o;
    }
    function originLabel(id){
      if(!id) return "";
      /* Renomeações feitas na aba Categorias das Configurações valem
         na exibição; a dívida guarda também o nome da época
         (originLabel) para nunca ficar sem nome. */
      var ren = (S.settings && S.settings.originRenames) || {};
      if(ren[id]) return ren[id];
      if(LOAN_ORIGINS_NOCASH[id]) return LOAN_ORIGINS_NOCASH[id];
      var f = customOrigins().filter(function(o){ return o.id===id; })[0];
      return f? f.label : "";
    }
    function hiddenOriginsList(){ if(!S.settings) return []; if(!Array.isArray(S.settings.hiddenOrigins)) S.settings.hiddenOrigins = []; return S.settings.hiddenOrigins; }
    function isOriginId(id){ return isAccountId(id) || !!originLabel(id); }
    /* Grupos do seletor de origem: a pessoa escolhe primeiro o grupo e
       só então aparecem as opções daquele grupo — nesta ordem: Vendas,
       Serviços, Outras origens e Empréstimo por último (as três contas),
       porque o principal do app é vender e prestar serviço, não
       emprestar. As personalizadas moram no grupo em que foram criadas. */
    var LOAN_ORIGIN_GROUPS = {vendas:"Vendas", servicos:"Serviços", outros:"Outras origens", emprestimo:"Empréstimo"};
    var ORIGIN_GROUP_OF = {servico:"servicos", manutencao:"servicos", frete:"servicos", venda_geral:"vendas", camisas:"vendas", saias:"vendas", produto:"vendas", perfumaria:"vendas", vestuario:"vendas", venda:"vendas", fiado:"vendas",
      aluguel:"outros", mensalidade:"outros", comissao:"outros", reembolso:"outros", rateio:"outros", outra:"outros"};
    function originGroupOf(id){
      if(isAccountId(id)) return "emprestimo";
      if(ORIGIN_GROUP_OF[id]) return ORIGIN_GROUP_OF[id];
      var f = customOrigins().filter(function(o){ return o.id===id; })[0];
      if(f) return LOAN_ORIGIN_GROUPS[f.group]? f.group : "outros";
      return "emprestimo";
    }
    function loanOriginGroupOptions(selGroup){
      return Object.keys(LOAN_ORIGIN_GROUPS).map(function(g){
        return '<option value="'+g+'"'+(selGroup===g?" selected":"")+">"+LOAN_ORIGIN_GROUPS[g]+"</option>";
      }).join("");
    }
    /* Opções de UM grupo. Nos grupos sem dinheiro, a última opção é
       "＋ Criar nova origem…": a origem criada entra neste grupo.
       No grupo Vendas, "Venda à vista" e "A prazo" NÃO entram no
       seletor: à vista ou a prazo se escolhe direto nos botões do
       formulário (como em Serviços), então o seletor de Vendas fica
       com a origem genérica "Venda", as personalizadas e o criar. */
    function loanOriginSubOptions(group, sel){
      if(group==="emprestimo"){
        var b = balances();
        return ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(sel===a.id?" selected":"")+">"+oi(accIcon(a.id))+accName(a.id)+" ("+fmtPlain(b[a.id])+")</option>"; }).join("");
      }
      var hiddenO = (S.settings && S.settings.hiddenOrigins) || [];
      var html = Object.keys(LOAN_ORIGINS_NOCASH).filter(function(k){ return ORIGIN_GROUP_OF[k]===group && hiddenO.indexOf(k)<0 && !(group==="vendas" && (k==="venda"||k==="fiado")); })
        .map(function(k){ return '<option value="'+k+'"'+(sel===k?" selected":"")+">"+esc(originLabel(k))+"</option>"; }).join("");
      html += customOrigins().filter(function(o){ return originGroupOf(o.id)===group && hiddenO.indexOf(o.id)<0; })
        .map(function(o){ return '<option value="'+o.id+'"'+(sel===o.id?" selected":"")+">"+esc(o.label)+"</option>"; }).join("");
      html += '<option value="__new__">＋ Criar nova origem…</option>';
      return html;
    }
    /* Campo de origem completo, em dois níveis: o seletor de grupo e,
       abaixo dele, o seletor com as opções daquele grupo (que muda ao
       trocar o grupo), mais o criador inline — escolhendo "＋ Criar
       nova origem…", aparece o campo para digitar o nome; ao adicionar,
       a origem fica salva na lista da pessoa, no grupo atual, e já
       fica selecionada. É aqui, no próprio formulário, que a pessoa
       discrimina a origem (ex.: no grupo Vendas, cria "Camisas" ou
       "Saias"). Usado no Adicionar venda —
       grupos e lista são os mesmos nos dois. (No Adicionar cliente
       não há seletor de origem: é só o cadastro.)
       No grupo Empréstimo, o rótulo vira "De onde saiu o dinheiro",
       porque ali a escolha é a conta de onde o dinheiro sai. */
    function originFieldHTML(selectId, sel, label){
      var grp = originGroupOf(sel);
      return '<div class="field"><label id="'+selectId+'Label">'+label+'</label>'
        + '<select id="'+selectId+'Group" aria-label="Grupo da origem">'+loanOriginGroupOptions(grp)+'</select>'
        + '<select id="'+selectId+'" style="margin-top:10px">'+loanOriginSubOptions(grp, sel)+'</select>'
        + '<div id="'+selectId+'New" style="display:none;margin-top:10px"><div style="display:flex;gap:10px">'
        + '<input id="'+selectId+'NewInput" type="text" placeholder="Nome da nova origem — ex.: Camisas" style="flex:1;min-width:0">'
        + '<button type="button" class="btn org" id="'+selectId+'NewBtn" style="flex:0 0 auto">Adicionar</button>'
        + "</div></div></div>";
    }
    function bindOriginField(selectId, onChange){
      var sel = document.getElementById(selectId); if(!sel) return;
      var grpSel = document.getElementById(selectId+"Group");
      var wrap = document.getElementById(selectId+"New");
      var input = document.getElementById(selectId+"NewInput");
      var btn = document.getElementById(selectId+"NewBtn");
      var lbl = document.getElementById(selectId+"Label");
      var lblDefault = lbl? lbl.textContent : "";
      function curGroup(){ return grpSel? grpSel.value : originGroupOf(sel.value); }
      /* No grupo Empréstimo, a escolha é a conta de onde o dinheiro
         sai na hora — o rótulo diz isso com todas as letras. Nos
         outros grupos, volta o rótulo original do formulário. */
      function syncLabel(){
        if(!lbl) return;
        lbl.textContent = curGroup()==="emprestimo" ? "De onde saiu o dinheiro" : lblDefault;
      }
      syncLabel();
      if(grpSel) grpSel.addEventListener("change", function(){
        sel.innerHTML = loanOriginSubOptions(curGroup(), null);
        if(wrap) wrap.style.display = "none";
        syncLabel();
        if(onChange) onChange();
      });
      sel.addEventListener("change", function(){
        if(sel.value==="__new__"){ if(wrap) wrap.style.display="block"; if(input) input.focus(); }
        else if(wrap) wrap.style.display="none";
        if(onChange) onChange();
      });
      if(btn) btn.addEventListener("click", function(){
        var label = input? input.value.trim() : "";
        if(!label){ toast("Digite o nome da nova origem."); return; }
        var o = createCustomOrigin(label, curGroup());
        save();
        if(grpSel && !isAccountId(o.id)) grpSel.value = originGroupOf(o.id);
        syncLabel();
        sel.innerHTML = loanOriginSubOptions(originGroupOf(o.id), o.id);
        sel.value = o.id;
        if(wrap) wrap.style.display="none";
        if(input) input.value = "";
        toast("Origem criada: "+o.label);
        if(onChange) onChange();
      });
    }
    /* Texto da origem de uma dívida, para o perfil do cliente: nas
       origens sem dinheiro, "Origem: Prestação de serviço" (e equivalentes,
       prontas ou personalizadas); nas de dinheiro, "Saiu de <conta>",
       como nas dívidas antigas. */
    function loanOriginText(loan){
      if(!loan) return "";
      var lb = loan.origin? (originLabel(loan.origin) || loan.originLabel || "") : "";
      if(lb) return "Origem: "+lb;
      var acc = loanOutAccount(loan);
      return acc? "Saiu de "+accName(acc) : "";
    }
    /* Destino no recebimento: nomeado pela forma de pagamento — Pix cai
       na Conta Corrente, dinheiro em espécie vai para Dinheiro, e a
       Caixinha continua sendo uma conta de destino possível. */
    function accOptionsReceive(sel){
      var labels = {conta:"Pix · "+contaLabel(), dinheiro:"Dinheiro em mãos", caixinha:"Caixinha"};
      return ACCOUNTS.map(function(a){ return '<option value="'+a.id+'"'+(sel===a.id?" selected":"")+">"+oi(accIcon(a.id))+(labels[a.id]||accName(a.id))+"</option>"; }).join("");
    }
    /* Forma de pagamento das vendas e serviços À VISTA: só Pix ou
       Dinheiro — Pix entra na Conta Corrente e Dinheiro entra em
       Dinheiro (em mãos). Sem Caixinha aqui: à vista é dinheiro que
       acabou de entrar, não reserva. */
    function accOptionsPixDinheiro(sel){
      var labels = {conta:"Pix · Conta Corrente", dinheiro:"Dinheiro · Dinheiro em mãos"};
      return ["conta","dinheiro"].map(function(id){ return '<option value="'+id+'"'+(sel===id?" selected":"")+">"+oi(accIcon(id))+labels[id]+"</option>"; }).join("");
    }

    /* ================= Loans ================= */
    function refreshLoan(loan){
      if(loan.status!=="aberto") return loan;
      var rate = loan.rate||0;
      if(rate>0){
        /* 0.97 (V9): os ciclos são contados até a data CONFIRMADA
           pelo servidor — sem ela, não credita (adia), em vez de
           confiar no relógio do aparelho. */
        var ct = creditTodayStr();
        if(!ct) return loan;
        var cycles = fullMonthsBetween(loan.cycleStart, ct);
        for(var i=0;i<cycles;i++){
          var base = loan.principal + loan.accrued;
          loan.accrued = Math.round((loan.accrued + base*rate/100)*100)/100;
          loan.cycleStart = addMonths(loan.cycleStart,1);
        }
      }
      return loan;
    }
    function refreshAllLoans(){ S.loans.forEach(refreshLoan); }

    /* ================= Rendimento automático da caixinha =================
       Crédito mensal automático do rendimento da CAIXINHA — e só dela.
       Usa exatamente a taxa (% ao mês) e o IR configurados na aba Perfil
       das Configurações (settings.caixinhaRate / caixinhaIR): o
       rendimento do mês é aquela taxa sobre o saldo da caixinha, menos
       o IR. O crédito entra como lançamento realizado na conta
       "caixinha" (kind "caixinha_rend"), então soma no saldo, aparece
       no extrato como rendimento e alimenta os gráficos, igual a
       qualquer outra entrada.
       Uma vez por mês, sem duplicar: settings.caixinhaRendLast guarda o
       último mês processado ("AAAA-MM") e cada lançamento de rendimento
       também carrega o seu rendMonth — os dois são conferidos antes de
       creditar. Se a taxa estiver vazia ou zero, nada é creditado (e os
       meses com a taxa desligada não são creditados depois, se ela
       voltar). Saldo da caixinha zero → nada a creditar naquele mês.
       Na primeira vez, credita só o mês atual: nenhum mês anterior ao
       recurso é creditado retroativamente. Se o app ficar meses sem
       abrir, os meses vencidos são creditados em sequência, cada um
       sobre o saldo já com o rendimento do anterior (juros sobre juros).
       IMPORTANTE: isto é exclusivo da caixinha. Ações e os demais
       ativos da aba Ativos NÃO recebem este rendimento — eles seguem
       só com preço, quantidade e a lógica própria deles. */
    function nextMonthKey(mk){
      var p = mk.split("-");
      var d = new Date(parseInt(p[0],10), parseInt(p[1],10), 1);
      return d.getFullYear()+"-"+pad(d.getMonth()+1);
    }
    function caixinhaYieldMonthDone(mk){
      return S.txs.some(function(t){ return t.kind==="caixinha_rend" && t.rendMonth===mk; });
    }
    /* Rendimento FUTURO da caixinha para a Projeção: quanto o saldo
       da caixinha vai render num mês futuro (saldo × taxa × (1 − IR)),
       com juros sobre juros — o saldo projetado carrega o rendimento
       dos meses anteriores. O mês atual devolve 0: o rendimento dele
       já foi creditado de verdade (applyCaixinhaYield) e não pode
       entrar duas vezes. Taxa vazia ou zero → 0 (nunca inventa
       rendimento). 1.3.12: Projeção e gráfico mostram este valor à
       parte (caixinhaYield), fora das entradas e do saldo disponível
       projetado — o rendimento fica na caixinha, reserva separada. */
    function caixinhaYieldForMonth(mk){
      var rate = parseVal(S.settings.caixinhaRate);
      var ir = parseVal(S.settings.caixinhaIR);
      if(!(rate>0)) return 0;
      var bal = balances().caixinha;
      if(!(bal>0)) return 0;
      var cur = curMonthKey();
      if(mk<=cur) return 0;
      var m = cur, guard = 0;
      while(m<mk && guard<120){
        var nm = nextMonthKey(m);
        if(nm===mk) break;
        bal = Math.round((bal + bal*rate/100*(1-ir/100))*100)/100;
        m = nm; guard++;
      }
      return Math.round(bal*rate/100*(1-ir/100)*100)/100;
    }
    /* Credita o rendimento do mês mk na caixinha. Devolve true quando o
       mês está fechado (creditado agora ou já creditado antes). */
    function creditCaixinhaYieldFor(mk){
      if(caixinhaYieldMonthDone(mk)) return true;
      var rate = parseVal(S.settings.caixinhaRate);
      var ir = parseVal(S.settings.caixinhaIR);
      var bal = balances().caixinha;
      if(bal<=0) return false;
      var bruto = bal*rate/100;
      var liq = Math.round(bruto*(1-ir/100)*100)/100;
      if(liq<=0) return false;
      S.txs.push({id:uid(), type:"in", kind:"caixinha_rend", desc:"Rendimento da caixinha",
        amount:liq, category:"Rendimentos", subcategory:"Caixinha", account:"caixinha",
        date: mk===creditMonthKey()? (creditTodayStr()||todayStr()) : mk+"-01", time:nowTime(), status:"realizado",
        rendMonth:mk, created:Date.now()});
      return true;
    }
    function applyCaixinhaYield(){
      /* 0.97 (V9): o mês que vale é o da data CONFIRMADA pelo
         servidor — sem ela, o rendimento fica adiado. */
      var mk = creditMonthKey();
      if(!mk) return false;
      var last = S.settings.caixinhaRendLast || "";
      if(!(parseVal(S.settings.caixinhaRate)>0)){
        /* Taxa vazia ou zero: nada é creditado. Se o crédito já rodou
           antes, os meses com a taxa desligada são apenas fechados no
           controle, para não virarem crédito retroativo depois. */
        if(last && last<mk){ S.settings.caixinhaRendLast = mk; return true; }
        return false;
      }
      var changed = false;
      if(!last){
        /* Primeira vez: só o mês atual, sem retroativo. Se ainda não
           há saldo, o controle fica aberto e tenta de novo na próxima
           abertura deste mesmo mês. */
        if(creditCaixinhaYieldFor(mk)){ S.settings.caixinhaRendLast = mk; changed = true; }
        return changed;
      }
      if(last>=mk) return false;
      var cur = last, guard = 0;
      while(cur<mk && guard<600){
        cur = nextMonthKey(cur);
        var done = creditCaixinhaYieldFor(cur);
        /* Meses passados fecham de qualquer jeito; o mês atual só
           fecha quando o crédito cai (ou já caiu), para um depósito
           feito ainda neste mês poder render neste mês. */
        if(cur<mk || done){
          if(S.settings.caixinhaRendLast!==cur){ S.settings.caixinhaRendLast = cur; changed = true; }
        }
        guard++;
      }
      return changed;
    }
    function loanTotal(loan){ return Math.round((loan.principal+loan.accrued)*100)/100; }
    /* 1.3.12: quanto ainda falta receber de uma dívida de parcela
       única. O recebimento REALIZADO já abateu principal/juros da
       dívida (openReceiveSheet), então loanTotal já é o resto — só
       lançamento PREVISTO de recebimento cobre parte do resto sem
       ter abatido. Subtrair o realizado também subtraía duas vezes
       (dívida 400, recebido 100, resto mostrava 200 em vez de 300).
       Extrato, Histórico, Projeção e Gráfico leem daqui. */
    function loanRemaining(loan){
      var covered = 0;
      S.txs.forEach(function(t){ if(t.kind==="loan_in" && t.loanId===loan.id && t.status==="previsto") covered += t.amount; });
      return Math.round((loanTotal(loan)-covered)*100)/100;
    }
    /* Reanalise 20/12/2026: juros FUTUROS ate o vencimento entram na
       Projecao e no Grafico (antes: divida 1.000 a 10%/mes vencendo
       em 2 ciclos projetava 1.000, nao 1.210). Mesma conta do
       refreshLoan: ciclos mensais cheios de cycleStart ate a data,
       compostos sobre principal+juros. Extrato/Historico/dashboard
       seguem mostrando o resto de HOJE (loanRemaining). */
    function loanFutureInterest(loan, atDate){
      var rate = loan.rate || 0;
      if(!(rate > 0) || !loan.cycleStart || !atDate) return 0;
      var cycles = fullMonthsBetween(loan.cycleStart, atDate);
      var base = loanTotal(loan);
      for(var i=0;i<cycles;i++) base = Math.round(base*(1+rate/100)*100)/100;
      return Math.round((base - loanTotal(loan))*100)/100;
    }
    function loanProjectedRemaining(loan, atDate){
      return Math.round((loanRemaining(loan) + loanFutureInterest(loan, atDate))*100)/100;
    }
    /* Venda parcelada com juros: as parcelas previstas pagam so o
       principal; o juro que acumula ate cada parcela (pago primeiro
       no recebimento) sobra no fim. Simula ciclo a ciclo igual ao
       refreshLoan + recebimento (juros antes do principal) e devolve
       o saldo que resta depois da ultima parcela prevista. Sem juros
       e parcelas cobrindo o principal, devolve 0. */
    function loanInstallmentLeftover(loan){
      var parcelas = S.txs.filter(function(t){ return t.kind==="loan_in" && t.loanId===loan.id && t.status==="previsto"; })
        .sort(function(a,b){ return a.date<b.date?-1:a.date>b.date?1:0; });
      if(!parcelas.length){
        var at = loan.dueDate || todayStr();
        return {amount: loanProjectedRemaining(loan, at), date: at};
      }
      var principal = loan.principal, accrued = loan.accrued, cycle = loan.cycleStart || loan.startDate;
      var rate = loan.rate || 0;
      parcelas.forEach(function(t){
        if(rate > 0 && cycle){
          var cycles = fullMonthsBetween(cycle, t.date);
          for(var i=0;i<cycles;i++){
            accrued = Math.round((accrued + (principal+accrued)*rate/100)*100)/100;
            cycle = addMonths(cycle, 1);
          }
        }
        var rest = t.amount;
        var j = Math.min(rest, accrued); accrued = Math.round((accrued-j)*100)/100; rest = Math.round((rest-j)*100)/100;
        principal = Math.round((principal - Math.min(rest, principal))*100)/100;
      });
      return {amount: Math.round((principal+accrued)*100)/100, date: parcelas[parcelas.length-1].date};
    }
    function clientById(id){ for(var i=0;i<S.clients.length;i++) if(S.clients[i].id===id) return S.clients[i]; return null; }
    function loanById(id){ for(var i=0;i<S.loans.length;i++) if(S.loans[i].id===id) return S.loans[i]; return null; }
    function billById(id){ for(var i=0;i<S.bills.length;i++) if(S.bills[i].id===id) return S.bills[i]; return null; }
    function clientTotals(clientId){
      var p=0, a=0;
      S.loans.forEach(function(l){ if(l.clientId===clientId && l.status==="aberto"){ p+=l.principal; a+=l.accrued; } });
      return {principal:Math.round(p*100)/100, juros:Math.round(a*100)/100, total:Math.round((p+a)*100)/100};
    }
    function overdueLoans(){
      var t=todayStr();
      return S.loans.filter(function(l){ return l.status==="aberto" && l.dueDate < t; });
    }
    function overdueBills(){
      var t=todayStr();
      return S.bills.filter(function(b){ return !b.paid && b.dueDate < t; });
    }
    function overdueTotal(){
      var v=0;
      overdueLoans().forEach(function(l){ v+=loanTotal(l); });
      return Math.round(v*100)/100;
    }

    
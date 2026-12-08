    function openLoginSheet(){
      entrySheetOpen = true;
      /* Senha do cadastro em andamento: quem cria a conta só ganha a
         sessão na confirmação do código, e é essa senha que embrulha
         a chave do backup criptografado — ela viaja só nesta memória,
         do formulário até a confirmação. */
      var pendingPass = "";
      var configured = cloudConfigPresent();
      var dis = configured ? "" : " disabled";
      function showOptions(){
        openSheet(sheetHead("Como você quer entrar?")
          + (configured ? "" : '<div class="err-msg" style="background:color-mix(in srgb, var(--org) 14%, transparent);color:var(--txt)">O backup em nuvem está em ativação. Por enquanto, o app continua funcionando normalmente, com tudo guardado só neste aparelho.</div>')
          + '<div class="btnrow" style="margin-top:2px"><button class="btn org block" id="lgByEmail"'+dis+'>Entrar em conta existente</button></div>'
          + '<div class="btnrow"><button class="btn block" id="lgCreate"'+dis+' style="background:transparent;border:1.5px solid var(--org);color:var(--org2)">Criar conta</button></div>'
          + '<div class="btnrow"><button class="btn block" id="lgGoogle"'+dis+' style="background:#fff;color:#202124;border:1px solid var(--line)"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style="flex:0 0 auto"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>Entrar com Google</button></div>'
          + '<div class="switch-row" style="margin-top:8px;padding-bottom:0"><span>Manter conectado</span><input type="checkbox" class="keep-sw" id="lgKeepOpt"'+(keepConnected ? " checked" : "")+'></div>'
          + '<div style="text-align:center;margin-top:16px"><button type="button" id="lgGuest" style="background:none;border:none;box-shadow:none;padding:6px 8px;min-height:0;font-size:13.5px;font-weight:600;line-height:1.4;color:var(--mut);text-decoration:underline;text-underline-offset:3px;cursor:pointer">Continuar sem login — dados só neste aparelho</button></div>');
        document.getElementById("lgGuest").addEventListener("click", function(){
          markEntryChoice();
          closeSheet();
        });
        /* Manter conectado já vale ao trocar o interruptor: é esta
           escolha que decide onde a sessão do Google (que sai e
           volta) e a do e-mail serão guardadas. */
        var keepOptEl = document.getElementById("lgKeepOpt");
        if(keepOptEl) keepOptEl.addEventListener("change", function(){ setKeepConnected(keepOptEl.checked); });
        if(!configured) return;
        document.getElementById("lgByEmail").addEventListener("click", function(){ showEmailForm("in"); });
        document.getElementById("lgCreate").addEventListener("click", function(){ showEmailForm("up"); });
        document.getElementById("lgGoogle").addEventListener("click", doGoogle);
      }
      function showEmailForm(mode){
        var isUp = mode === "up";
        openSheet(sheetHead(isUp ? "Criar conta" : "Entrar em conta existente")
          + (isUp ? '<div class="field"><label>Nome completo</label><input id="lgName" type="text" autocomplete="name" placeholder="Seu nome completo"></div>' : "")
          + '<div class="field"><label>E-mail</label><input id="lgEmail" type="email" autocomplete="email" placeholder="voce@email.com"></div>'
          + (isUp
              ? '<div class="pw-grid"><div class="field"><label>Senha</label><input id="lgPass" type="password" autocomplete="new-password" placeholder="Crie uma senha"></div>'
                + '<div class="pw-rules" aria-live="polite"><div class="pw-title">A senha precisa ter:</div><ul>'
                + '<li class="pw-rule" id="pwLen"><span class="pw-ic">✓</span>Pelo menos 8 caracteres</li>'
                + '<li class="pw-rule" id="pwLetter"><span class="pw-ic">✓</span>Pelo menos uma letra</li>'
                + '<li class="pw-rule" id="pwUpper"><span class="pw-ic">✓</span>Pelo menos uma letra maiúscula</li>'
                + '<li class="pw-rule" id="pwNum"><span class="pw-ic">✓</span>Pelo menos um número</li>'
                + '</ul></div></div>'
                + '<div class="field"><label>Confirmar senha</label><input id="lgPass2" type="password" autocomplete="new-password" placeholder="Digite a senha de novo"></div>'
              : '<div class="field"><label>Senha</label><input id="lgPass" type="password" autocomplete="current-password" placeholder="Sua senha"></div>')
          + '<div class="switch-row" style="padding:0 0 10px"><span>Manter conectado</span><input type="checkbox" class="keep-sw" id="lgKeep"'+(keepConnected ? " checked" : "")+'></div>'
          + '<div class="err-msg" id="lgErr" style="display:none"></div>'
          + (isUp
              ? '<div class="foot"><button class="btn org block" id="lgUp">Criar conta</button></div>'
                + '<div class="btnrow" id="lgRecoverRow" style="display:none"><button class="btn ghost block" id="lgRecover">Recuperar conta por e-mail</button></div>'
              : '<div class="foot"><button class="btn org block" id="lgIn">Entrar</button></div>'
                + '<div class="btnrow"><button class="btn ghost block" id="lgForgot">Esqueci minha senha</button></div>')
          + '<div class="btnrow"><button class="btn ghost block" id="lgBack">Voltar</button></div>');
        if(isUp){
          document.getElementById("lgUp").addEventListener("click", function(){ doAuth("up"); });
          /* Recuperação da conta por e-mail: aparece quando o
             cadastro descobre que o e-mail já tem conta — envia o
             e-mail de redefinição de senha para aquele e-mail. */
          var recBtn = document.getElementById("lgRecover");
          if(recBtn) recBtn.addEventListener("click", doForgot);
          /* Marca cada regra da senha ao vivo, conforme a pessoa digita. */
          var passEl = document.getElementById("lgPass");
          function refreshPwRules(){
            var c = pwChecks(passEl.value);
            [["pwLen", c.len], ["pwLetter", c.letter], ["pwUpper", c.upper], ["pwNum", c.num]].forEach(function(pair){
              var li = document.getElementById(pair[0]);
              if(li) li.classList.toggle("ok", !!pair[1]);
            });
          }
          passEl.addEventListener("input", refreshPwRules);
          refreshPwRules();
        } else {
          document.getElementById("lgIn").addEventListener("click", function(){ doAuth("in"); });
          document.getElementById("lgForgot").addEventListener("click", doForgot);
        }
        var keepEl = document.getElementById("lgKeep");
        if(keepEl) keepEl.addEventListener("change", function(){ setKeepConnected(keepEl.checked); });
        document.getElementById("lgBack").addEventListener("click", showOptions);
      }
      /* Conta criada: o Supabase envia um código de 6 dígitos para o
         e-mail do cadastro. A pessoa digita o código aqui no app para
         confirmar que o e-mail é dela — sem sair do app para clicar
         em link. A confirmação é feita com verifyOtp (tipo "signup");
         quando o código confere, o Supabase já devolve a sessão e a
         pessoa entra direto. Enquanto não confirmar, o login não
         entra. */
      function showConfirmCode(email){
        openSheet(sheetHead("Confirme seu e-mail")
          + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg></span>'
          + '<p>Conta criada para<br><span class="v-mail">'+esc(email)+'</span></p>'
          + '<p>Enviamos um <b>código de 6 dígitos</b> para o seu e-mail. Digite o código aqui para confirmar que foi você que criou a conta.</p>'
          + '<p>Não achou o e-mail? Verifique também a <b>caixa de spam</b> (lixo eletrônico) — às vezes o e-mail com o código cai lá.</p></div>'
          + '<div class="field" style="margin-top:14px"><label>Código de 6 dígitos</label><input id="cfCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="text-align:center;font-size:22px;font-weight:700;letter-spacing:8px"></div>'
          + '<div class="err-msg" id="cfErr" style="display:none"></div>'
          + '<div class="foot"><button class="btn org block" id="cfVerify">Confirmar código</button></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="vcResend">Reenviar código</button></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="vcBack">Voltar</button></div>');
        document.getElementById("vcBack").addEventListener("click", showOptions);
        document.getElementById("cfVerify").addEventListener("click", function(){
          var code = fieldVal("cfCode").replace(/\D/g, "");
          if(code.length !== 6){ showFieldError("cfErr", "Digite o código de 6 dígitos que enviamos para o seu e-mail."); return; }
          if(!ensureSb()){ showFieldError("cfErr", "Sem conexão agora. Tente de novo em instantes."); return; }
          showFieldError("cfErr", null);
          try{
            sb.auth.verifyOtp({email: email, token: code, type: "signup"}).then(function(res){
              if(res.error){ showFieldError("cfErr", translateAuthErr(res.error.message)); return; }
              var user = (res.data && res.data.user) || null;
              markEntryChoice();
              cloudUser = user;
              lastEnteredPassword = pendingPass;
              closeSheet();
              toast("E-mail confirmado — você entrou. Backup em nuvem ativo.");
              onCloudSignedIn();
              render();
            }, function(){ showFieldError("cfErr", "Não foi possível conectar. Tente de novo."); });
          }catch(e){ showFieldError("cfErr", "Não foi possível confirmar agora. Tente de novo."); }
        });
        document.getElementById("vcResend").addEventListener("click", function(){
          if(!ensureSb()){ toast("Sem conexão agora. Tente de novo em instantes."); return; }
          try{
            sb.auth.resend({type: "signup", email: email}).then(function(res){
              if(res && res.error){ toast("Não foi possível reenviar agora. Aguarde um pouco e tente de novo."); return; }
              toast("Código reenviado. Confira sua caixa de entrada e também a caixa de spam.");
            }, function(){ toast("Não foi possível reenviar agora. Tente de novo."); });
          }catch(e){ toast("Não foi possível reenviar agora. Tente de novo."); }
        });
      }
      /* E-mail já cadastrado no Criar conta: mensagem clara dizendo
         que a conta já existe e revelando o botão "Recuperar conta
         por e-mail" (que envia o e-mail de redefinição de senha).
         Sem isso, a tentativa de cadastro novo não mostrava nada
         útil e a pessoa ficava sem saber que já tinha conta. */
      function showAlreadyRegistered(){
        showFieldError("lgErr", "Você já tem conta com este e-mail, entre com Entrar em conta existente.");
        var rr = document.getElementById("lgRecoverRow");
        if(rr) rr.style.display = "";
      }
      function doAuth(mode){
        var email = fieldVal("lgEmail").trim();
        var pass = fieldVal("lgPass");
        /* Manter conectado escolhido neste formulário decide onde a
           sessão será guardada; a senha fica só em memória para
           abrir/embrulhar a chave do backup criptografado. */
        var keepNow = document.getElementById("lgKeep");
        if(keepNow) setKeepConnected(keepNow.checked);
        lastEnteredPassword = pass;
        if(mode === "up") pendingPass = pass;
        var fullName = mode === "up" ? fieldVal("lgName").trim() : "";
        if(mode === "up" && !fullName){ showFieldError("lgErr", "Coloque seu nome completo."); return; }
        if(!email || email.indexOf("@") < 0){ showFieldError("lgErr", "Coloque um e-mail válido."); return; }
        if(!pass){ showFieldError("lgErr", "Digite sua senha."); return; }
        if(mode === "up"){
          /* Cadastro bloqueado enquanto a senha não cumprir todas as
             regras: mínimo de 8 caracteres, com letras e números,
             incluindo pelo menos uma letra maiúscula. */
          if(!pwValid(pass)){
            var c = pwChecks(pass);
            var missing = [];
            if(!c.len) missing.push("pelo menos 8 caracteres");
            if(!c.letter) missing.push("pelo menos uma letra");
            if(!c.upper) missing.push("pelo menos uma letra maiúscula");
            if(!c.num) missing.push("pelo menos um número");
            showFieldError("lgErr", "Senha inválida: falta " + missing.join(", ") + ".");
            return;
          }
          var pass2 = fieldVal("lgPass2");
          if(!pass2){ showFieldError("lgErr", "Confirme a senha: digite a mesma senha no campo Confirmar senha."); return; }
          if(pass !== pass2){ showFieldError("lgErr", "As senhas não são iguais. Digite a mesma senha nos dois campos."); return; }
        }
        if(!ensureSb()){ showFieldError("lgErr", "Sem conexão com o backup em nuvem agora. Confira sua internet e tente de novo."); return; }
        showFieldError("lgErr", null);
        var p = (mode === "up")
          ? sb.auth.signUp({email: email, password: pass, options: {data: {full_name: fullName}}})
          : sb.auth.signInWithPassword({email: email, password: pass});
        p.then(function(res){
          if(res.error){
            /* Criar conta com e-mail que já tem conta: alguns casos
               voltam como erro "already registered" — mensagem clara
               + botão de recuperar a conta por e-mail. */
            if(mode === "up" && /already registered/i.test(String(res.error.message || ""))){
              showAlreadyRegistered();
              return;
            }
            /* Entrar sem ter conta criada: o Supabase responde o mesmo
               erro genérico de credenciais — aqui a mensagem deixa claro
               que aquela conta não existe para este e-mail/senha e que
               é preciso criar uma conta. */
            if(mode === "in" && /Invalid login credentials/i.test(String(res.error.message || ""))){
              showFieldError("lgErr", "Conta não encontrada: não existe uma conta com este e-mail e senha. Se você ainda não criou uma conta, é preciso criar uma — volte e toque em Criar conta. Se já criou, confira se o e-mail e a senha estão certos.");
              return;
            }
            /* Entrar com a conta ainda não confirmada: em vez de só
               mostrar o erro, abre a tela do código para a pessoa
               digitar o código de 6 dígitos e confirmar na hora. */
            if(mode === "in" && /Email not confirmed/i.test(String(res.error.message || ""))){
              showConfirmCode(email);
              return;
            }
            showFieldError("lgErr", translateAuthErr(res.error.message));
            return;
          }
          var user = res.data ? res.data.user : null;
          if(mode === "up" && user && Array.isArray(user.identities) && user.identities.length === 0){
            /* E-mail já cadastrado, sem erro: com a confirmação de
               e-mail ligada, o Supabase NÃO devolve erro ao cadastrar
               um e-mail que já tem conta (para não revelar quais
               e-mails têm conta) — devolve um usuário falso, sem
               identidades e sem sessão, e nenhum e-mail é enviado.
               Sem esta checagem, a pessoa caía na tela de "confirme
               seu e-mail" esperando um e-mail que nunca chega —
               parecia que nada tinha acontecido. */
            showAlreadyRegistered();
            return;
          }
          if(mode === "up" && !(res.data && res.data.session)){
            /* Sem sessão = confirmação de e-mail pendente: o código de
               6 dígitos foi enviado no cadastro e o login só entra
               depois da confirmação. Não marca a escolha de entrada:
               ao voltar, a pessoa cai na tela de entrada para entrar. */
            showConfirmCode(email);
            return;
          }
          if(user && !isEmailConfirmed(user)){
            /* Conta criada, mas e-mail ainda não confirmado: não entra
               — abre a tela do código para confirmar na hora. */
            try{ sb.auth.signOut(); }catch(e){}
            showConfirmCode(email);
            return;
          }
          markEntryChoice();
          cloudUser = user;
          closeSheet();
          toast("Você entrou. Backup em nuvem ativo.");
          onCloudSignedIn();
          render();
        }, function(){ showFieldError("lgErr", "Não foi possível conectar. Tente de novo."); });
      }
      /* Entrar com Google: login social do Supabase (OAuth). O
         navegador sai para a página do Google e volta para o app já
         logado; no retorno, o cloudInit restaura a sessão, marca a
         escolha de entrada e liga o backup em nuvem — os dados
         salvam na nuvem do mesmo jeito que no login por e-mail.
         Quem entra com o Google não precisa confirmar e-mail: a
         conta do Google já é verificada. Como esta mesma folha abre
         pela tela de entrada e pelo login das Configurações, o botão
         aparece nos dois lugares. */
      function doGoogle(){
        if(!ensureSb()){ toast("Sem conexão com o backup em nuvem agora. Confira sua internet e tente de novo."); return; }
        /* A escolha do Manter conectado vale também para o Google:
           ela fica registrada antes da saída para a página do Google
           e é lida de volta na abertura do retorno. */
        var keepG = document.getElementById("lgKeepOpt") || document.getElementById("lgKeep");
        if(keepG) setKeepConnected(keepG.checked);
        try{
          sb.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: "https://yourdc.com.br/" }
          }).then(function(res){
            if(res && res.error) toast("Não foi possível entrar com o Google agora. Tente de novo.");
          }, function(){ toast("Não foi possível entrar com o Google agora. Tente de novo."); });
        }catch(e){ toast("Não foi possível entrar com o Google agora. Tente de novo."); }
      }
      /* Recuperação de senha por e-mail: o Supabase envia o link de
         redefinição para o e-mail cadastrado da conta. */
      function doForgot(){
        var email = fieldVal("lgEmail").trim();
        if(!email || email.indexOf("@") < 0){ showFieldError("lgErr", "Coloque o e-mail cadastrado para receber o link de redefinição de senha."); return; }
        if(!ensureSb()){ showFieldError("lgErr", "Sem conexão com o backup em nuvem agora. Confira sua internet e tente de novo."); return; }
        showFieldError("lgErr", null);
        sb.auth.resetPasswordForEmail(email).then(function(res){
          if(res.error){ showFieldError("lgErr", translateAuthErr(res.error.message)); return; }
          closeSheet();
          toast("Enviamos um link para o seu e-mail: por ele você cria uma nova senha e seus dados continuam os mesmos.");
        }, function(){ showFieldError("lgErr", "Não foi possível conectar. Tente de novo."); });
      }
      showOptions();
    }
    /* Backup criptografado que este aparelho não conseguiu abrir
       (aparelho novo, sem a chave guardada e sem a senha do login):
       pede a senha da conta para desembrulhar a chave. Enquanto não
       desbloquear, nenhum envio acontece — o backup da nuvem fica
       intacto. A alternativa, escolhida pela própria pessoa, é seguir
       com os dados DESTE aparelho e substituir o backup por eles. */
    function showBackupLockedSheet(){
      if(!lockedEnvelope) return;
      openSheet(sheetHead("Backup protegido")
        + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>'
        + '<p>Seu backup na nuvem é <b>criptografado</b> e este aparelho ainda não tem a chave dele.</p>'
        + '<p>Digite a <b>senha da sua conta</b> para abrir o backup. Nada é enviado nem apagado enquanto ele estiver fechado.</p></div>'
        + '<div class="field" style="margin-top:14px"><label>Senha da conta</label><input id="lkPass" type="password" autocomplete="current-password" placeholder="Sua senha"></div>'
        + '<div class="err-msg" id="lkErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn org block" id="lkUnlock">Abrir backup</button></div>'
        + '<div class="btnrow"><button class="btn ghost block" id="lkReplace">Usar os dados deste aparelho</button></div>'
        + '<div class="btnrow"><button class="btn ghost block" id="lkLater">Agora não</button></div>');
      document.getElementById("lkLater").addEventListener("click", closeSheet);
      document.getElementById("lkUnlock").addEventListener("click", function(){
        var pass = fieldVal("lkPass");
        if(!pass){ showFieldError("lkErr", "Digite a senha da sua conta."); return; }
        if(!ensureSb() || !subtleOk()){ showFieldError("lkErr", "Sem conexão agora. Tente de novo em instantes."); return; }
        showFieldError("lkErr", null);
        unwrapMasterKey(pass, lockedEnvelope).then(function(k){
          if(!k){ showFieldError("lkErr", "Senha incorreta para este backup. Confira a senha da conta e tente de novo."); return; }
          return decryptWithKey(k, lockedEnvelope).then(function(out){
            if(!out || out.locked || !out.state){ showFieldError("lkErr", "Não foi possível abrir o backup com esta senha."); return; }
            backupLocked = false;
            var env = lockedEnvelope; lockedEnvelope = null;
            lastEnteredPassword = pass;
            closeSheet();
            if(localDataEmpty()){
              S = normalizeState(out.state);
              syncProfileName();
              save(); render();
              toast("Backup aberto e restaurado.");
            } else {
              uploadBackup();
              toast("Backup aberto. Os dados deste aparelho é que valem.");
            }
          });
        });
      });
      document.getElementById("lkReplace").addEventListener("click", function(){
        if(!subtleOk()){ toast("Sem criptografia disponível neste aparelho agora."); return; }
        masterKey = null; masterKeyRec = null;
        createMasterKey(lastEnteredPassword || "").then(function(k){
          if(!k){ toast("Não foi possível preparar a nova chave agora."); return; }
          backupLocked = false; lockedEnvelope = null;
          closeSheet();
          uploadBackup();
          toast("Backup substituído pelos dados deste aparelho.");
        });
      });
    }
    /* Nova senha depois do link de recuperação do e-mail: atualiza a
       senha da MESMA conta (updateUser) e embrulha a chave-mestra do
       backup com a senha nova, para o backup continuar abrindo com
       ela. Os dados — do aparelho e da nuvem — não mudam. */
    var newPassSheetOpen = false;
    function openNewPasswordSheet(){
      if(newPassSheetOpen) return;
      newPassSheetOpen = true;
      openSheet(sheetHead("Criar nova senha")
        + '<div class="verify-box"><p>Você entrou pelo link enviado para o seu e-mail.</p>'
        + '<p>Crie a <b>senha nova</b> da sua conta. É a mesma conta de sempre: <b>seus dados continuam os mesmos</b>, nada é apagado.</p></div>'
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
        sb.auth.updateUser({password: pass}).then(function(res){
          if(res && res.error){ showFieldError("npErr", translateAuthErr(res.error.message)); return; }
          lastEnteredPassword = pass;
          newPassSheetOpen = false;
          closeSheet();
          /* Reembrulha a chave do backup com a senha nova: com a chave
             no aparelho, na hora; com o backup fechado neste aparelho,
             os dados locais viram a fonte e ganham uma chave nova
             embrulhada com a senha nova. */
          getMasterKey().then(function(k){
            if(k){
              wrapMasterKey(pass).then(function(){ uploadBackup(); });
            } else if(backupLocked){
              masterKey = null; masterKeyRec = null;
              createMasterKey(pass).then(function(k2){
                if(k2){ backupLocked = false; lockedEnvelope = null; uploadBackup(); }
              });
            }
          });
          toast("Senha atualizada. Sua conta e seus dados continuam os mesmos.");
          render();
        }, function(){ showFieldError("npErr", "Não foi possível conectar. Tente de novo."); });
      });
    }
    function cloudSignOut(){
      if(sb){ try{ sb.auth.signOut(); }catch(e){} }
      cloudUser = null; cloudSyncDone = false; cloudPending = false;
      backupLocked = false; lockedEnvelope = null; lastEnteredPassword = "";
      /* Sair por escolha própria não é "sessão que acabou": limpa o
         marcador de sessão só-desta-visita para a tela de entrada não
         reaparecer na próxima abertura por causa desta saída. */
      try{ localStorage.removeItem(LS_SESSION_ONLY_KEY); }catch(e){}
      renderSaveStatus();
      toast("Você saiu da conta. Os dados continuam neste aparelho.");
      openSettings();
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
    function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,8); }
    function pad(n){ return (n<10?"0":"")+n; }
    function todayStr(){ var d=new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
    function nowTime(){ var d=new Date(); return pad(d.getHours())+":"+pad(d.getMinutes()); }
    function fmt(v){
      if(S.settings.hideValues) return "R$ ••••";
      return "R$ " + Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2, maximumFractionDigits:2});
    }
    function fmtPlain(v){ return "R$ " + Number(v||0).toLocaleString("pt-BR",{minimumFractionDigits:2, maximumFractionDigits:2}); }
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
    function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function dstr(iso){ if(!iso) return ""; var p=iso.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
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
    function isValidPhoneBR(str){
      var d = phoneDigits(str);
      if(d.length!==10 && d.length!==11) return false;
      var ddd = parseInt(d.slice(0,2),10);
      if(ddd<11 || ddd>99) return false;
      if(d.length===11) return d.charAt(2)==="9"; // celular: 9 dígitos começando com 9
      return true; // fixo: 8 dígitos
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
      S.txs.forEach(function(t){
        if(t.status!=="realizado") return;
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
      if(id==="conta") return contaLabel();
      for(var i=0;i<ACCOUNTS.length;i++) if(ACCOUNTS[i].id===id) return ACCOUNTS[i].name;
      return id;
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
        var cycles = fullMonthsBetween(loan.cycleStart, todayStr());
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
        date: mk===curMonthKey()? todayStr() : mk+"-01", time:nowTime(), status:"realizado",
        rendMonth:mk, created:Date.now()});
      return true;
    }
    function applyCaixinhaYield(){
      var mk = curMonthKey();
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

    
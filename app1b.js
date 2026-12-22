    /* Depois de entrar: envia a fila de sugestões, busca as sugestões já
       enviadas e sincroniza o backup. Aparelho novo sem dados locais baixa
       o backup da nuvem e restaura tudo; aparelho com dados envia os dados
       locais para a nuvem. */
    /* Se a nuvem tem um backup MAIS RECENTE do que o último
       salvamento deste aparelho, o aparelho está desatualizado:
       mesclar as configurações da nuvem em vez de subir por cima e
       apagar o que foi feito no outro aparelho ("duas origens, o
       último a subir vence"). A mescla é só das configurações — os
       lançamentos deste aparelho não são tocados. Só copia as chaves
       que existem no backup da nuvem; o resto local fica como está. */
    function cloudIsNewer(cloudUpdatedAt){
      if(!cloudUpdatedAt || !lastLocalSaveAt) return false;
      var c = Date.parse(cloudUpdatedAt), l = Date.parse(lastLocalSaveAt);
      return !isNaN(c) && !isNaN(l) && c > l;
    }
    function mergeCloudSettings(cloudState){
      if(!cloudState || !cloudState.settings || typeof cloudState.settings !== "object") return false;
      var changed = false;
      var allowed = blankState().settings;
      for(var k in cloudState.settings){
        if(!(k in allowed) || k === "__proto__" || k === "constructor" || k === "prototype") continue;
        if(k === "pinHash") continue;
        if(JSON.stringify(S.settings[k]) !== JSON.stringify(cloudState.settings[k])){ S.settings[k] = cloudState.settings[k]; changed = true; }
      }
      if(changed){ save(); render(); toast("Configurações atualizadas da nuvem."); }
      return changed;
    }
    /* ============ Apagar tudo de verdade (0.82) ============
       O botão "Apagar todos os dados" só zerava o estado na memória
       e gravava o branco por cima da chave principal — e o backup da
       nuvem voltava tudo no recarregamento. A correção apaga de
       verdade, nos dois lugares, e nada volta:
       1) clearAllLocalData: remove TODAS as chaves do app no
          aparelho (estado, sugestões, horários de salvamento, marca
          de conta, o envelope cifrado do PIN, a meta do PIN e a cópia
          da chave-mestra) e limpa os caches em memória (envelope,
          timer, pendência). O PIN não é uma chave separada: ele morre
          junto com os dados (envelope + meta removidos, pinState off).
       2) deleteCloudBackup: grava uma LÁPIDE no lugar do backup desta
          conta na tabela public.backups (só a linha do user_id logado
          — o RLS só deixa mexer na própria linha) e CONFIRMA que a
          lápide está lá. A linha continua existindo, mas só com
          {__wiped:1, wiped_at} — nenhum dado. Outro aparelho logado
          que ler a linha vê a lápide e NÃO sobe os dados antigos por
          cima (0.96, V15: antes, o DELETE sumia com a linha e o outro
          aparelho recriava o backup em até 30 minutos). Se a gravação
          da lápide falhar, devolve false e o aviso diz para apagar
          outra vez; depois de apagado, a trava "nuvem apagada" impede
          qualquer upload do estado zerado até o primeiro dado de
          verdade. O apagar nunca depende só do upload agendado. */
    function clearAllLocalData(){
      try{ if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; } }catch(e){}
      cloudPending = false;
      lastEnvelope = null; lastEnvelopeJson = "";
      backupLocked = false; lockedEnvelope = null;
      try{ localStorage.removeItem(LS_KEY); }catch(e){}
      /* 0.96 (V1): o envelope cifrado e a meta do PIN morrem com os
         dados — o PIN é deste aparelho e não sobrevive ao apagar. */
      try{ localStorage.removeItem(LS_ENC_KEY); }catch(e){}
      try{ localStorage.removeItem(LS_PIN_META_KEY); }catch(e){}
      pinState = "off"; localKey = null;
      try{ localStorage.removeItem(LS_SUG_KEY); }catch(e){}
      try{ localStorage.removeItem(LS_SAVE_META_KEY); }catch(e){}
      /* 0.96 (V2): a cópia da chave-mestra deste aparelho É apagada
         aqui: sem ela, um backup apagado não pode ser reaberto a
         partir deste aparelho, e "Apagar tudo" não deixa a chave para
         a próxima pessoa. Um backup novo, depois, ganha chave nova
         (createMasterKey) — e a exclusão agora grava lápide, não
         linha em branco, então nada fica ilegível. */
      removeAllDeviceKeyRecs();
      try{ if(cloudUser) localStorage.removeItem(LS_WELCOME_KEY + cloudUser.id); }catch(e){}
      try{ localStorage.removeItem(LS_ENTRY_KEY); }catch(e){}
      try{ localStorage.removeItem(LS_ACCOUNT_KEY); }catch(e){}
      sugList = [];
      lastLocalSaveAt = null; lastCloudSaveAt = null;
      renderSaveStatus();
    }
    /* Resolve o usuário da nuvem mesmo quando a sessão ainda não
       restaurou em memória (0.86): o apagar e o excluir-conta NÃO
       podem decidir pelo cloudUser em memória — ao abrir o app, o
       getSession ainda não resolveu e o apagar pulava o delete da
       nuvem em silêncio, com o aviso de sucesso. */
    function resolveCloudUser(){
      if(cloudUser) return Promise.resolve(cloudUser);
      if(!ensureSb()) return Promise.resolve(null);
      try{
        return Promise.resolve(sb.auth.getSession()).then(function(res){
          var sess = (res && res.data) ? res.data.session : null;
          if(sess && sess.user){ cloudUser = sess.user; return sess.user; }
          return null;
        }, function(){ return null; });
      }catch(e){ return Promise.resolve(null); }
    }
    function deleteCloudBackup(){
      /* 0.97 (V12): sem sessão, NÃO há nuvem apagada — devolver true
         aqui faria qualquer chamador futuro acreditar que apagou. */
      if(!sb || !cloudUser) return Promise.resolve(false);
      if(!ensureSb()) return Promise.resolve(false);
      /* 0.96 (V15): em vez de apagar a linha, grava uma LÁPIDE — a linha
         continua existindo, mas só com {__wiped:1, wiped_at}: sem nenhum
         dado. Outro aparelho logado que ler a linha vê a lápide e NÃO
         sobe os dados antigos por cima (antes, o DELETE sumia com a
         linha e o outro aparelho recriava o backup em até 30 minutos).
         Se a lápide falhar, devolve false e o aviso diz para apagar
         outra vez. Depois de apagado, nada sobe o estado zerado por
         cima (ver a trava "nuvem apagada" no uploadBackup). Não usa
         DELETE: a lápide precisa da linha viva. */
      function confirmTombstone(){
        try{
          return Promise.resolve(sb.from("backups").select("data,updated_at").eq("user_id", cloudUser.id).maybeSingle()).then(function(res){
            if(res && res.error) return false;
            var d = (res && res.data) ? res.data.data : null;
            if(!d || d.__wiped !== 1) return false;
            /* Este aparelho autorizou ESTA lápide: os dados novos que
               nascerem aqui depois do apagar podem subir (o upload
               substitui a lápide). A autorização vale para esta lápide
               — uma lápide mais nova (outro apagar) bloqueia de novo. */
            var m = readTombstoneMark();
            m.cleared = (res.data && res.data.updated_at) || m.seen || new Date().toISOString();
            if(!m.seen || m.cleared > m.seen) m.seen = m.cleared;
            writeTombstoneMark(m);
            cloudTombstoneAt = m.cleared;
            lastCloudSaveAt = null; cloudPending = false;
            try{ persistSaveMeta(); }catch(e){}
            renderSaveStatus();
            return true;
          }, function(){ return false; });
        }catch(e){ return Promise.resolve(false); }
      }
      try{
        return Promise.resolve(sb.from("backups").upsert(
          {user_id: cloudUser.id, data: {__wiped: 1, wiped_at: new Date().toISOString()}, updated_at: new Date().toISOString()},
          {onConflict: "user_id"}
        )).then(function(res){
          if(res && res.error) return false;
          return confirmTombstone();
        }, function(){ return false; });
      }catch(e){ return Promise.resolve(false); }
    }
    /* ===== Trava "nuvem apagada" (0.85) =====
       Depois que o apagar deleta a linha do backup, NADA pode subir o
       estado zerado e recriar a linha: nem o autosave de 30 minutos,
       nem a abertura do app, nem o debounce do salvamento. A marca
       fica neste aparelho até o primeiro dado de verdade ser criado:
       aí o upload volta sozinho e o backup novo nasce com os dados.
       Sem dado, sem upload — a linha continua apagada. */
    var LS_CLOUD_WIPED_KEY = "yourdc-cloud-wiped-v1";
    /* Trava "nuvem apagada" (0.85, endurecida na 0.86 e na 0.96): o valor
       é o id do usuário apagado (ou vários, separados por vírgula)
       quando conhecido — sem sessão na hora do apagar, valem os ids das
       chaves-mestras guardadas neste aparelho. Sem dono conhecido, NÃO
       há trava: o "1" (legado da 0.85) valia para qualquer usuário que
       entrasse neste aparelho e podia apagar o backup de outra conta
       (V7). A trava só protege o dono dela: outro usuário que entrar
       neste aparelho restaura o backup dele normalmente. */
    function isCloudWiped(){ try{ return !!localStorage.getItem(LS_CLOUD_WIPED_KEY); }catch(e){ return false; } }
    function markCloudWiped(uid){
      try{
        if(uid){ localStorage.setItem(LS_CLOUD_WIPED_KEY, String(uid)); return; }
        var ids = [];
        for(var i = 0; i < localStorage.length; i++){
          var k = localStorage.key(i);
          if(k && k.indexOf(LS_MK_PREFIX) === 0){
            var id = k.slice(LS_MK_PREFIX.length);
            if(id && ids.indexOf(id) < 0) ids.push(id);
          }
        }
        /* 0.96 (V7): sem dono conhecido, NÃO grava "1" — a trava sem
           dono valia para quem entrasse aqui e podia apagar o backup
           de outra conta. Sem dono, não há trava. */
        if(ids.length) localStorage.setItem(LS_CLOUD_WIPED_KEY, ids.join(","));
      }catch(e){}
    }
    /* A trava vale para este usuário? Só com o id dele na lista. O "1"
       (legado da 0.85/0.95, sem dono) NUNCA vale para ninguém: a marca
       é removida e tratada como sem trava. */
    function cloudWipedMatchesUser(){
      try{
        var v = localStorage.getItem(LS_CLOUD_WIPED_KEY);
        if(!v) return false;
        if(v === "1"){ try{ localStorage.removeItem(LS_CLOUD_WIPED_KEY); }catch(e){} return false; }
        if(!cloudUser) return false;
        return v.split(",").indexOf(cloudUser.id) >= 0;
      }catch(e){ return false; }
    }
    function clearCloudWiped(){ try{ localStorage.removeItem(LS_CLOUD_WIPED_KEY); }catch(e){} }
    /* ===== Lápide da exclusão (0.96, V15) =====
       A marca local diz qual lápide este aparelho já VIU (seen:
       updated_at da lápide, hora do servidor) e qual ele AUTORIZOU a
       substituir (cleared: a lápide escrita por ESTE aparelho, ou a
       que o usuário mandou enviar por cima na folha da lápide).
       Bloqueado = viu uma lápide e não autorizou ESTA lápide. Uma
       lápide mais nova que a autorizada bloqueia de novo — apagar de
       novo em outro aparelho nunca é "autorizado" por engano. */
    function readTombstoneMark(){
      try{ var m = JSON.parse(localStorage.getItem(LS_TOMBSTONE_KEY) || "null"); if(m && typeof m === "object") return m; }catch(e){}
      return {seen: null, cleared: null};
    }
    function writeTombstoneMark(m){ try{ localStorage.setItem(LS_TOMBSTONE_KEY, JSON.stringify(m)); }catch(e){} }
    function clearTombstoneMark(){ try{ localStorage.removeItem(LS_TOMBSTONE_KEY); }catch(e){} }
    function noteTombstoneSeen(at){
      if(!at) return;
      var m = readTombstoneMark();
      if(!m.seen || at > m.seen) m.seen = at;
      writeTombstoneMark(m);
    }
    function tombstoneBlocked(){
      var m = readTombstoneMark();
      if(!m.seen) return false;
      if(m.cleared && m.cleared >= m.seen) return false;
      return true;
    }
    /* Folha da lápide: o backup foi apagado em outro aparelho e ESTE
       aparelho ainda tem os dados antigos. Eles NÃO foram enviados —
       a pessoa decide: apagar os dados daqui, enviar para a nuvem
       (restaurar o backup, com confirmação expressa) ou decidir
       depois (o bloqueio continua e a folha volta na próxima entrada). */
    function showTombstoneSheet(){
      tombstoneSheetShown = true;
      openSheet(sheetHead("Backup apagado em outro aparelho")
        + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Você apagou os dados em outro aparelho, mas <b>este aparelho ainda tem os dados antigos</b>. Para não trazer o backup apagado de volta, eles <b>não foram enviados</b> para a nuvem.</p>'
        + '<p style="font-size:14px;line-height:1.55;color:var(--mut);margin:0">Escolha o que fazer com os dados deste aparelho:</p>'
        + '<div class="foot"><button class="btn red-ghost sm" id="tbWipe">Apagar os dados deste aparelho</button></div>'
        + '<div class="foot"><button class="btn ghost" id="tbLater">Decidir depois</button><button class="btn org" id="tbUpload">Enviar para a nuvem</button></div>');
      document.getElementById("tbLater").addEventListener("click", closeSheet);
      document.getElementById("tbWipe").addEventListener("click", function(){
        S = blankState();
        clearAllLocalData();
        try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
        clearTombstoneMark(); cloudUploadBlockedByTombstone = false; cloudTombstoneAt = null;
        closeSheet(); render();
        toast("Dados deste aparelho apagados.");
      });
      document.getElementById("tbUpload").addEventListener("click", function(){
        var m = readTombstoneMark();
        m.cleared = m.seen;
        writeTombstoneMark(m);
        cloudUploadBlockedByTombstone = false;
        closeSheet();
        uploadBackup();
        toast("Enviando os dados deste aparelho para a nuvem…");
      });
    }
    function onCloudSignedIn(){
      /* Sessão restaurada: quem tem conta não vê a tela de boas-vindas. */
      hideWelcome();
      renderSaveStatus();
      fetchServerTime(); /* 0.97 (V9): retenta a data do servidor ao entrar */
      /* 0.96 (V1): bloqueado pelo PIN, a sincronização espera o
         desbloqueio — nada da nuvem entra na memória nem na tela
         antes dele. O desbloqueio (unlockDone) retoma a leitura. */
      if(pinLockActive){ cloudSyncDeferred = true; return; }
      syncProfileName();
      flushSugestoes();
      fetchCloudSugestoes();
      if(cloudSyncDone){ uploadBackup(); return; }
      cloudSyncDone = true;
      readCloudBackup();
    }
    /* Retry da leitura da nuvem (0.96, V14): 15s, 1min, 5min — depois
       disso, só uma nova tentativa manual (botão Salvar) ou a próxima
       abertura. Nunca sobe nada enquanto a leitura não resolver. */
    var CLOUD_READ_RETRY_MS = [15000, 60000, 300000];
    function scheduleCloudReadRetry(){
      if(!sb || !cloudUser) return;
      if(cloudReadRetryTimer) return;
      if(cloudReadRetries >= CLOUD_READ_RETRY_MS.length) return;
      var delay = CLOUD_READ_RETRY_MS[cloudReadRetries++];
      cloudReadRetryTimer = setTimeout(function(){
        cloudReadRetryTimer = null;
        if(!cloudUser || cloudInitialReadDone) return;
        readCloudBackup();
      }, delay);
    }
    /* Migração do backup legado (0.97, V6): re-sobe o estado atual já
       criptografado por cima da linha antiga sem criptografia. O
       upload é imediato (sem esperar o debounce) e usa force: o
       estado local ACABOU de ser restaurado daquela linha, então
       subir por cima não perde nada — e a guarda de estado vazio não
       pode barrar um estado que veio da própria linha. Sem
       criptografia disponível, a linha legada fica como está (os
       dados continuam salvos no aparelho) e a migração tenta de novo
       na próxima abertura. */
    var LS_LEGACY_MIGRATED_KEY = "yourdc-legacy-migrated-v1";
    function migrateLegacyBackup(){
      if(!cloudUser) return Promise.resolve(false);
      if(!subtleOk()){ warnEncUnavailable(); return Promise.resolve(false); }
      if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; }
      return uploadBackup({force: true}).then(function(ok){
        if(ok){
          try{ localStorage.setItem(LS_LEGACY_MIGRATED_KEY, JSON.stringify({at: new Date().toISOString()})); }catch(e){}
          toast("Backup antigo atualizado para o formato criptografado.");
        }
        return ok;
      }, function(){ return false; });
    }
    /* Lê a linha do backup e decide: restaurar, mesclar, subir ou
       esperar. Erro de leitura NUNCA sobe o estado local (V14): anota
       o erro e agenda outra tentativa. */
    function readCloudBackup(){
      if(!sb || !cloudUser) return Promise.resolve(false);
      if(pinLockActive){ cloudSyncDeferred = true; return Promise.resolve(false); }
      if(cloudReadInFlight) return cloudReadInFlight;
      try{
        /* 0.98: a leitura inicial tem prazo (20 s) — sem ele, uma
           requisição travada deixava o status preso em "aguardando
           sincronização" para sempre, sem erro e sem retry (o retry
           só dispara em rejeição). */
        var readAbort = (typeof AbortController !== "undefined") ? new AbortController() : null;
        var readTimer = null;
        if(readAbort){ readTimer = setTimeout(function(){ try{ readAbort.abort(); }catch(e){} }, 20000); }
        var readQuery = sb.from("backups").select("data,updated_at").eq("user_id", cloudUser.id);
        if(readAbort && readQuery.abortSignal) readQuery = readQuery.abortSignal(readAbort.signal);
        cloudReadInFlight = Promise.resolve(readQuery.maybeSingle()).then(function(res){
          if(readTimer){ clearTimeout(readTimer); readTimer = null; }
          cloudReadInFlight = null;
          if(!cloudUser) return false;
          if(res && res.error){ noteCloudError(res.error); cloudInitialReadDone = false; scheduleCloudReadRetry(); return false; }
          cloudInitialReadDone = true;
          cloudReadRetries = 0;
          if(cloudReadRetryTimer){ clearTimeout(cloudReadRetryTimer); cloudReadRetryTimer = null; }
          var dados = (res && res.data) ? res.data.data : null;
          var cloudUpdatedAt = (res && res.data) ? res.data.updated_at : null;
          /* Lápide (0.96, V15): o backup foi apagado (neste ou noutro
             aparelho) — a linha só guarda {__wiped:1, wiped_at}, sem
             nenhum dado. Nunca restaura nem mescla nada dela. */
          if(dados && dados.__wiped === 1){
            cloudTombstoneAt = cloudUpdatedAt || dados.wiped_at || null;
            noteTombstoneSeen(cloudTombstoneAt);
            if(localDataEmpty()){ renderSaveStatus(); return true; } /* 0.98: o status mostra "backup apagado" */
            if(!tombstoneBlocked()){ uploadBackup(); return true; }
            cloudUploadBlockedByTombstone = true;
            lastCloudError = "Backup apagado em outro aparelho — os dados deste aparelho não foram enviados.";
            renderSaveStatus();
            if(!tombstoneSheetShown) showTombstoneSheet();
            return true;
          }
          /* Nuvem apagada pelo usuário (0.86): a linha que ainda está
             na nuvem é pré-apagar e está condenada — nunca restaura
             nem mescla nada dela, nem quando o apagar falhou (sem
             internet, policy) ou foi feito sem sessão. Sem dado
             local, tenta o delete de novo (agora com sessão); com
             dado novo, o upload abaixo sobrescreve a linha com o
             estado atual. Sem a trava, o recarregamento restaurava
             tudo que tinha acabado de ser apagado. */
          if(isCloudWiped() && cloudWipedMatchesUser()){
            if(!localDataEmpty()){ uploadBackup(); return; }
            if(dados){ deleteCloudBackup().then(function(){}, function(){}); }
            return;
          }
          if(!dados){ cloudConfirmedEmpty = true; uploadBackup(); setTimeout(maybeOfferCreateBackupPassword, 700); return; }
          if(dados.__enc === 1){
            /* Backup criptografado: abre com a chave deste aparelho ou
               com a senha digitada neste login. Sem chave aqui, NADA é
               enviado por cima dele (para não apagar o backup) e a
               tela de desbloqueio é oferecida. */
            decryptBackupData(dados).then(function(out){
              if(!out || out.locked || !out.state){
                /* Já travado com o mesmo envelope: não reabre a folha
                   (o retry da leitura não atropela a tela). */
                if(backupLocked && lockedEnvelope && lockedEnvelope.data === dados.data) return;
                backupLocked = true;
                lockedEnvelope = dados;
                renderSaveStatus(); /* 0.98: o status mostra "backup protegido" */
                /* 0.94: quem entrou com o Google e ainda não tem senha
                   do backup vai para a página de criar senha, em vez
                   da tela confusa pedindo "a senha da conta". */
                if(isGoogleAccountUser() && !loginPasswordConfirmed()){
                  /* 1.3.6: marcador antigo (1) ou sem senha de login
                     válida = aba de CADASTRO direto, não Entrar. */
                  openCreateBackupPasswordPage({locked: true, cadastro: true});
                } else {
                  showBackupLockedSheet();
                }
                return;
              }
              if(localDataEmpty()){
                S = normalizeState(out.state);
                syncProfileName();
                save(); render();
                toast("Backup restaurado da nuvem.");
              } else if(cloudIsNewer(cloudUpdatedAt) && mergeCloudSettings(out.state)){
                /* Configurações mais recentes vindas da nuvem: o save()
                   dentro da mescla já agenda o upload com os dados
                   mesclados — nada é enviado por cima sem comparar. */
              } else {
                uploadBackup();
              }
              /* 0.94: backup abriu e a pessoa entrou com o Google sem
                 senha do backup — oferece a página de criar senha para
                 proteger os próximos backups. */
              setTimeout(maybeOfferCreateBackupPassword, 700);
            }, function(err){
              /* 0.98: sem este handler, uma rejeição da descriptografia
                 (ex.: envelope com base64 inválido) morria em silêncio
                 e o status ficava preso em "aguardando sincronização". */
              noteCloudError(err || new Error("não foi possível abrir o backup da nuvem"));
              cloudInitialReadDone = false;
              scheduleCloudReadRetry();
            });
            return;
          }
          /* Backup antigo, ainda sem criptografia (0.97, V6): abre
             como sempre abriu — e é MIGRADO na hora: o estado
             (restaurado ou mesclado) sobe de novo já criptografado,
             e a linha legada some. Nada se perde: o que sobe é
             exatamente o estado que acabou de ser restaurado. Sem
             criptografia disponível, a linha legada fica como está
             (os dados continuam salvos no aparelho) e a migração
             tenta de novo na próxima abertura. */
          if(localDataEmpty()){
            S = normalizeState(dados);
            syncProfileName();
            save(); render();
            toast("Backup restaurado da nuvem.");
            migrateLegacyBackup();
          } else if(cloudIsNewer(cloudUpdatedAt) && mergeCloudSettings(dados)){
            migrateLegacyBackup();
          } else {
            migrateLegacyBackup();
          }
        }, function(err){
          if(readTimer){ clearTimeout(readTimer); readTimer = null; }
          cloudReadInFlight = null;
          noteCloudError(err); cloudInitialReadDone = false; scheduleCloudReadRetry(); return false;
        });
      }catch(e){
        if(readTimer){ clearTimeout(readTimer); readTimer = null; }
        cloudReadInFlight = null;
        noteCloudError(e); cloudInitialReadDone = false; scheduleCloudReadRetry();
        return Promise.resolve(false);
      }
      return cloudReadInFlight;
    }
    /* Conta recém-criada com o Google: assim que o login volta do
       Google, uma tela confirma na hora que a conta foi criada, com o
       nome e o e-mail da conta. Só aparece para conta NOVA (criada há
       poucos minutos) e uma única vez por conta neste aparelho — quem
       só entrou de novo numa conta antiga não vê a tela. */
    var LS_WELCOME_KEY = "yourdc-welcomed-";
    function maybeShowGoogleWelcome(user){
      if(!user) return;
      var md = user.app_metadata || {};
      var provs = md.providers || (md.provider ? [md.provider] : []);
      if(provs.indexOf("google") < 0) return;
      var created = user.created_at ? new Date(user.created_at).getTime() : 0;
      if(!created || (nowMs() - created) > 15*60*1000) return;
      var key = LS_WELCOME_KEY + user.id;
      try{
        if(localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");
      }catch(e){}
      var nm = accountDisplayName(user);
      openSheet(sheetHead("Conta criada")
        + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>'
        + '<p>Sua conta foi criada com o Google.</p>'
        + (nm ? '<p><span class="v-mail">'+esc(nm)+'</span></p>' : "")
        + '<p>'+esc(user.email || "")+'</p>'
        + '<p>Seus dados já podem ser salvos na nuvem com esta conta.</p></div>'
        + '<div class="foot"><button class="btn org block" id="gwOk">Começar</button></div>');
      document.getElementById("gwOk").addEventListener("click", function(){ closeSheet(); setTimeout(maybeOfferCreateBackupPassword, 350); });
    }
    function cloudInit(){
      if(!ensureSb()) return;
      /* A sessão fica salva pelo próprio Supabase: ao reabrir o app, a
         pessoa continua logada sem precisar digitar a senha de novo. */
      sb.auth.getSession().then(function(res){
        var sess = (res && res.data) ? res.data.session : null;
        if(sess && sess.user && !isEmailConfirmed(sess.user)){
          /* Sessão de conta ainda não confirmada por e-mail: não entra.
             Encerra a sessão e deixa a tela de entrada aberta. */
          try{ sb.auth.signOut(); }catch(e){}
          sess = null;
        }
        if(sess && sess.user && guestMode){
          /* 1.2.4: escolheu continuar sem conta — nome/e-mail/backup
             não aparecem e nada sincroniza nesta abertura. A sessão
             salva fica intacta para entrar quando quiser. */
          sess = null;
        }
        if(sess && sess.user){
          cloudUser = sess.user;
          /* Sessão restaurada: a pessoa já entrou neste aparelho, então a
             escolha de entrada está feita — dispensa o portão, caso ele
             esteja aberto. */
          markEntryChoice();
          if(entrySheetOpen) closeSheet();
          hideWelcome();
          onCloudSignedIn();
          /* 0.96: sob o bloqueio do PIN, a tela de boas-vindas espera o
             desbloqueio (unlockDone mostra, se ainda for nova). */
          if(!pinLockActive) maybeShowGoogleWelcome(sess.user);
        }
        /* Sem sessão e sem conta neste aparelho: a boas-vindas já foi
           aberta de forma síncrona na inicialização; só abre aqui se
           ela ainda não estiver na tela nem tiver sido dispensada
           nesta abertura. */
        else if(!guestMode && !hasAccountNow() && !entrySheetOpen && !entryDismissed && !welcomeOpen && !pinLockActive){ showWelcome(); }
      }, function(){});
      sb.auth.onAuthStateChange(function(ev, sess){
        if(ev === "PASSWORD_RECOVERY" && sess && sess.user){
          /* Chegou pelo link de recuperação do e-mail: a sessão volta
             e a conta é a mesma. A pessoa cria a senha nova na tela
             que abre aqui. Se este aparelho tem a chave do backup, ela
             é embrulhada de novo com a senha nova e nada muda; se o
             backup estiver travado aqui, ele continua travado — só a
             senha ANTIGA o abre, e nada é criado nem enviado por cima
             dele durante a recuperação. */
          lockedFromRecovery = true;
          cloudUser = sess.user;
          markEntryChoice();
          if(entrySheetOpen) closeSheet();
          hideWelcome();
          onCloudSignedIn();
          openNewPasswordSheet();
          return;
        }
        if(sess && sess.user && !guestMode){
          if(!cloudUser || cloudUser.id !== sess.user.id){ cloudUser = sess.user; onCloudSignedIn(); if(!pinLockActive) maybeShowGoogleWelcome(sess.user); }
        } else if(ev === "SIGNED_OUT"){
          cloudUser = null; resetCloudSyncState(); backupLocked = false; lockedEnvelope = null;
          recoveryNewPassword = ""; lockedFromRecovery = false;
          renderSaveStatus();
        }
      });
    }
    /* Regras da senha do cadastro: no mínimo 8 caracteres, com letras
       e números, incluindo pelo menos uma letra maiúscula. A mesma
       checagem marca as regras na tela (ao digitar) e bloqueia o
       cadastro enquanto alguma regra faltar. */
    function pwChecks(pass){
      pass = String(pass || "");
      return {
        len: pass.length >= 8,
        letter: /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(pass),
        upper: /[A-ZÀ-ÖØ-Þ]/.test(pass),
        num: /[0-9]/.test(pass)
      };
    }
    function pwValid(pass){
      var c = pwChecks(pass);
      return c.len && c.letter && c.upper && c.num;
    }
    /* A conta só entra depois que o e-mail foi confirmado pelo link
       enviado no cadastro. O Supabase marca a confirmação no
       usuário. */
    function isEmailConfirmed(user){
      if(!user) return false;
      return !!(user.email_confirmed_at || user.confirmed_at);
    }
    /* Nome da conta: no cadastro por e-mail, a pessoa digita o nome
       completo e ele vai junto no cadastro (metadados do Supabase);
       quem entra com o Google já traz o nome da conta do Google nos
       mesmos metadados. */
    function accountDisplayName(user){
      if(!user) return "";
      var md = user.user_metadata || {};
      return String(md.full_name || md.name || "").trim();
    }
    /* O nome da conta aparece no Perfil (campo "Seu nome" das
       Configurações): se o Perfil ainda não tem nome, ele é preenchido
       com o nome da conta. Um nome que a pessoa já colocou no Perfil
       nunca é trocado — entrar na conta não muda nenhum dado. */
    function syncProfileName(){
      if(!cloudUser || !S.settings) return;
      var nm = accountDisplayName(cloudUser);
      if(nm && !String(S.settings.userName || "").trim()){
        S.settings.userName = nm;
        save();
      }
    }
    function translateAuthErr(m){
      m = String(m || "");
      if(/Email not confirmed/i.test(m)) return "Seu e-mail ainda não foi confirmado. Abra o e-mail que enviamos e toque no link de confirmação — verifique também a caixa de spam. Só depois disso o login entra.";
      if(/token has expired or is invalid|invalid token|otp_expired/i.test(m)) return "Link inválido ou expirado. Toque em Reenviar e-mail para receber um novo link de confirmação.";
      if(/User not found/i.test(m)) return "E-mail ou senha incorretos.";
      if(/Invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
      if(/already registered/i.test(m)) return "Não foi possível criar a conta agora. Confira os dados e tente de novo.";
      if(/Password should be/i.test(m)) return "A senha precisa de pelo menos 8 caracteres, com letras e números, incluindo pelo menos uma letra maiúscula.";
      if(/rate limit/i.test(m)) return "Muitas tentativas em pouco tempo. Aguarde um pouco e tente de novo.";
      return "Não foi possível concluir. Confira os dados e tente de novo.";
    }
    /* ============ Confirmação de login e backup ============
       Entrar não termina num toast que some: abre esta folha e a
       pessoa CONFIRMA, tocando em "Entendi, continuar", que o login
       entrou e o backup em nuvem está ativo para aquele e-mail.
       Enquanto ela está na tela, a oferta do PIN não abre por cima
       (loginBackupConfirmOpen) — ao confirmar, o fechar da folha
       segue o fluxo normal (oferta do PIN, se ainda não houver). */
    function showLoginBackupConfirmed(user){
      var email = (user && user.email) || (cloudUser && cloudUser.email) || "";
      var nm = user ? accountDisplayName(user) : "";
      loginBackupConfirmOpen = true;
      entrySheetOpen = false;
      openSheet(sheetHead("Login confirmado")
        + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></span>'
        + '<p><b>Você entrou na sua conta.</b></p>'
        + (nm ? '<p><span class="v-mail">' + esc(nm) + '</span></p>' : "")
        + (email ? '<p><span class="v-mail">' + esc(email) + '</span></p>' : "")
        + '<p><b>Backup em nuvem ativo e confirmado</b> para esta conta: seus dados passam a salvar na nuvem automaticamente, e o horário da última sincronização fica visível no topo do app, em “Nuvem”.</p>'
        + '<p>Se este aparelho já tinha dados, eles é que sobem para a nuvem; num aparelho novo e vazio, o backup da nuvem é restaurado automaticamente.</p></div>'
        + '<div class="foot"><button class="btn org block" id="lbOk">Entendi, continuar</button></div>');
      document.getElementById("lbOk").addEventListener("click", function(){
        loginBackupConfirmOpen = false;
        closeSheet();
      });
    }
    /* ================= Tela de entrada =================
       Logo ao abrir o app, antes de qualquer outra tela, a pessoa escolhe:
       (1) continuar sem login, com os dados só neste aparelho; ou
       (2) recuperar os dados entrando com o e-mail cadastrado — vale também
       em outro aparelho, porque o backup fica na nuvem, ligado ao e-mail.
       O convite da conta volta a cada abertura enquanto não houver conta
       neste aparelho: continuar como convidado dispensa a tela só naquela
       abertura (entryDismissed, só na memória) e os dados do convidado
       ficam salvos neste aparelho, sem ir para o backup. O convite só
       para de vez quando a conta é criada/entrar neste aparelho (marca
       LS_ACCOUNT_KEY, gravada só nos caminhos de login); quem está como
       convidado pode criar a conta depois pelas Configurações. Sem
       telefone, sem SMS: cadastro e recuperação são só por e-mail e
       senha. */
    var LS_ENTRY_KEY = "yourdc-entry-v1"; // chave antiga: não decide mais nada
    var LS_ACCOUNT_KEY = "yourdc-account-v1";
    var entrySheetOpen = false; // a folha da tela de entrada está na tela agora
    var entryDismissed = false; // nesta abertura, a pessoa já dispensou a tela de entrada
    var welcomeOpen = false; // a tela de boas-vindas (0.85) está na tela agora
    /* ===== Tela de boas-vindas (0.85) =====
       Só para quem NÃO tem login/conta: aparece antes das
       funcionalidades e some sozinha quando a conta existe (sessão
       restaurada, login, cadastro ou visitante). */
    function showWelcome(){
      var w = document.getElementById("welcome");
      if(!w) return;
      /* A logo é a mesma do cabeçalho (base64 já embutido no app): sem
         duplicar ~55 KB de imagem no arquivo. */
      try{
        var logo = document.getElementById("welcomeLogo");
        var head = document.querySelector(".brand-mark img");
        if(logo && head && head.src) logo.src = head.src;
      }catch(e){}
      w.style.display = "flex";
      welcomeOpen = true;
    }
    function hideWelcome(){
      var w = document.getElementById("welcome");
      if(w) w.style.display = "none";
      welcomeOpen = false;
    }
    (function bindWelcome(){
      /* Criar conta: vai para o fluxo normal de cadastro (o mesmo
         botão "Criar conta" da tela de entrada). */
      function doCreate(){
        hideWelcome();
        openLoginSheet();
        var b = document.getElementById("lgCreate");
        if(b) b.click();
      }
      function doLogin(){ hideWelcome(); openLoginSheet(); }
      var c = document.getElementById("welcomeCreate");
      if(c) c.addEventListener("click", doCreate);
      var l = document.getElementById("welcomeLogin");
      if(l) l.addEventListener("click", doLogin);
      /* Barra superior (0.87): os botões do topo fazem exatamente o
         mesmo que os do conteúdo — sem duplicar o fluxo. */
      var ct = document.getElementById("welcomeCreateTop");
      if(ct) ct.addEventListener("click", doCreate);
      var lt = document.getElementById("welcomeLoginTop");
      if(lt) lt.addEventListener("click", doLogin);
      var g = document.getElementById("welcomeGuest");
      if(g) g.addEventListener("click", function(){
        /* Continuar sem conta: dispensa só nesta abertura, igual ao
           "Continuar como visitante" da tela de entrada. */
        guestMode = true; cloudUser = null;
        hideWelcome();
        entryDismissed = true;
      });
    })();
    /* Conta AGORA (0.86): sessão em memória ou token guardado. Não lê
       a marca grudenta de entryChoiceDone(): a marca fica depois de
       sair da conta e, lida no portão, escondia a tela de boas-vindas
       para sempre — foi o bug da 0.85 (a tela só apareceu uma vez,
       logo depois de apagar a conta, e nunca mais). O portão da
       boas-vindas usa SÓ esta função. */
    function hasAccountNow(){
      if(cloudUser) return true;
      return hasStoredAuthToken();
    }
    function entryChoiceDone(){
      /* Marca grudenta: este aparelho JÁ TEVE conta (a marca só sai no
         apagar/excluir). Não decide mais a boas-vindas (ver
         hasAccountNow) — só diz, na recuperação do PIN, que há uma
         conta para provar com e-mail e senha mesmo depois de sair. */
      if(cloudUser) return true;
      try{ if(localStorage.getItem(LS_ACCOUNT_KEY)) return true; }catch(e){}
      return hasStoredAuthToken();
    }
    function markEntryChoice(){
      /* Chamado só nos caminhos de conta (cadastro confirmado, login,
         Google, sessão restaurada): registra que este aparelho já tem
         conta, e o convite da tela de entrada para de aparecer. */
      try{ localStorage.setItem(LS_ACCOUNT_KEY, "1"); }catch(e){}
    }
    function openLoginSheet(){
      guestMode = false;
      entrySheetOpen = true;
      /* Fundo escuro e sólido em todas as larguras (ver .overlay-solid): a tela
         de trás não aparece por baixo dos botões. */
      overlay.classList.add("overlay-solid");
      /* Senha do cadastro em andamento: quem cria a conta só ganha a
         sessão na confirmação do link do e-mail, e é essa senha que
         embrulha a chave do backup criptografado — ela viaja só nesta
         memória, do formulário até a confirmação. */
      var pendingPass = "";
      var signupDraft = null;
      var configured = cloudConfigPresent();
      var dis = configured ? "" : " disabled";
      function showOptions(){
        openSheet(sheetHead("Como você quer entrar?")
          + (configured ? "" : '<div class="err-msg" style="background:color-mix(in srgb, var(--org) 14%, transparent);color:var(--txt)">O backup em nuvem está em ativação. Por enquanto, o app continua funcionando normalmente, com tudo guardado só neste aparelho.</div>')
          + '<div class="btnrow" style="margin-top:2px"><button class="btn org block" id="lgByEmail"'+dis+'>Entrar em conta existente</button></div>'
          + '<div class="btnrow"><button class="btn block" id="lgCreate"'+dis+' style="background:transparent;border:1.5px solid var(--org);color:var(--org2)">Criar conta</button></div>'
          + '<div class="btnrow"><button class="btn block" id="lgGoogle"'+dis+' style="background:#fff;color:#202124;border:1px solid var(--line)"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" style="flex:0 0 auto"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>Entrar com Google</button></div>'
          + '<div class="switch-row" style="margin-top:8px;padding-bottom:0"><span>Manter conectado</span><input type="checkbox" class="keep-sw" id="lgKeepOpt"'+(keepConnected ? " checked" : "")+'></div>'
          + '<div class="btnrow" style="margin-top:10px"><button type="button" class="btn ghost block" id="lgGuest">Continuar como visitante</button></div>');
        document.getElementById("lgGuest").addEventListener("click", function(){
          /* Convidado: dispensa só nesta abertura (o closeSheet marca
             entryDismissed). Os dados seguem salvos neste aparelho, sem
             backup, e o convite da conta volta na próxima abertura. */
          guestMode = true; cloudUser = null;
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
          + (isUp ? '<div class="terms-check"><input type="checkbox" id="lgTerms" aria-label="Concordo com os Termos de Uso e a Política de Privacidade"><span>Concordo com os <button type="button" id="lgTermsLink">Termos de Uso</button> e a <button type="button" id="lgPrivLink">Política de Privacidade</button>.</span></div>' : "")
          + '<div class="err-msg" id="lgErr" style="display:none"></div>'
          + (isUp
              ? '<div class="foot"><button class="btn org block" id="lgUp">Criar conta</button></div>'
              : '<div class="foot"><button class="btn org block" id="lgIn">Entrar</button></div>'
                + '<div class="btnrow"><button class="btn ghost block" id="lgForgot">Esqueci minha senha</button></div>')
          + '<div class="btnrow"><button class="btn ghost block" id="lgBack">Voltar</button></div>');
        if(isUp){
          if(signupDraft){
            document.getElementById("lgName").value = signupDraft.name || "";
            document.getElementById("lgEmail").value = signupDraft.email || "";
            document.getElementById("lgPass").value = signupDraft.pass || "";
            document.getElementById("lgPass2").value = signupDraft.pass2 || "";
            document.getElementById("lgKeep").checked = !!signupDraft.keep;
            document.getElementById("lgTerms").checked = !!signupDraft.terms;
          }
          function openLegalFromSignup(openFn){
            signupDraft = {
              name: fieldVal("lgName"), email: fieldVal("lgEmail"),
              pass: fieldVal("lgPass"), pass2: fieldVal("lgPass2"),
              keep: document.getElementById("lgKeep").checked,
              terms: document.getElementById("lgTerms").checked
            };
            openFn(function(){ showEmailForm("up"); });
          }
          document.getElementById("lgTermsLink").addEventListener("click", function(){ openLegalFromSignup(openTermos); });
          document.getElementById("lgPrivLink").addEventListener("click", function(){ openLegalFromSignup(openPrivacidade); });
          document.getElementById("lgUp").addEventListener("click", function(){ doAuth("up"); });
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
      /* Conta criada: o Supabase envia um LINK de confirmação para o
         e-mail do cadastro (plano grátis: o e-mail só traz o link, não
         traz código). A pessoa abre o e-mail e toca no link — o link
         volta para o app já com a sessão e a conta entra direto.
         Enquanto não confirmar, o login não entra. O botão "Já
         confirmei" tenta o login com a senha que a pessoa acabou de
         criar (só na memória), para entrar sem digitar tudo de novo. */
      function showConfirmLink(email){
        openSheet(sheetHead("Confirme seu e-mail")
          + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg></span>'
          + '<p>Conta criada para<br><span class="v-mail">'+esc(email)+'</span></p>'
          + '<p>Enviamos um <b>link de confirmação</b> para o seu e-mail. Abra o e-mail e toque no link para confirmar que a conta é sua — aí você entra direto no app.</p>'
          + '<p>Não achou o e-mail? Verifique também a <b>caixa de spam</b> (lixo eletrônico) — às vezes o e-mail com o link cai lá.</p></div>'
          + '<div class="err-msg" id="cfErr" style="display:none"></div>'
          + '<div class="foot"><button class="btn org block" id="cfDone">Já confirmei no e-mail — entrar</button></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="vcResend">Reenviar e-mail</button></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="vcBack">Voltar</button></div>');
        document.getElementById("vcBack").addEventListener("click", showOptions);
        document.getElementById("cfDone").addEventListener("click", function(){
          var pass = pendingPass || lastEnteredPassword || "";
          if(!pass){ showFieldError("cfErr", "Não foi possível entrar automaticamente. Toque em Voltar e entre com o seu e-mail e senha."); return; }
          if(!ensureSb()){ showFieldError("cfErr", "Sem conexão agora. Tente de novo em instantes."); return; }
          showFieldError("cfErr", null);
          try{
            sb.auth.signInWithPassword({email: email, password: pass}).then(function(res){
              if(res.error){
                /* E-mail ainda não confirmado: o link ainda não foi
                   clicado — a pessoa volta ao e-mail e toca no link. */
                if(/Email not confirmed/i.test(String(res.error.message || ""))){
                  showFieldError("cfErr", "Ainda não confirmamos o seu e-mail. Abra o e-mail que enviamos e toque no link de confirmação primeiro.");
                  return;
                }
                showFieldError("cfErr", translateAuthErr(res.error.message)); return;
              }
              var user = (res.data && res.data.user) || null;
              markEntryChoice();
              cloudUser = user;
              lastEnteredPassword = pass;
              onCloudSignedIn();
              render();
              showLoginBackupConfirmed(user);
            }, function(){ showFieldError("cfErr", "Não foi possível conectar. Tente de novo."); });
          }catch(e){ showFieldError("cfErr", "Não foi possível entrar agora. Tente de novo."); }
        });
        document.getElementById("vcResend").addEventListener("click", function(){
          if(!ensureSb()){ toast("Sem conexão agora. Tente de novo em instantes."); return; }
          try{
            sb.auth.resend({type: "signup", email: email}).then(function(res){
              if(res && res.error){ toast("Não foi possível reenviar agora. Aguarde um pouco e tente de novo."); return; }
              toast("E-mail reenviado. Confira sua caixa de entrada e também a caixa de spam.");
            }, function(){ toast("Não foi possível reenviar agora. Tente de novo."); });
          }catch(e){ toast("Não foi possível reenviar agora. Tente de novo."); }
        });
      }
      /* 0.97 (V8): cadastro SILENCIOSO. O Supabase, com confirmação
         de e-mail ligada, deliberadamente NÃO revela se um e-mail já
         tem conta — e o app não pode revelar por ele. Tanto o erro
         "already registered" quanto o usuário falso sem identidades
         caem na MESMA tela de "confirme seu e-mail" de um cadastro
         novo: quem já tem conta e digitou a senha certa entra pelo
         botão "Já confirmei"; quem esqueceu a senha usa "Esqueci
         minha senha" na tela de login. Nada aqui diz se a conta
         existe ou não. */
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
          var termsEl = document.getElementById("lgTerms");
          if(!termsEl || !termsEl.checked){
            showFieldError("lgErr", "Para criar a conta, marque que concorda com os Termos de Uso e a Política de Privacidade.");
            if(termsEl) termsEl.focus();
            return;
          }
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
            /* 0.97 (V8): criar conta com e-mail que já tem conta NÃO
               revela nada — cai na tela de "confirme seu e-mail",
               igual a um cadastro novo. */
            if(mode === "up" && /already registered/i.test(String(res.error.message || ""))){
              showConfirmLink(email);
              return;
            }
            /* Entrar com a conta ainda não confirmada: em vez de só
               mostrar o erro, abre a tela do link para a pessoa
               abrir o e-mail e tocar no link de confirmação. */
            if(mode === "in" && /Email not confirmed/i.test(String(res.error.message || ""))){
              showConfirmLink(email);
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
               0.97 (V8): o app aceita o silêncio e mostra a MESMA
               tela de "confirme seu e-mail" — sem revelar que a conta
               já existe. Quem já tem conta e digitou a senha certa
               entra pelo "Já confirmei" daquela tela. */
            showConfirmLink(email);
            return;
          }
          if(mode === "up" && !(res.data && res.data.session)){
            /* Sem sessão = confirmação de e-mail pendente: o link de
               confirmação foi enviado no cadastro e o login só entra
               depois da confirmação. Não marca a escolha de entrada:
               ao voltar, a pessoa cai na tela de entrada para entrar. */
            showConfirmLink(email);
            return;
          }
          if(user && !isEmailConfirmed(user)){
            /* Conta criada, mas e-mail ainda não confirmado: não entra
               — abre a tela do link para confirmar. */
            try{ sb.auth.signOut(); }catch(e){}
            showConfirmLink(email);
            return;
          }
          markEntryChoice();
          cloudUser = user;
          markLoginPasswordCreated();
          onCloudSignedIn();
          render();
          showLoginBackupConfirmed(user);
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
        sb.auth.resetPasswordForEmail(email, {redirectTo: "https://yourdc.com.br/"}).then(function(res){
          if(res.error){ showFieldError("lgErr", translateAuthErr(res.error.message)); return; }
          closeSheet();
          toast("Enviamos um link para o seu e-mail: por ele você cria uma nova senha. Se o backup estiver protegido e este aparelho não tiver a chave, o app vai pedir também a sua senha de login antiga para abri-lo.");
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
    function showBackupLockedSheet(opts){
      if(!lockedEnvelope) return;
      if(!lockedFromRecovery && cloudUser && isGoogleAccountUser() && !loginPasswordConfirmed() && !(opts && opts.skipCadastro)){
        openCreateBackupPasswordPage({locked: true, cadastro: true});
        return;
      }
      /* 0.94: enquanto a página de criar senha do backup está aberta,
         esta folha não abre por cima dela. */
      if(createBackupPwOpen) return;
      /* Enquanto a tela de criar a senha nova (recuperação) está
         aberta, esta folha NÃO abre por cima dela: quem decide o que
         acontece com o backup travado é o salvamento da senha nova,
         que chama esta folha de novo ao terminar. */
      if(newPassSheetOpen) return;
      var fromRecovery = lockedFromRecovery;
      openSheet(sheetHead("Backup protegido")
        + '<div class="verify-box"><span class="v-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>'
        + (fromRecovery
            ? '<p>Sua senha nova não abre este backup. Digite sua senha de login antiga.</p></div>'
            : '<p>Digite sua senha de login.</p></div>')
        + '<div class="field" style="margin-top:14px"><label>' + (fromRecovery ? "Senha de login antiga" : "Senha de login") + '</label><input id="lkPass" type="password" autocomplete="current-password" placeholder="' + (fromRecovery ? "Sua senha de login antiga" : "Sua senha de login") + '"></div>'
        + '<div class="err-msg" id="lkErr" style="display:none"></div>'
        + '<div class="foot"><button class="btn org block" id="lkUnlock">Entrar</button></div>'
        + '<div id="lkReplaceBox" style="display:none;margin-top:14px;background:rgba(255,82,82,.10);border:1px solid var(--line);border-radius:14px;padding:14px">'
        + '<p style="margin:0 0 8px;font-size:15px;line-height:1.55"><b>Atenção: sem a senha antiga, o backup que está na nuvem não pode ser aberto — por ninguém.</b></p>'
        + '<p style="margin:0;font-size:14px;line-height:1.55;color:var(--mut)">Se você confirmar, o backup antigo é <b>apagado da nuvem e substituído</b> pelos dados que estão <b>agora neste aparelho</b>. Os dados que só existiam no backup antigo <b>se perdem para sempre</b> e não têm como voltar. Só confirme se você realmente esqueceu a senha antiga e aceita perder o backup antigo.</p>'
        + '<div class="btnrow"><button class="btn block" id="lkReplaceConfirm" style="background:var(--red);color:#fff">Entendo: apagar o backup antigo e substituir</button></div>'
        + '<div class="btnrow"><button class="btn ghost block" id="lkReplaceCancel">Voltar — não apagar nada</button></div></div>'
        + '<div class="btnrow"><button class="btn org block" id="lkNewPw">Criar nova senha</button></div>'
        + '<div class="btnrow"><button class="btn ghost block" id="lkReplace">Esqueci minha senha</button></div>'
        + ((cloudUser && !loginPasswordConfirmed()) ? '<div class="btnrow"><button class="btn ghost block" id="lkCreatePw">Cadastrar senha</button></div>' : '')
        + '<div class="btnrow"><button class="btn ghost block" id="lkLater">Agora não</button></div>');
      document.getElementById("lkLater").addEventListener("click", closeSheet);
      var lkNewBtn = document.getElementById("lkNewPw");
      if(lkNewBtn) lkNewBtn.addEventListener("click", function(){ openCreateBackupPasswordPage({locked:true, replace:true}); });
      /* 0.94: quem entrou com o Google e ainda não criou a senha do
         backup vai para a página de criar senha. */
      var lkCreateBtn = document.getElementById("lkCreatePw");
      if(lkCreateBtn) lkCreateBtn.addEventListener("click", function(){
        openCreateBackupPasswordPage({locked: true, cadastro: true});
      });
      document.getElementById("lkUnlock").addEventListener("click", function(){
        var pass = fieldVal("lkPass");
        if(!pass){ showFieldError("lkErr", "Digite sua senha de login."); return; }
        if(!ensureSb() || !subtleOk()){ showFieldError("lkErr", "Sem conexão agora. Tente de novo em instantes."); return; }
        /* 0.97 (V12): trava de tentativas — 3 erros bloqueiam. */
        var lkRem = authGuardRemainingMs();
        if(lkRem > 0){ showFieldError("lkErr", "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(lkRem) + "."); return; }
        showFieldError("lkErr", null);
        var lkBtn = document.getElementById("lkUnlock");
        if(lkBtn) lkBtn.disabled = true;
        unwrapMasterKey(pass, lockedEnvelope).then(function(k){
          if(lkBtn) lkBtn.disabled = false;
          if(!k){
            var lkG = authGuardFail();
            showFieldError("lkErr", lkG.locked
              ? "Muitas tentativas erradas. Tente de novo em " + fmtLockClock(authGuardRemainingMs()) + "."
              : (lockedFromRecovery ? "Senha de login antiga incorreta. Tente de novo." : "Senha de login incorreta. Tente de novo.") + " Tentativas restantes: " + lkG.left + " de " + AUTH_MAX_TRIES + ".");
            return;
          }
          authGuardSuccess();
          return decryptWithKey(k, lockedEnvelope).then(function(out){
            if(!out || out.locked || !out.state){ showFieldError("lkErr", "Não foi possível abrir o backup com esta senha."); return; }
            backupLocked = false;
            var env = lockedEnvelope; lockedEnvelope = null;
            /* Na recuperação, quem abriu o backup foi a senha ANTIGA;
               a senha que vale daqui para frente é a NOVA: a chave é
               embrulhada de novo com ela antes de qualquer envio, para
               o backup passar a abrir com a senha nova. */
            var newPass = recoveryNewPassword;
            lastEnteredPassword = newPass || pass;
            recoveryNewPassword = "";
            lockedFromRecovery = false;
            closeSheet();
            /* 1.2.6: conta Google antiga (marcador 1) que abriu o
               backup com a senha cadastrada: grava essa mesma senha
               como senha de login no Auth, para entrar por e-mail. */
            if(!newPass && isGoogleAccountUser() && !loginPasswordConfirmed() && ensureSb()){
              try{ sb.auth.updateUser({password: pass, data: {yourdc_login_pw: 2}}).then(function(r){
                if(!(r && r.error) && cloudUser){ cloudUser.user_metadata = cloudUser.user_metadata || {}; cloudUser.user_metadata.yourdc_login_pw = 2; }
              }, function(){}); }catch(e){}
            }
            function finishUnlock(){
              if(localDataEmpty()){
                S = normalizeState(out.state);
                syncProfileName();
                save(); render();
                /* Sobe o envelope já embrulhado com a senha nova. */
                if(newPass) uploadBackup();
                toast("Você entrou. Backup restaurado.");
              } else {
                uploadBackup();
                toast("Você entrou. Os dados deste aparelho é que valem.");
              }
            }
            if(newPass){ wrapMasterKey(newPass).then(finishUnlock, finishUnlock); }
            else finishUnlock();
          });
        });
      });
      /* "Esqueci a senha antiga" NÃO substitui nada na hora: só abre
         o aviso de que o backup antigo não pode ser aberto sem ela.
         A substituição só acontece no botão de confirmação expressa
         dentro do aviso — nunca antes. */
      document.getElementById("lkReplace").addEventListener("click", function(){
        var box = document.getElementById("lkReplaceBox");
        if(box){ box.style.display = ""; box.scrollIntoView({block: "nearest"}); }
      });
      document.getElementById("lkReplaceCancel").addEventListener("click", function(){
        var box = document.getElementById("lkReplaceBox");
        if(box) box.style.display = "none";
      });
      document.getElementById("lkReplaceConfirm").addEventListener("click", function(){
        if(!subtleOk()){ toast("Sem criptografia disponível neste aparelho agora."); return; }
        /* Confirmação expressa dada: só AGORA uma chave nova é criada
           e o estado deste aparelho sobe por cima do backup antigo. */
        var wrapPass = recoveryNewPassword || lastEnteredPassword || "";
        if(!wrapPass){ toast("Crie uma nova senha primeiro."); if(isGoogleAccountUser()) openCreateBackupPasswordPage({locked:true, replace:true}); return; }
        authGuardSuccess();
        masterKey = null; masterKeyRec = null;
        createMasterKey(wrapPass).then(function(k){
          if(!k){ toast("Não foi possível preparar a nova chave agora."); return; }
          backupLocked = false; lockedEnvelope = null;
          recoveryNewPassword = "";
          lockedFromRecovery = false;
          closeSheet();
          /* Substituição expressa, confirmada pela pessoa: sobe mesmo
             com o estado local vazio (force) — é a única exceção à
             guarda de estado vazio da 0.96 (V14). */
          uploadBackup({force: true});
          toast("Backup antigo substituído pelos dados deste aparelho, como você confirmou. Os dados que só existiam no backup antigo foram apagados.");
        });
      });
    }
    /* ============ Senha do backup (0.94) ============
       Quem entra com o Google não tem senha da conta, mas o backup
       na nuvem é criptografado com a chave embrulhada por uma senha.
       Por isso, quem entra com o Google e ainda não tem senha do
       backup vai para uma PÁGINA de criar senha (tela cheia, não um
       modal pequeno): cadastra a senha uma única vez, sem confirmação
       posterior, e essa senha passa a ser a senha do backup — é ela
       que destrava o backup nas próximas vezes, inclusive em outro
       aparelho. Contas que já existem com Gmail+senha continuam
       entrando pelo login de e-mail normalmente; o fluxo novo é só
       para quem entra pelo Google e ainda não tem senha do backup. */
    function backupPwChecks(pass){
      pass = String(pass || "");
      return {
        len: pass.length >= 8,
        upper: /[A-ZÀ-ÖØ-Þ]/.test(pass),
        lower: /[a-zà-öø-ÿ]/.test(pass)
      };
    }
    function backupPwValid(pass){
      var c = backupPwChecks(pass);
      return c.len && c.upper && c.lower;
    }
    /* Quem entrou com o Google: o provedor "google" está na lista de
       provedores da conta (mesmo padrão do boas-vindas do Google). */
    function isGoogleAccountUser(){
      var u = cloudUser;
      if(!u) return false;
      var md = u.app_metadata || {};
      var provs = md.providers || (md.provider ? [md.provider] : []);
      return provs.indexOf("google") >= 0;
    }
    /* Mesma checagem, para um usuário qualquer (não só o logado):
       usada na recuperação do PIN, onde a sessão pode ainda não
       estar em cloudUser. */
    function userIsGoogle(u){
      if(!u) return false;
      var md = u.app_metadata || {};
      var provs = md.providers || (md.provider ? [md.provider] : []);
      return provs.indexOf("google") >= 0;
    }
    /* Já existe senha do backup? Existe quando a chave-mestra foi
       embrulhada com uma senha: a cópia deste aparelho (wk) ou o
       envelope da nuvem (wk) traz a chave embrulhada. Sem wk nos
       dois, nenhuma senha de backup foi criada. */
    function hasBackupPassword(env){
      /* 1.2.2: marcador na conta (user_metadata, sem segredo) é a
         fonte que vale em qualquer aparelho; wk do aparelho/nuvem
         cobre contas antigas criadas antes do marcador. */
      var md = (cloudUser && cloudUser.user_metadata) || {};
      if(md.yourdc_login_pw) return true;
      var rec = loadDeviceKeyRec();
      if(rec && rec.wk) return true;
      if(env && env.wk) return true;
      if(lockedEnvelope && lockedEnvelope.wk) return true;
      return false;
    }
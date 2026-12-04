import ast
import re
from pathlib import Path

main = Path("app/main.py").read_text(encoding="utf-8")
match = re.search(r'^VERSION = "([^"]+)"', main, re.MULTILINE)
if not match:
    raise SystemExit("Backend VERSION marker not found")
target = match.group(1)

tree = ast.parse(main)
runtime_bridge = None
error_localization_bridge = None
for node in tree.body:
    if not isinstance(node, ast.Assign):
        continue
    names = {
        target_node.id
        for target_node in node.targets
        if isinstance(target_node, ast.Name)
    }
    if "_INDEX_ASYNC_UPDATE_BRIDGE" in names:
        runtime_bridge = ast.literal_eval(node.value)
    if "_INDEX_ERROR_LOCALIZATION_BRIDGE" in names:
        error_localization_bridge = ast.literal_eval(node.value)

if not isinstance(runtime_bridge, str) or "um-async-update-bridge-v0366" not in runtime_bridge:
    raise SystemExit("Async update frontend bridge not found in backend source")
if (
    not isinstance(error_localization_bridge, str)
    or "um-error-localization-v0373" not in error_localization_bridge
):
    raise SystemExit("Error localization frontend bridge not found in backend source")

path = Path("static/index.html")
text = path.read_text(encoding="utf-8")


def replace_once(old, new, label):
    global text
    if old not in text:
        raise SystemExit(f"Frontend marker not found: {label}")
    text = text.replace(old, new, 1)


# Active release markers.
text = re.sub(r'(\?v=)\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?', lambda m: m.group(1) + target, text)
text = re.sub(
    r'(<div class="system-info-value" id="systemInfoVersion">v)\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?(</div>)',
    lambda m: m.group(1) + target + m.group(2),
    text,
)
text = re.sub(
    r'(/update-channel\.js\?v=)\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?',
    lambda m: m.group(1) + target,
    text,
)
text = re.sub(
    r"(const UPDATE_MONITOR_VERSION = 'v)\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?(';)",
    lambda m: m.group(1) + target + m.group(2),
    text,
)

# v0.3.366: every backup phase belongs to the backup progress view.
old_image_source_backup = "  if(phase==='backup')label=imageSourceText('Backup','Backup');"
new_image_source_backup = "  if(phase.startsWith('backup'))label=imageSourceText('Backup','Backup');"
if new_image_source_backup not in text:
    replace_once(
        old_image_source_backup,
        new_image_source_backup,
        "image source backup phase label",
    )

# Manual update POSTs return immediately in v0.3.366. The small runtime bridge
# keeps the existing frontend await alive via short action-progress requests,
# avoiding reverse-proxy timeouts without rewriting the application UI logic.
if 'id="um-async-update-bridge-v0366"' not in text:
    if "</body>" not in text:
        raise SystemExit("Frontend marker not found: closing body")
    text = text.replace("</body>", runtime_bridge + "\n</body>", 1)

# v0.3.373: every user-visible backend error passes through one shared
# localization bridge. Keep it after the async update bridge so errors raised by
# the background-update compatibility wrapper are translated as well.
error_bridge_pattern = re.compile(
    r'<script id="um-error-localization-v\d+">.*?</script>',
    re.DOTALL,
)
if error_bridge_pattern.search(text):
    text = error_bridge_pattern.sub(
        lambda _match: error_localization_bridge,
        text,
        count=1,
    )
else:
    if "</body>" not in text:
        raise SystemExit("Frontend marker not found: closing body for error localization")
    text = text.replace(
        "</body>",
        error_localization_bridge + "\n</body>",
        1,
    )

# Older migration guard kept idempotent.
old_error = """  const storedAutoError=(
    policy.auto_enabled
    &&policy.last_auto_result==='error'
    &&String(policy.last_auto_error||'').trim()
"""
new_error = """  const storedAutoError=(
    !isChecking
    &&policy.auto_enabled
    &&policy.last_auto_result==='error'
    &&String(policy.last_auto_error||'').trim()
"""
if new_error not in text:
    replace_once(old_error, new_error, "stored auto error")

# v0.3.364 inline running-backup cancellation UI.
legacy_style = """<style id="um-backup-cancel-v0363">
.backup-cancel-running-button{
    width:auto;align-self:center;margin-top:-12px;margin-bottom:12px;
    padding:5px 8px;border:1px solid rgba(214,82,82,.62);border-radius:7px;
    background:rgba(151,42,42,.12);color:#ffb2ad;font:inherit;
    font-size:9.4px;font-weight:800;letter-spacing:.025em;white-space:nowrap;cursor:pointer;
}
.backup-cancel-running-button:hover:not(:disabled){border-color:rgba(231,101,101,.78);background:rgba(163,47,47,.20);color:#ffd0cd}
.backup-cancel-running-button:disabled{opacity:.58;cursor:wait}
.backup-cancel-running-button[hidden]{display:none!important}
</style>"""
inline_style = """<style id="um-backup-cancel-v0364">
/* v0.3.364: the existing update progress button is also the running-backup cancel control. */
.update-install-button.backup-cancel-inline{
    opacity:1!important;
    cursor:pointer!important;
    border-color:rgba(255,180,84,.82);
}
.update-install-button.backup-cancel-inline:hover:not(:disabled){
    border-color:rgba(231,101,101,.82);
    background:rgba(163,47,47,.16);
    color:#ffd0cd;
}
.update-install-button.backup-cancel-inline.is-cancelling{
    cursor:wait!important;
    border-color:rgba(231,101,101,.62);
    color:#ffb2ad;
}
</style>"""
if legacy_style in text:
    replace_once(legacy_style, inline_style, "inline backup cancel style")
elif 'id="um-backup-cancel-v0364"' not in text:
    raise SystemExit("Frontend marker not found: inline backup cancel style")

old_de = "backupCancelRunning:'BACKUP ABBRECHEN', backupCancelling:"
new_de = "backupCancelRunning:'Backup abbrechen', backupCancelInline:'{progress} % · Backup abbrechen', backupCancelling:"
if new_de not in text:
    replace_once(old_de, new_de, "German inline backup cancellation translation")

old_en = "backupCancelRunning:'CANCEL BACKUP', backupCancelling:"
new_en = "backupCancelRunning:'Cancel backup', backupCancelInline:'{progress} % · Cancel backup', backupCancelling:"
if new_en not in text:
    replace_once(old_en, new_en, "English inline backup cancellation translation")

# v0.3.373: backup cancellation was added after the original five-language
# translation layer. Fill the five new keys for French, Portuguese and Spanish
# before getUiLocale() so the normal dictionary audit sees the final runtime
# dictionaries exactly as the browser does.
backup_cancel_i18n_marker = "/* um-backup-cancel-i18n-v0373 */"
if backup_cancel_i18n_marker not in text:
    translation_insert = """/* um-backup-cancel-i18n-v0373 */
Object.assign(translations.fr,{
  backupCancelFailed:"Impossible d’annuler la sauvegarde : {error}",
  backupCancelInline:"{progress} % · Annuler la sauvegarde",
  backupCancelRunning:"Annuler la sauvegarde",
  backupCancelled:"La sauvegarde a été annulée. La mise à jour n’a pas démarré.",
  backupCancelling:"ANNULATION DE LA SAUVEGARDE…"
});
Object.assign(translations.pt,{
  backupCancelFailed:"Não foi possível cancelar a cópia de segurança: {error}",
  backupCancelInline:"{progress} % · Cancelar cópia de segurança",
  backupCancelRunning:"Cancelar cópia de segurança",
  backupCancelled:"A cópia de segurança foi cancelada. A atualização não foi iniciada.",
  backupCancelling:"A CANCELAR CÓPIA DE SEGURANÇA…"
});
Object.assign(translations.es,{
  backupCancelFailed:"No se pudo cancelar la copia de seguridad: {error}",
  backupCancelInline:"{progress} % · Cancelar copia de seguridad",
  backupCancelRunning:"Cancelar copia de seguridad",
  backupCancelled:"La copia de seguridad se canceló. La actualización no se inició.",
  backupCancelling:"CANCELANDO COPIA DE SEGURIDAD…"
});

"""
    get_locale_marker = "function getUiLocale(){"
    if get_locale_marker not in text:
        raise SystemExit("Frontend marker not found: getUiLocale")
    text = text.replace(get_locale_marker, translation_insert + get_locale_marker, 1)

legacy_button = """  const backupCancelButton=`<button class="backup-cancel-running-button" type="button" data-backup-cancel-stack="${esc(app.stack_key)}" hidden>${esc(t('backupCancelRunning'))}</button>`;
"""
if legacy_button in text:
    text = text.replace(legacy_button, "", 1)

old_actions = '<div class="update-card-actions">${cardActionButton}${backupCancelButton}<button class="update-details-button"'
new_actions = '<div class="update-card-actions">${cardActionButton}<button class="update-details-button"'
if old_actions in text:
    replace_once(old_actions, new_actions, "remove separate backup cancel placement")

old_apply_start = "function applyActionProgressToDom(stackKey){"
old_apply_end = "\n\nasync function refreshActionProgress(stackKey){"
new_apply = """function applyActionProgressToDom(stackKey){
  const key=String(stackKey||'');
  const info=state.actionProgress.get(key);

  document.querySelectorAll('[data-progress-stack]').forEach(button=>{
    if(String(button.dataset.progressStack||'')!==key)return;

    const kind=String(button.dataset.progressKind||'');
    const busy=kind==='update'
      ? state.updatingApps.has(key)
      :(kind==='restore'
        ? state.restoringApps.has(key)
        : state.uninstallingApps.has(key));
    if(!busy)return;

    const value=Number(info&&info.progress);
    const hasPercent=!!(info&&info.kind===kind&&info.determinate&&Number.isFinite(value));
    const progress=hasPercent?Math.max(0,Math.min(100,Math.round(value))):null;
    const cancellable=!!(
      kind==='update'
      &&info
      &&info.kind==='update'
      &&!info.finished
      &&info.backup_cancel_available
    );
    const requested=!!(cancellable&&info.backup_cancel_requested);

    button.classList.toggle('has-percent',hasPercent);
    if(hasPercent){
      button.style.setProperty('--action-progress',progress+'%');
    }else{
      button.style.removeProperty('--action-progress');
    }

    if(cancellable){
      const label=requested
        ?t('backupCancelling')
        :(progress===null
          ?t('backupCancelRunning')
          :t('backupCancelInline').replace('{progress}',progress));
      button.dataset.backupCancelInline=key;
      button.classList.add('backup-cancel-inline');
      button.classList.toggle('is-cancelling',requested);
      button.disabled=requested;
      button.textContent=label;
      button.title=label;
      button.setAttribute('aria-label',label);
      return;
    }

    delete button.dataset.backupCancelInline;
    button.classList.remove('backup-cancel-inline','is-cancelling');
    button.removeAttribute('title');
    button.removeAttribute('aria-label');
    button.disabled=true;
    button.textContent=actionProgressLabel(kind,progress,String(info&&info.phase||''));
  });
}"""
if "data-backup-cancel-inline" not in text:
    start = text.find(old_apply_start)
    end = text.find(old_apply_end, start)
    if start < 0 or end < 0:
        raise SystemExit("Frontend marker not found: action progress function")
    text = text[:start] + new_apply + text[end:]

old_click = """document.addEventListener('click',event=>{
  const button=event.target&&event.target.closest?event.target.closest('[data-backup-cancel-stack]'):null;
  if(!button)return;
  event.preventDefault();
  event.stopPropagation();
  cancelBackupForStack(String(button.dataset.backupCancelStack||''));
});"""
new_click = """document.addEventListener('click',event=>{
  const button=event.target&&event.target.closest?event.target.closest('[data-backup-cancel-inline]'):null;
  if(!button)return;
  event.preventDefault();
  event.stopImmediatePropagation();
  cancelBackupForStack(String(button.dataset.backupCancelInline||''));
},true);"""
if old_click in text:
    replace_once(old_click, new_click, "inline backup cancellation click handler")

for marker in ("data-backup-cancel-inline", "backupCancelInline", "backup_cancel_available", "/api/backup-cancel"):
    if marker not in text:
        raise SystemExit(f"Frontend marker not found: {marker}")
if "data-backup-cancel-stack" in text or "backup-cancel-running-button" in text:
    raise SystemExit("Legacy separate backup-cancel button is still present")


# v0.3.368: visually interpolate only between backend-confirmed backup values.
# The displayed percentage never advances beyond /api/action-progress.
text = text.replace("transition: width .22s linear;", "transition: width .10s linear;")

smooth_helpers = r"""const actionProgressTimers=new Map();
const backupProgressVisuals=new Map();

function resetBackupProgressVisual(stackKey,active=false){
  const key=String(stackKey||'');
  const current=backupProgressVisuals.get(key);
  if(current&&current.raf)cancelAnimationFrame(current.raf);
  backupProgressVisuals.delete(key);
  if(active){
    backupProgressVisuals.set(key,{
      current:0,
      target:0,
      raf:0,
      lastTs:performance.now()
    });
  }
}

function scheduleBackupProgressVisual(stackKey){
  const key=String(stackKey||'');
  const visual=backupProgressVisuals.get(key);
  if(!visual||visual.raf||visual.current>=visual.target)return;

  visual.raf=requestAnimationFrame(ts=>{
    const live=backupProgressVisuals.get(key);
    if(!live)return;
    live.raf=0;

    const previousTs=Number(live.lastTs||ts);
    const elapsed=Math.max(0.008,Math.min(0.080,(ts-previousTs)/1000));
    live.lastTs=ts;

    const remaining=Math.max(0,live.target-live.current);
    const speed=Math.min(140,Math.max(45,remaining*2.2));
    live.current=Math.min(live.target,live.current+(speed*elapsed));
    backupProgressVisuals.set(key,live);

    applyActionProgressToDom(key);

    if(live.current+0.01<live.target){
      scheduleBackupProgressVisual(key);
    }else{
      live.current=live.target;
      backupProgressVisuals.set(key,live);
      applyActionProgressToDom(key);
    }
  });
}

function smoothConfirmedBackupProgress(stackKey,info,kind,rawProgress){
  const key=String(stackKey||'');
  const phase=String(info&&info.phase||'');
  const isBackup=kind==='update'&&phase.startsWith('backup');

  if(!isBackup||rawProgress===null){
    resetBackupProgressVisual(key,false);
    return rawProgress;
  }

  let visual=backupProgressVisuals.get(key);
  if(!visual){
    visual={
      current:rawProgress,
      target:rawProgress,
      raf:0,
      lastTs:performance.now()
    };
  }

  if(rawProgress+1<visual.current){
    if(visual.raf)cancelAnimationFrame(visual.raf);
    visual.current=rawProgress;
    visual.target=rawProgress;
    visual.raf=0;
    visual.lastTs=performance.now();
  }else{
    visual.target=Math.max(visual.target,rawProgress);
  }

  backupProgressVisuals.set(key,visual);
  scheduleBackupProgressVisual(key);
  return Math.max(0,Math.min(100,Math.round(visual.current)));
}"""

if "const backupProgressVisuals=new Map();" not in text:
    replace_once(
        "const actionProgressTimers=new Map();",
        smooth_helpers,
        "smooth backup progress helpers",
    )

old_stop = """function stopActionProgressPolling(stackKey){
  const key=String(stackKey||'');
  const timer=actionProgressTimers.get(key);
  if(timer){
    clearInterval(timer);
    actionProgressTimers.delete(key);
  }
}"""
new_stop = """function stopActionProgressPolling(stackKey){
  const key=String(stackKey||'');
  const timer=actionProgressTimers.get(key);
  if(timer){
    clearInterval(timer);
    actionProgressTimers.delete(key);
  }
  resetBackupProgressVisual(key,false);
}"""
if new_stop not in text:
    replace_once(old_stop, new_stop, "smooth backup polling cleanup")

old_progress = """    const value=Number(info&&info.progress);
    const hasPercent=!!(info&&info.kind===kind&&info.determinate&&Number.isFinite(value));
    const progress=hasPercent?Math.max(0,Math.min(100,Math.round(value))):null;"""
new_progress = """    const value=Number(info&&info.progress);
    const hasPercent=!!(info&&info.kind===kind&&info.determinate&&Number.isFinite(value));
    const rawProgress=hasPercent?Math.max(0,Math.min(100,Math.round(value))):null;
    const progress=hasPercent
      ?smoothConfirmedBackupProgress(key,info,kind,rawProgress)
      :rawProgress;"""
if new_progress not in text:
    replace_once(old_progress, new_progress, "smoothed confirmed backup value")

old_start = """  state.actionProgress.set(key,{
    kind,
    progress:null,
    determinate:false,
    finished:false,
    phase:String(initialPhase||'')
  });
  applyActionProgressToDom(key);"""
new_start = """  state.actionProgress.set(key,{
    kind,
    progress:null,
    determinate:false,
    finished:false,
    phase:String(initialPhase||'')
  });
  resetBackupProgressVisual(
    key,
    kind==='update'&&String(initialPhase||'').startsWith('backup')
  );
  applyActionProgressToDom(key);"""
if new_start not in text:
    replace_once(old_start, new_start, "smooth backup initial state")

for marker in ("backupProgressVisuals","smoothConfirmedBackupProgress","requestAnimationFrame"):
    if marker not in text:
        raise SystemExit(f"Frontend marker not found: {marker}")



# v0.3.393: ZimaOS can report an uninstall complete while leaving AppData
# behind. Surface a clear, localized warning if the independently checked
# cleanup is partial or cannot be verified. This changes no card geometry.
uninstall_old = """    await api('/api/app-uninstall',{
      method:'POST',
      body:JSON.stringify({
        stack_key:app.stack_key,
        delete_config_folder:!!deleteFolder
      })
    });

    // No second success message below the card.
"""
uninstall_new = """    const uninstallResult=await api('/api/app-uninstall',{
      method:'POST',
      body:JSON.stringify({
        stack_key:app.stack_key,
        delete_config_folder:!!deleteFolder
      })
    });

    // A removed app can still leave AppData behind. Do not claim complete
    // data cleanup when the verified result is incomplete or uncertain.
    const cleanup=uninstallResult&&uninstallResult.data_cleanup;
    if(deleteFolder&&cleanup&&cleanup.status!=='complete'){
      const messages={
        de:'Die App wurde deinstalliert, aber nicht alle Datenordner konnten nachweislich entfernt werden. Bitte AppData prüfen.',
        en:'The app was uninstalled, but not every data folder could be confirmed removed. Check AppData.',
        fr:'L’application a été désinstallée, mais tous les dossiers de données n’ont pas pu être supprimés ou vérifiés. Vérifiez AppData.',
        pt:'A aplicação foi desinstalada, mas não foi possível confirmar a remoção de todas as pastas de dados. Verifique AppData.',
        es:'La aplicación se desinstaló, pero no se pudo confirmar la eliminación de todas las carpetas de datos. Revisa AppData.'
      };
      const folderNames=[
        ...(cleanup.skipped||[]).map(row=>String(row&&row.folder||'')),
        ...(cleanup.failed||[]).map(row=>String(row&&row.folder||''))
      ].filter(Boolean);
      const details=folderNames.length?'\\\\n/DATA/AppData: '+[...new Set(folderNames)].join(', '):'';
      const title={de:'Deinstallation abgeschlossen',en:'Uninstall completed',fr:'Désinstallation terminée',pt:'Desinstalação concluída',es:'Desinstalación completada'};
      const text=(messages[state.language]||messages.en);
      const reasons=[...(cleanup.skipped||[]),...(cleanup.failed||[])].map(row=>{
        const folder=String(row&&row.folder||'').trim();
        const reason=String(row&&row.reason||'').trim();
        return [folder?'/DATA/AppData/'+folder:'',reason].filter(Boolean).join(' — ');
      }).filter(Boolean);
      const shade=document.createElement('div');
      shade.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:2147483640;display:flex;align-items:center;justify-content:center;padding:20px';
      const panel=document.createElement('section');
      panel.setAttribute('role','alertdialog');
      panel.setAttribute('aria-modal','true');
      panel.style.cssText='background:#151e27;border:1px solid #32516e;border-radius:14px;color:#e6eef7;width:min(480px,100%);padding:24px;box-shadow:0 24px 80px #0009;text-align:center';
      const head=document.createElement('h3');
      head.style.cssText='margin:0 0 14px;font-size:18px';
      head.textContent=title[state.language]||title.en;
      const message=document.createElement('p');
      message.style.cssText='line-height:1.5;white-space:pre-wrap;font-size:14px';
      message.textContent=text;
      panel.append(head,message);
      if(reasons.length){
        const detail=document.createElement('pre');
        detail.style.cssText='text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 inherit;background:#0c1520;border-radius:8px;padding:12px;max-height:180px;overflow:auto';
        detail.textContent=reasons.join('\\n');
        panel.append(detail);
      }
      const button=document.createElement('button');
      button.type='button';
      button.textContent='OK';
      button.style.cssText='margin-top:18px;background:#2569a5;color:white;border:0;border-radius:8px;padding:9px 32px;cursor:pointer';
      button.onclick=()=>shade.remove();
      panel.append(button);
      shade.append(panel);
      document.body.append(shade);
      button.focus();
    }

    // No second success message below the card.
"""
if "const cleanup=uninstallResult&&uninstallResult.data_cleanup;" not in text:
    replace_once(uninstall_old, uninstall_new, "checked AppData uninstall warning")

# Refresh the already-injected legacy warning on existing installations.
# The original migration guard above does not run once the warning exists.
legacy_alert = "      window.alert((messages[state.language]||messages.en)+details);"
if legacy_alert in text:
    new_alert = uninstall_new.split("      const title=", 1)[1].split("\\n    }", 1)[0]
    text = text.replace(legacy_alert, "      const title=" + new_alert, 1)
if legacy_alert in text:
    raise SystemExit("Legacy browser alert survived uninstall dialog migration")



# Retain the "Delete app folders" checkbox across card re-renders until the
# uninstall really completes. Event delegation survives replacement of cards.
folder_state_marker = "const uninstallFolderSelection=new Map();"
if folder_state_marker not in text:
    old = "let pendingUninstallAction=null;"
    new = """const uninstallFolderSelection=new Map();
document.addEventListener('change',event=>{
  const checkbox=event.target&&event.target.closest?event.target.closest('[data-uninstall-folder-index]'):null;
  if(!checkbox)return;
  const button=checkbox.closest('.uninstall-panel')?.querySelector('[data-progress-stack]');
  const key=String(button?.dataset.progressStack||'');
  if(!key)return;
  uninstallFolderSelection.set(key,!!checkbox.checked);
});
let pendingUninstallAction=null;"""
    replace_once(old,new,"persistent uninstall folder selection")

checkbox_old = '<input type="checkbox" data-uninstall-folder-index="${index}" ${blocked?\'disabled\':\'\'}>'
checkbox_new = '<input type="checkbox" data-uninstall-folder-index="${index}" ${uninstallFolderSelection.get(String(app.stack_key))?\'checked\':\'\'} ${blocked?\'disabled\':\'\'}>'
if checkbox_new not in text:
    replace_once(checkbox_old,checkbox_new,"checked uninstall folder across renders")

request_old = "  const deleteFolder=!!(checkbox&&checkbox.checked);"
request_new = "  const deleteFolder=checkbox?!!checkbox.checked:!!uninstallFolderSelection.get(String(app.stack_key));"
if request_new not in text:
    replace_once(request_old,request_new,"read preserved folder choice")

if "uninstallFolderSelection.delete(String(app.stack_key));" not in text:
    old = "    // No second success message below the card."
    new = "    uninstallFolderSelection.delete(String(app.stack_key));\n\n" + old
    replace_once(old,new,"clear folder choice after successful uninstall")


# Migrate the already-injected checkbox handler from index lookups to the
# stable stack key. A previous release rendered the first variant once.
legacy_folder_handler = """  const index=Number(checkbox.dataset.uninstallFolderIndex);
  const app=state.apps&&state.apps[index];
  if(!app||!app.stack_key)return;
  uninstallFolderSelection.set(String(app.stack_key),!!checkbox.checked);"""
stable_folder_handler = """  const button=checkbox.closest('.uninstall-panel')?.querySelector('[data-progress-stack]');
  const key=String(button?.dataset.progressStack||'');
  if(!key)return;
  uninstallFolderSelection.set(key,!!checkbox.checked);"""
if legacy_folder_handler in text:
    replace_once(legacy_folder_handler, stable_folder_handler, "stable uninstall checkbox state")
if folder_state_marker in text and stable_folder_handler not in text:
    raise SystemExit("Uninstall folder state handler has not been migrated")

# Repair an extra closing brace inserted during the v0.3.413
# uninstall-dialog migration. It prevents the entire main UI script from parsing.
broken_uninstall_tail = """    // No second success message below the card.

    }

    // No second success message below the card."""
fixed_uninstall_tail = "    // No second success message below the card."
if broken_uninstall_tail in text:
    replace_once(broken_uninstall_tail, fixed_uninstall_tail, "uninstall dialog stray brace")
if broken_uninstall_tail in text:
    raise SystemExit("Uninstall dialog syntax repair failed")

# Keep supplementary version changes distinct from the main app.
# All changes are idempotent because this script also runs after every release.
old_details = '${details}${renderUpdateChannelEntry(app)}'
new_details = "${details}${typeof renderSupplementalVersionNotice==='function'?renderSupplementalVersionNotice(app):''}${renderUpdateChannelEntry(app)}"
if new_details not in text:
    replace_once(old_details, new_details, "separate sidecar version notice")

old_fallback = """  if(appEffectiveUpdateCount(app)>0){
    for(const item of items){
      const available=String(itemAvailable(item)||'').trim();"""
new_fallback = """  if(appEffectiveUpdateCount(app)>0){
    const primaryRefs=new Set(
      Array.isArray(app.version_group&&app.version_group.image_refs)
        ? app.version_group.image_refs.map(value=>String(value||'').trim()).filter(Boolean)
        : []
    );
    for(const item of items){
      if(primaryRefs.size&&!primaryRefs.has(String(item.image_ref||'').trim()))continue;
      const available=String(itemAvailable(item)||'').trim();"""
if new_fallback not in text:
    replace_once(old_fallback, new_fallback, "prevent sidecar version in main version field")

old_policy_stats = '<span class="${Number(app.update_count)>0?\'has-update\':\'\'}"><strong>${Number(app.update_count)||0}</strong> ${esc(Number(app.update_count)===1?t(\'updateSingular\'):t(\'updatePlural\'))}</span>'
new_policy_stats = '<span class="${appEffectiveUpdateCount(app)>0?\'has-update\':\'\'}"><strong>${appEffectiveUpdateCount(app)}</strong> ${esc(appEffectiveUpdateCount(app)===1?t(\'updateSingular\'):t(\'updatePlural\'))}</span>'
if new_policy_stats not in text:
    replace_once(old_policy_stats, new_policy_stats, "policy summary uses actionable update count")


path.write_text(text, encoding="utf-8")

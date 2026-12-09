/* Update Monitor 0.3.433-beta.10 — optional, GPU-friendly holiday snowfall.
 * Purely visual; no Docker, scan, network, or backend operations.
 * Preference is local to this browser and disabled by default.
 */
(function () {
  'use strict';
  if (window.__umHolidaySnowInstalled) return;
  window.__umHolidaySnowInstalled = true;

  var KEY = 'updateMonitorHolidaySnowEnabled';
  var SANTA_KEY = 'updateMonitorHolidaySantaEnabled';
  var santa = null;
  var LANG_KEY = 'updateMonitorLanguage';
  var layer = null;
  var motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var translations = {
    de: {
      title: '❄ Weihnachtlicher Schneefall',
      help: 'Schneeflocken über dem Bildschirm anzeigen. Standardmäßig aus; nur für diesen Browser.',
      on: 'Schneefall einschalten',
      off: 'Schneefall ausschalten'
    },
    en: {
      title: '❄ Holiday snowfall',
      help: 'Show snowflakes across the screen. Off by default; saved in this browser only.',
      on: 'Turn snowfall on',
      off: 'Turn snowfall off'
    },
    fr: {
      title: '❄ Neige de Noël',
      help: 'Afficher des flocons sur l’écran. Désactivé par défaut ; réglage local à ce navigateur.',
      on: 'Activer la neige',
      off: 'Désactiver la neige'
    },
    pt: {
      title: '❄ Neve de Natal',
      help: 'Mostrar flocos de neve no ecrã. Desativado por predefinição; apenas neste navegador.',
      on: 'Ativar a neve',
      off: 'Desativar a neve'
    },
    es: {
      title: '❄ Nieve navideña',
      help: 'Mostrar copos de nieve en la pantalla. Desactivado por defecto; solo en este navegador.',
      on: 'Activar la nieve',
      off: 'Desactivar la nieve'
    }
  };

  var santaTitles = {
    de: 'Weihnachtsmann',
    en: 'Walking Santa',
    fr: 'Père Noël animé',
    pt: 'Pai Natal animado',
    es: 'Papá Noel animado'
  };

  function locale() {
    var selector = document.getElementById('languageSelect');
    var selected = selector && selector.value;
    var active = '';
    try {
      if (typeof window.getUiLocale === 'function') active = window.getUiLocale();
    } catch (_error) {}
    var value = String(
      selected || active || localStorage.getItem(LANG_KEY) ||
      document.documentElement.lang || 'de'
    ).toLowerCase().split('-')[0];
    return translations[value] ? value : 'de';
  }

  function isEnabled(key) {
    try { return localStorage.getItem(key || KEY) === 'true'; }
    catch (_error) { return false; }
  }

  function isMotionReduced() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function installStyles() {
    if (document.getElementById('um-holiday-snow-style')) return;
    var style = document.createElement('style');
    style.id = 'um-holiday-snow-style';
    style.textContent = [
      '.um-holiday-setting{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 12px;}',
      '.um-holiday-setting .um-holiday-label{grid-column:1;grid-row:1;min-width:0;font:inherit;color:var(--text,#d7e0e8);}',
      '.um-holiday-setting .um-holiday-hint{grid-column:1 / -1;font-size:12px;line-height:1.45;color:var(--muted,#718091);}',
      '.um-holiday-setting .um-holiday-toggle-wrap{grid-column:2;grid-row:1;position:relative;width:36px;height:21px;display:inline-flex;align-items:center;flex-shrink:0;}',
      '.um-holiday-setting .um-holiday-toggle-wrap input[type=checkbox]{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;z-index:2;cursor:pointer;}',
      '.um-holiday-setting .um-holiday-track{display:block;width:36px;height:21px;border:1px solid rgba(126,149,173,.60);border-radius:999px;background:rgba(57,73,91,.85);position:relative;transition:background .16s ease,border-color .16s ease;pointer-events:none;}',
      '.um-holiday-setting .um-holiday-track::before{content:"";position:absolute;left:2px;top:2px;width:15px;height:15px;border-radius:50%;background:#eef3f8;box-shadow:0 1px 3px rgba(0,0,0,.24);transition:transform .16s ease;}',
      '.um-holiday-setting .um-holiday-toggle-wrap input[type=checkbox]:checked + .um-holiday-track{background:#356e8f;border-color:#70b9d8;}',
      '.um-holiday-setting .um-holiday-toggle-wrap input[type=checkbox]:checked + .um-holiday-track::before{transform:translateX(15px);}',
      '.um-holiday-setting .um-holiday-toggle-wrap input[type=checkbox]:focus-visible + .um-holiday-track{outline:2px solid #8cc9ff;outline-offset:3px;}',
      '#umHolidaySnowLayer{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;overflow:hidden;pointer-events:none;user-select:none;z-index:9999;contain:layout style paint;}',
      '#umHolidaySnowLayer .um-holiday-flake{position:absolute;top:0;display:block;line-height:1;color:#eaf6ff;text-shadow:0 0 7px rgba(173,218,255,.32);animation:um-holiday-fall var(--um-snow-duration) linear infinite;animation-delay:var(--um-snow-delay);will-change:transform;}',
      '@keyframes um-holiday-fall{from{transform:translate3d(0,-14vh,0) rotate(0deg);}to{transform:translate3d(var(--um-snow-drift),115vh,0) rotate(235deg);}}',
      '@media(max-width:700px){#umHolidaySnowLayer .um-holiday-flake:nth-child(n+15){display:none;}}',
      '@media(prefers-reduced-motion:reduce){#umHolidaySnowLayer{display:none!important;}}'
    ].join('');
    document.head.appendChild(style);
  }

  function removeSnow() {
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = null;
    var old = document.getElementById('umHolidaySnowLayer');
    if (old) old.remove();
  }

  function makeSnow() {
    if (layer || !isEnabled() || document.hidden || isMotionReduced()) return;
    layer = document.createElement('div');
    layer.id = 'umHolidaySnowLayer';
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('role', 'presentation');

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < 24; i++) {
      var flake = document.createElement('span');
      flake.className = 'um-holiday-flake';
      flake.textContent = (i % 3 === 0) ? '❅' : '❄';
      flake.style.left = (Math.random() * 98).toFixed(1) + '%';
      flake.style.fontSize = (8 + Math.random() * 10).toFixed(1) + 'px';
      flake.style.opacity = (0.25 + Math.random() * 0.38).toFixed(2);
      flake.style.setProperty('--um-snow-duration', (13 + Math.random() * 12).toFixed(1) + 's');
      flake.style.setProperty('--um-snow-delay', (-Math.random() * 25).toFixed(1) + 's');
      flake.style.setProperty('--um-snow-drift', (Math.random() * 120 - 60).toFixed(0) + 'px');
      fragment.appendChild(flake);
    }
    layer.appendChild(fragment);
    document.body.appendChild(layer);
  }

  function syncVisual() {
    if (isEnabled() && !document.hidden && !isMotionReduced()) {
      makeSnow();
    } else {
      removeSnow();
    }
  }

  function syncSanta() {
    var visible = isEnabled(SANTA_KEY) && !document.hidden && !isMotionReduced();
    if (visible && !santa && window.createHolidaySanta) {
      santa = window.createHolidaySanta();
      if (santa) document.body.appendChild(santa.element);
    } else if (!visible && santa) {
      santa.stop();
      santa = null;
    }
  }

  function syncEffects() {
    syncVisual();
    syncSanta();
  }

  function updateTexts() {
    var label = document.getElementById('holidaySnowLabel');
    var hint = document.getElementById('holidaySnowHint');
    var toggle = document.getElementById('holidaySnowToggle');
    if (!label || !toggle) return;
    var copy = translations[locale()];
    label.textContent = copy.title;
    if (hint) hint.textContent = copy.help;
    toggle.checked = isEnabled();
    toggle.setAttribute('aria-label', toggle.checked ? copy.off : copy.on);
    var santaToggle = document.getElementById('holidaySantaToggle');
    if (santaToggle) {
      document.getElementById('holidaySantaLabel').textContent = santaTitles[locale()];
      santaToggle.checked = isEnabled(SANTA_KEY);
    }
  }

  function installSetting() {
    if (document.getElementById('holidaySnowSetting')) {
      updateTexts();
      return;
    }
    var anchor = document.getElementById('gridLayoutSetting');
    if (!anchor) {
      var timeFormat = document.getElementById('timeFormatSelect');
      anchor = timeFormat && timeFormat.closest('.setting');
    }
    if (!anchor) return;

    var setting = document.createElement('div');
    setting.id = 'holidaySnowSetting';
    setting.className = 'setting um-holiday-setting';
    setting.innerHTML =
      '<label class="um-holiday-label" id="holidaySnowLabel" for="holidaySnowToggle"></label>' +
      '<div class="um-holiday-toggle-wrap">' +
      '<input type="checkbox" id="holidaySnowToggle" aria-describedby="holidaySnowHint">' +
      '<span class="um-holiday-track" aria-hidden="true"></span>' +
      '</div>' +
      '<div class="um-holiday-hint" id="holidaySnowHint"></div>';
    anchor.insertAdjacentElement('afterend', setting);
    var toggle = document.getElementById('holidaySnowToggle');
    toggle.addEventListener('change', function () {
      try { localStorage.setItem(KEY, toggle.checked ? 'true' : 'false'); }
      catch (_error) { /* Local preferences may be disabled in private mode. */ }
      updateTexts();
      syncVisual();
    });
    if (window.createHolidaySanta) {
      var santaSetting = document.createElement('div');
      santaSetting.id = 'holidaySantaSetting';
      santaSetting.className = 'setting um-holiday-setting';
      santaSetting.innerHTML =
        '<label class="um-holiday-label" id="holidaySantaLabel" for="holidaySantaToggle"></label>' +
        '<div class="um-holiday-toggle-wrap"><input type="checkbox" id="holidaySantaToggle">' +
        '<span class="um-holiday-track" aria-hidden="true"></span></div>';
      setting.insertAdjacentElement('afterend', santaSetting);
      document.getElementById('holidaySantaToggle').addEventListener('change', function (event) {
        try { localStorage.setItem(SANTA_KEY, String(event.target.checked)); }
        catch (_error) {}
        updateTexts();
        syncSanta();
      });
    }
    updateTexts();
  }

  function init() {
    installStyles();
    installSetting();
    syncEffects();
    var languageSelect = document.getElementById('languageSelect');
    if (languageSelect) languageSelect.addEventListener('change', updateTexts);
    document.addEventListener('visibilitychange', syncEffects, {passive: true});
    window.addEventListener('storage', function (event) {
      if (event.key === KEY || event.key === SANTA_KEY || event.key === LANG_KEY || event.key === null) {
        updateTexts();
        syncEffects();
      }
    });
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', syncEffects);
      } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(syncEffects);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {once:true});
  } else {
    init();
  }
})();

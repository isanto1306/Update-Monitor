/* Update Monitor 0.3.433-beta.14 — optional, GPU-friendly holiday snowfall.
 * Purely visual; no Docker, scan, network, or backend operations.
 * Preference is local to this browser and disabled by default.
 */
(function () {
  'use strict';
  if (window.__umHolidaySnowInstalled) return;
  window.__umHolidaySnowInstalled = true;

  var KEY = 'updateMonitorHolidaySnowEnabled';
  var LANG_KEY = 'updateMonitorLanguage';
  var sliders = [
    {id: 'holidaySnowSize', key: 'updateMonitorHolidaySnowSize', min: 6, max: 28, initial: 13, unit: ' px'},
    {id: 'holidaySnowCount', key: 'updateMonitorHolidaySnowCount', min: 6, max: 48, initial: 24, unit: ''}
  ];
  var layer = null;
  var motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var translations = {
    de: {
      sliders: ['Flockengröße', 'Flockenanzahl'],
      title: '❄ Weihnachtlicher Schneefall',
      help: 'Schneeflocken über dem Bildschirm anzeigen. Standardmäßig aus; nur für diesen Browser.',
      on: 'Schneefall einschalten',
      off: 'Schneefall ausschalten'
    },
    en: {
      sliders: ['Flake size', 'Number of flakes'],
      title: '❄ Holiday snowfall',
      help: 'Show snowflakes across the screen. Off by default; saved in this browser only.',
      on: 'Turn snowfall on',
      off: 'Turn snowfall off'
    },
    fr: {
      sliders: ['Taille des flocons', 'Nombre de flocons'],
      title: '❄ Neige de Noël',
      help: 'Afficher des flocons sur l’écran. Désactivé par défaut ; réglage local à ce navigateur.',
      on: 'Activer la neige',
      off: 'Désactiver la neige'
    },
    pt: {
      sliders: ['Tamanho dos flocos', 'Número de flocos'],
      title: '❄ Neve de Natal',
      help: 'Mostrar flocos de neve no ecrã. Desativado por predefinição; apenas neste navegador.',
      on: 'Ativar a neve',
      off: 'Desativar a neve'
    },
    es: {
      sliders: ['Tamaño de los copos', 'Número de copos'],
      title: '❄ Nieve navideña',
      help: 'Mostrar copos de nieve en la pantalla. Desactivado por defecto; solo en este navegador.',
      on: 'Activar la nieve',
      off: 'Desactivar la nieve'
    }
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

  function isEnabled() {
    try { return localStorage.getItem(KEY) === 'true'; }
    catch (_error) { return false; }
  }

  function sliderValue(slider) {
    try {
      var stored = localStorage.getItem(slider.key);
      var value = Number(stored);
      if (stored && Number.isInteger(value) && value >= slider.min && value <= slider.max) return value;
    } catch (_error) {}
    return slider.initial;
  }

  function showSliderValue(slider, value) {
    var input = document.getElementById(slider.id);
    input.value = String(value);
    input.style.setProperty('--um-snow-range-fill', ((value - slider.min) / (slider.max - slider.min) * 100) + '%');
    document.getElementById(slider.id + 'Value').textContent = value + slider.unit;
  }

  function isMotionReduced() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function installStyles() {
    if (document.getElementById('um-holiday-snow-style')) return;
    var style = document.createElement('style');
    style.id = 'um-holiday-snow-style';
    style.textContent = [
      '#holidaySnowSetting.um-holiday-setting{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:7px 12px;--um-snow-knob-size:15px;}',
      '#holidaySnowSetting[hidden]{display:none;}',
      '#holidaySnowSetting .um-holiday-label{grid-column:1;grid-row:1;min-width:0;font:inherit;color:var(--text,#d7e0e8);}',
      '#holidaySnowSetting .um-holiday-hint{grid-column:1 / -1;font-size:12px;line-height:1.45;color:var(--muted,#718091);}',
      '#holidaySnowSetting .um-holiday-toggle-wrap{grid-column:2;grid-row:1;position:relative;width:36px;height:21px;display:inline-flex;align-items:center;flex-shrink:0;}',
      '#holidaySnowToggle{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;z-index:2;cursor:pointer;}',
      '#holidaySnowSetting .um-holiday-track{display:block;width:36px;height:21px;border:1px solid rgba(126,149,173,.60);border-radius:999px;background:rgba(57,73,91,.85);position:relative;transition:background .16s ease,border-color .16s ease;pointer-events:none;}',
      '#holidaySnowSetting .um-holiday-track::before{content:"";position:absolute;left:2px;top:2px;width:var(--um-snow-knob-size);height:var(--um-snow-knob-size);border-radius:50%;background:#eef3f8;box-shadow:0 1px 3px rgba(0,0,0,.24);transition:transform .16s ease;}',
      '#holidaySnowToggle:checked + .um-holiday-track{background:#356e8f;border-color:#70b9d8;}',
      '#holidaySnowToggle:checked + .um-holiday-track::before{transform:translateX(15px);}',
      '#holidaySnowToggle:focus-visible + .um-holiday-track{outline:2px solid #8cc9ff;outline-offset:3px;}',
      '#umHolidaySnowLayer{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;overflow:hidden;pointer-events:none;user-select:none;z-index:9999;contain:layout style paint;}',
      '#umHolidaySnowLayer .um-holiday-flake{position:absolute;top:0;display:block;line-height:1;color:#eaf6ff;text-shadow:0 0 7px rgba(173,218,255,.32);animation:um-holiday-fall var(--um-snow-duration) linear infinite;animation-delay:var(--um-snow-delay);will-change:transform;}',
      '@keyframes um-holiday-fall{from{transform:translate3d(0,-14vh,0) rotate(0deg);}to{transform:translate3d(var(--um-snow-drift),115vh,0) rotate(235deg);}}',
      '#holidaySnowSetting .um-snow-slider{grid-column:1 / -1;display:grid;grid-template-columns:1fr auto;align-items:center;gap:4px 12px;font-size:12px;}',
      '#holidaySnowSetting .um-snow-slider input[type=range]{grid-column:1 / -1;width:100%;height:21px;margin:0;padding:0;border:0;appearance:none;background:transparent;cursor:pointer;--um-snow-range-track:linear-gradient(to right,#70b9d8 var(--um-snow-range-fill,0%),#39495b var(--um-snow-range-fill,0%));}',
      '#holidaySnowSetting .um-snow-slider input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:999px;background:var(--um-snow-range-track);}',
      '#holidaySnowSetting .um-snow-slider input[type=range]::-moz-range-track{height:5px;border-radius:999px;background:var(--um-snow-range-track);}',
      '#holidaySnowSetting .um-snow-slider input[type=range]::-webkit-slider-thumb{appearance:none;box-sizing:border-box;width:var(--um-snow-knob-size);height:var(--um-snow-knob-size);margin-top:-5px;border:0;border-radius:50%;background:#eef3f8;box-shadow:0 1px 3px rgba(0,0,0,.24);}',
      '#holidaySnowSetting .um-snow-slider input[type=range]::-moz-range-thumb{box-sizing:border-box;width:var(--um-snow-knob-size);height:var(--um-snow-knob-size);border:0;border-radius:50%;background:#eef3f8;box-shadow:0 1px 3px rgba(0,0,0,.24);}',
      '#holidaySnowSetting .um-snow-slider input[type=range]:focus-visible{outline:2px solid #8cc9ff;outline-offset:2px;border-radius:4px;}',
      '#holidaySnowSetting .um-snow-slider output{font-variant-numeric:tabular-nums;}',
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
    if (layer) return;
    layer = document.createElement('div');
    layer.id = 'umHolidaySnowLayer';
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('role', 'presentation');

    document.body.appendChild(layer);
  }

  function adjustSnow(size, count) {
    if (!layer) return;
    layer.style.setProperty('--um-snow-size', size + 'px');
    while (layer.children.length > count) layer.removeChild(layer.children[layer.children.length - 1]);
    for (var i = layer.children.length; i < count; i++) {
      var flake = document.createElement('span');
      flake.className = 'um-holiday-flake';
      flake.textContent = (i % 3 === 0) ? '❅' : '❄';
      flake.style.left = (Math.random() * 98).toFixed(1) + '%';
      flake.style.fontSize = 'calc(var(--um-snow-size) + ' + (Math.random() * 10 - 5).toFixed(1) + 'px)';
      flake.style.opacity = (0.25 + Math.random() * 0.38).toFixed(2);
      flake.style.setProperty('--um-snow-duration', (13 + Math.random() * 12).toFixed(1) + 's');
      flake.style.setProperty('--um-snow-delay', (-Math.random() * 25).toFixed(1) + 's');
      flake.style.setProperty('--um-snow-drift', (Math.random() * 120 - 60).toFixed(0) + 'px');
      layer.appendChild(flake);
    }
  }

  function syncVisual() {
    var inSeason = new Date().getMonth() === 11;
    var setting = document.getElementById('holidaySnowSetting');
    if (setting) setting.hidden = !inSeason;
    if (inSeason && isEnabled() && !document.hidden && !isMotionReduced()) {
      makeSnow();
      adjustSnow(sliderValue(sliders[0]), sliderValue(sliders[1]));
    } else {
      removeSnow();
    }
  }

  function updateTexts() {
    var label = document.getElementById('holidaySnowLabel');
    var hint = document.getElementById('holidaySnowHint');
    var toggle = document.getElementById('holidaySnowToggle');
    if (!label || !toggle) return;
    var copy = translations[locale()];
    label.textContent = copy.title;
    if (hint) hint.textContent = copy.help;
    sliders.forEach(function (slider, index) {
      document.getElementById(slider.id + 'Label').textContent = copy.sliders[index];
      showSliderValue(slider, sliderValue(slider));
    });
    toggle.checked = isEnabled();
    toggle.setAttribute('aria-label', toggle.checked ? copy.off : copy.on);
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
      '<div class="um-holiday-hint" id="holidaySnowHint"></div>' +
      sliders.map(function (slider) {
        return '<div class="um-snow-slider"><label id="' + slider.id + 'Label" for="' + slider.id +
          '"></label><output id="' + slider.id + 'Value" for="' + slider.id + '"></output>' +
          '<input type="range" id="' + slider.id + '" min="' + slider.min + '" max="' + slider.max + '"></div>';
      }).join('');
    anchor.insertAdjacentElement('afterend', setting);
    sliders.forEach(function (slider) {
      var input = document.getElementById(slider.id);
      input.addEventListener('input', function () {
        showSliderValue(slider, Number(input.value));
        adjustSnow(Number(document.getElementById(sliders[0].id).value),
          Number(document.getElementById(sliders[1].id).value));
      });
      input.addEventListener('change', function () {
        try { localStorage.setItem(slider.key, input.value); }
        catch (_error) {}
      });
    });
    var toggle = document.getElementById('holidaySnowToggle');
    toggle.addEventListener('change', function () {
      try { localStorage.setItem(KEY, toggle.checked ? 'true' : 'false'); }
      catch (_error) { /* Local preferences may be disabled in private mode. */ }
      updateTexts();
      syncVisual();
    });
    updateTexts();
  }

  function scheduleDateCheck() {
    var now = new Date();
    var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    window.setTimeout(function () {
      syncVisual();
      scheduleDateCheck();
    }, midnight - now);
  }

  function init() {
    installStyles();
    installSetting();
    syncVisual();
    scheduleDateCheck();
    window.addEventListener('focus', syncVisual);
    var languageSelect = document.getElementById('languageSelect');
    if (languageSelect) languageSelect.addEventListener('change', updateTexts);
    document.addEventListener('visibilitychange', syncVisual, {passive: true});
    window.addEventListener('storage', function (event) {
      if (event.key === KEY || event.key === LANG_KEY || event.key === null ||
          sliders.some(function (slider) { return slider.key === event.key; })) {
        updateTexts();
        syncVisual();
      }
    });
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === 'function') {
        motionQuery.addEventListener('change', syncVisual);
      } else if (typeof motionQuery.addListener === 'function') {
        motionQuery.addListener(syncVisual);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {once:true});
  } else {
    init();
  }
})();

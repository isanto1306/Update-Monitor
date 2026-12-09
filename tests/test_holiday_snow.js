'use strict';
/* Standalone Node smoke tests for the browser-only holiday snow controller. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync('static/holiday-snow.js', 'utf8');

function fixture(preferences = [], initialDate = new Date(2026, 11, 12)) {
  let now = initialDate;
  class Clock extends Date {
    constructor(...args) {super(...(args.length ? args : [now.getTime()]));}
  }
  const elements = new Map();
  const events = {};
  const data = new Map(preferences);
  const motion = {matches: false, listeners: {}};
  motion.addEventListener = (name, callback) => {motion.listeners[name] = callback;};

  function element(id, tag) {
    const node = {
      id: id || '', tagName: tag || 'div', children: [],
      style: {setProperty(name, value) {this[name] = value;}}, handlers: {},
      parentNode: null, checked: false, value: '',
      setAttribute(name, value) {this[name] = String(value);},
      addEventListener(name, callback) {this.handlers[name] = callback;},
      appendChild(child) {
        const children = child.isFragment ? child.children : [child];
        for (const item of children) {
          this.children.push(item);
          item.parentNode = this;
          if (item.id) elements.set(item.id, item);
        }
      },
      removeChild(child) {
        this.children = this.children.filter(item => item !== child);
        child.parentNode = null;
        if (child.id) elements.delete(child.id);
      },
      remove() {if (this.parentNode) this.parentNode.removeChild(this);},
      insertAdjacentElement(_where, child) {
        elements.set(child.id, child);
        for (const [, id] of child.innerHTML.matchAll(/id="([^"]+)"/g)) {
          elements.set(id, element(id));
        }
      }
    };
    return node;
  }

  const anchor = element('gridLayoutSetting');
  elements.set(anchor.id, anchor);
  const language = element('languageSelect');
  language.value = 'de';
  elements.set(language.id, language);

  const document = {
    hidden: false, readyState: 'loading',
    documentElement: {lang:'en'},
    body: element('body'),
    head: element('head'),
    createElement(tag) {return element('', tag);},
    createDocumentFragment() {const node=element('', 'fragment'); node.isFragment=true; return node;},
    getElementById(id) {return elements.get(id) || null;},
    addEventListener(name, callback) {events[name]=callback;}
  };
  const localStorage = {
    getItem(key) {return data.has(key) ? data.get(key) : null;},
    setItem(key, value) {data.set(key, String(value));}
  };
  const window = {
    matchMedia() {return motion;},
    setTimeout(callback, delay) {events.midnight = callback; events.midnightDelay = delay;},
    addEventListener(name, callback) {events['window:'+name]=callback;}
  };
  vm.runInNewContext(source, {window,document,localStorage,console,Date:Clock}, {filename:'holiday-snow.js'});
  events.DOMContentLoaded();
  return {document,elements,events,motion,localStorage,data,setDate(date) {now = date;}};
}

test('off by default and creates no snowfall animation', () => {
  const f = fixture();
  assert.equal(f.document.getElementById('holidaySnowSetting') !== null, true);
  assert.equal(f.document.getElementById('holidaySnowToggle').checked, false);
  assert.equal(f.document.getElementById('umHolidaySnowLayer'), null);
  assert.equal(f.data.has('updateMonitorHolidaySnowEnabled'), false);
  assert.match(f.document.getElementById('holidaySnowLabel').textContent, /Weihnachtlicher Schneefall/);
});

test('enabling persists and animates; disabling removes the layer', () => {
  const f = fixture();
  const input = f.document.getElementById('holidaySnowToggle');
  input.checked = true;
  input.handlers.change();
  assert.equal(f.data.get('updateMonitorHolidaySnowEnabled'), 'true');
  assert.equal(f.document.getElementById('umHolidaySnowLayer').children.length, 24);
  input.checked = false;
  input.handlers.change();
  assert.equal(f.data.get('updateMonitorHolidaySnowEnabled'), 'false');
  assert.equal(f.document.getElementById('umHolidaySnowLayer'), null);
});

test('snow is absent in background tabs and in reduced-motion mode', () => {
  const f = fixture();
  const input = f.document.getElementById('holidaySnowToggle');
  input.checked = true;
  input.handlers.change();
  assert.ok(f.document.getElementById('umHolidaySnowLayer'));
  f.document.hidden = true;
  f.events.visibilitychange();
  assert.equal(f.document.getElementById('umHolidaySnowLayer'), null);
  f.document.hidden = false;
  f.events.visibilitychange();
  assert.ok(f.document.getElementById('umHolidaySnowLayer'));
  f.motion.matches = true;
  f.motion.listeners.change();
  assert.equal(f.document.getElementById('umHolidaySnowLayer'), null);
});

test('language switch and cross-tab preference updates are reflected', () => {
  const f = fixture();
  const language = f.document.getElementById('languageSelect');
  language.value = 'pt';
  language.handlers.change();
  assert.match(f.document.getElementById('holidaySnowLabel').textContent, /Neve de Natal/);
  f.localStorage.setItem('updateMonitorHolidaySnowEnabled', 'true');
  f.events['window:storage']({key:'updateMonitorHolidaySnowEnabled'});
  assert.equal(f.document.getElementById('holidaySnowToggle').checked, true);
  assert.ok(f.document.getElementById('umHolidaySnowLayer'));
});

// Ensure the holiday switch remains compact enough for the settings grid.
test('holiday switch uses compact dimensions', () => {
  const f = fixture();
  const styles = f.document.getElementById('um-holiday-snow-style');
  assert.ok(styles.textContent.includes('width:36px;height:21px'));
  assert.ok(styles.textContent.includes('translateX(15px)'));
});

test('sliders update existing snow, persist settings and restore them on load', () => {
  const f = fixture([['updateMonitorHolidaySnowEnabled', 'true']]);
  const size = f.elements.get('holidaySnowSize');
  const count = f.elements.get('holidaySnowCount');
  const layer = f.elements.get('umHolidaySnowLayer');
  const firstFlake = layer.children[0];
  size.value = '21';
  size.handlers.input();
  assert.equal(layer.style['--um-snow-size'], '21px');
  assert.equal(f.elements.get('holidaySnowSizeValue').textContent, '21 px');
  size.handlers.change();

  count.value = '32';
  count.handlers.input();
  assert.equal(layer.children.length, 32);
  assert.equal(layer.children[0], firstFlake);
  count.handlers.change();

  const reloaded = fixture(f.data);
  const restored = reloaded.elements.get('umHolidaySnowLayer');
  assert.equal(restored.children.length, 32);
  assert.equal(restored.style['--um-snow-size'], '21px');

  count.value = '8';
  count.handlers.input();
  assert.equal(layer.children.length, 8);
  assert.equal(layer.children[0], firstFlake);
});

test('invalid saved slider values fall back to defaults', () => {
  const f = fixture([['updateMonitorHolidaySnowSize', 'NaN'], ['updateMonitorHolidaySnowCount', '200']]);
  assert.equal(f.elements.get('holidaySnowSize').value, '13');
  assert.equal(f.elements.get('holidaySnowCount').value, '24');
});

test('December boundaries enable and hide configured snowfall without reload', () => {
  const f = fixture([['updateMonitorHolidaySnowEnabled', 'true']], new Date(2026, 10, 30, 23, 59, 59));
  const setting = f.elements.get('holidaySnowSetting');
  assert.equal(setting.hidden, true);
  assert.equal(f.elements.has('umHolidaySnowLayer'), false);
  assert.equal(f.events.midnightDelay, 1000);

  f.setDate(new Date(2026, 11, 1));
  f.events.midnight();
  assert.equal(setting.hidden, false);
  assert.equal(f.elements.has('umHolidaySnowLayer'), true);

  f.setDate(new Date(2026, 11, 31, 23, 59, 59));
  f.events['window:focus']();
  assert.equal(f.elements.has('umHolidaySnowLayer'), true);

  f.setDate(new Date(2027, 0, 1));
  f.events.midnight();
  assert.equal(setting.hidden, true);
  assert.equal(f.elements.has('umHolidaySnowLayer'), false);
  assert.equal(f.data.get('updateMonitorHolidaySnowEnabled'), 'true');
});

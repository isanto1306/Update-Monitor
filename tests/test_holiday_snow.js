'use strict';
/* Standalone Node smoke tests for the browser-only holiday snow controller. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync('static/holiday-snow.js', 'utf8');

function fixture() {
  const elements = new Map();
  const events = {};
  const data = new Map();
  const motion = {matches: false, listeners: {}};
  motion.addEventListener = (name, callback) => {motion.listeners[name] = callback;};

  function element(id, tag) {
    const node = {
      id: id || '', tagName: tag || 'div', children: [],
      style: {setProperty() {}}, handlers: {},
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
    createHolidaySanta() {
      const canvas = element('santaCanvas', 'canvas');
      return {element: canvas, stop() {canvas.remove();}};
    },
    matchMedia() {return motion;},
    addEventListener(name, callback) {events['window:'+name]=callback;}
  };
  vm.runInNewContext(source, {window,document,localStorage,console}, {filename:'holiday-snow.js'});
  events.DOMContentLoaded();
  return {document,elements,events,motion,localStorage,data};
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

test('Santa is independent of snow, persists and respects reduced motion', () => {
  const f = fixture();
  const santa = f.document.getElementById('holidaySantaToggle');
  assert.equal(santa.checked, false);
  assert.equal(f.document.getElementById('santaCanvas'), null);
  santa.checked = true;
  santa.handlers.change({target: santa});
  assert.equal(f.data.get('updateMonitorHolidaySantaEnabled'), 'true');
  assert.ok(f.document.getElementById('santaCanvas'));
  assert.equal(f.document.getElementById('umHolidaySnowLayer'), null);

  f.document.hidden = true;
  f.events.visibilitychange();
  assert.equal(f.document.getElementById('santaCanvas'), null);
  f.document.hidden = false;
  f.events.visibilitychange();
  assert.ok(f.document.getElementById('santaCanvas'));
  f.motion.matches = true;
  f.motion.listeners.change();
  assert.equal(f.document.getElementById('santaCanvas'), null);
  f.motion.matches = false;
  f.motion.listeners.change();
  assert.ok(f.document.getElementById('santaCanvas'));

  santa.checked = false;
  santa.handlers.change({target: santa});
  assert.equal(f.document.getElementById('santaCanvas'), null);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(savedValue) {
    const listeners = {};
    const classes = new Set(['show-weekends']);
    const stored = new Map(savedValue === undefined ? [] : [['show-month-colors', savedValue]]);
    const day = {
        dataset: { dayColor: 'rgb(255, 105, 180)' },
        style: { setProperty: (name, value) => { day[name] = value; } }
    };
    const toggle = {
        checked: false,
        addEventListener: (name, handler) => { listeners[name] = handler; }
    };
    const document = {
        getElementById: () => toggle,
        querySelectorAll: () => [day],
        documentElement: {
            classList: {
                toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name)
            }
        }
    };
    const localStorage = {
        getItem: key => stored.get(key) ?? null,
        setItem: (key, value) => stored.set(key, value)
    };
    vm.runInNewContext(fs.readFileSync('www/month/month-colors.js', 'utf8'), { document, localStorage });
    return { day, toggle, classes, stored, listeners };
}

test('month colors are off by default and toggling preserves other settings', () => {
    const app = setup();
    assert.equal(app.day['--day-color'], 'rgb(255, 105, 180)');
    assert.equal(app.classes.has('show-day-colors'), false);
    app.toggle.checked = true;
    app.listeners.change();
    assert.equal(app.classes.has('show-day-colors'), true);
    assert.equal(app.classes.has('show-weekends'), true);
    assert.equal(app.stored.get('show-month-colors'), 'true');
    app.toggle.checked = false;
    app.listeners.change();
    assert.equal(app.classes.has('show-day-colors'), false);
    assert.equal(app.stored.get('show-month-colors'), 'false');
});

test('month colors restore the saved browser preference', () => {
    const app = setup('true');
    assert.equal(app.toggle.checked, true);
    assert.equal(app.classes.has('show-day-colors'), true);
});

test('restored month colors update the counter and respond to toggle changes', () => {
    const callbacks = [];
    const toggle = { checked: false, addEventListener: (name, handler) => callbacks.push(handler) };
    const count = {};
    const note = { value: '' };
    const day = {
        dataset: { dayColor: 'pink', date: '2040-02-01' },
        style: { setProperty() {} },
        classList: { toggle() {}, contains: () => false },
        querySelectorAll: () => [note]
    };
    const document = {
        getElementById: id => ({
            'show-month-colors': toggle,
            'empty-day-count': count,
            'hide-weekends': { checked: false, addEventListener() {} },
            'gray-past-days': { checked: false, addEventListener() {} }
        })[id],
        createElement: () => ({ style: { backgroundColor: '' } }),
        querySelectorAll: selector => selector === '.month-day[data-day-id]' ? [] : [day],
        documentElement: { classList: { toggle() {} } },
        addEventListener() {}
    };
    const localStorage = {
        getItem: key => key === 'show-month-colors' ? 'true' : null,
        setItem() {}
    };
    const context = vm.createContext({ document, localStorage, setTimeout: () => 1, clearTimeout() {} });
    vm.runInContext(fs.readFileSync('www/month/month-colors.js', 'utf8'), context);
    vm.runInContext(fs.readFileSync('www/empty-day-count.js', 'utf8'), context);
    assert.equal(count.textContent, 'Empty days: 0');
    toggle.checked = false;
    callbacks.forEach(callback => callback());
    assert.equal(count.textContent, 'Empty days: 1');
});

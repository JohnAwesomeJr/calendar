const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('editing the reset label does not reset selected days', () => {
    let ready;
    let click;
    let changes = 0;
    const removed = [];
    const key = {
        addEventListener: (name, handler) => { click = handler; },
        getAttribute: () => 'reset',
        querySelector: () => ({})
    };
    const document = {
        querySelectorAll: selector => {
            if (selector === '.color-key') return [key];
            if (selector === '.month-day.selected') return [{ style: { removeProperty: name => removed.push(name) } }];
            return [];
        },
        addEventListener: (name, handler) => { if (name === 'DOMContentLoaded') ready = handler; },
        dispatchEvent: () => { changes++; }
    };
    vm.runInNewContext(fs.readFileSync('www/selectDays.js', 'utf8'), {
        document, window: { getComputedStyle: () => ({ backgroundColor: 'white', color: 'black' }) },
        Event: class {}, console
    });
    ready();
    click({ target: { matches: () => true } });
    assert.deepEqual(removed, []);
    assert.equal(changes, 0);
    click({ target: { matches: () => false } });
    assert.deepEqual(removed, ['background-color', 'color']);
    assert.equal(changes, 1);
});

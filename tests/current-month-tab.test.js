const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(year, initialDate) {
    let now = initialDate.getTime();
    let timer;
    const listeners = {};
    const tabs = Array.from({ length: 12 }, (_, index) => {
        const classes = new Set();
        const attributes = {};
        return {
            dataset: { month: String(index + 1) },
            textContent: `Month ${index + 1}`,
            classList: {
                toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name),
                contains: name => classes.has(name)
            },
            setAttribute: (name, value) => { attributes[name] = value; },
            removeAttribute: name => { delete attributes[name]; },
            attributes
        };
    });
    class MockDate extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
    }
    const document = {
        querySelectorAll: () => tabs,
        querySelector: () => ({ dataset: { year: String(year) } }),
        addEventListener: (name, handler) => { listeners[name] = handler; }
    };
    vm.runInNewContext(fs.readFileSync('www/current-month-tab.js', 'utf8'), {
        document, Date: MockDate,
        setTimeout: callback => { timer = callback; return 1; },
        clearTimeout: () => {}
    });
    return {
        tabs, listeners,
        advanceTo: date => { now = date.getTime(); timer(); }
    };
}

test('marks today’s month and moves the marker when the month changes', () => {
    const app = setup(2040, new Date(2040, 1, 29, 12));
    assert.equal(app.tabs.filter(tab => tab.classList.contains('current-month')).length, 1);
    assert.equal(app.tabs[1].attributes['aria-label'], 'Month 2 (current month)');
    app.advanceTo(new Date(2040, 2, 1));
    assert.equal(app.tabs[1].classList.contains('current-month'), false);
    assert.equal(app.tabs[1].attributes['aria-label'], undefined);
    assert.equal(app.tabs[2].classList.contains('current-month'), true);
    app.advanceTo(new Date(2041, 0, 1));
    assert.equal(app.tabs.some(tab => tab.classList.contains('current-month')), false);
});

test('does not mark a month in a different displayed year', () => {
    const app = setup(2039, new Date(2040, 1, 29));
    assert.equal(app.tabs.some(tab => tab.classList.contains('current-month')), false);
});

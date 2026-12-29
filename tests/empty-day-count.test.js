const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function daysForMonth(month, yearView) {
    const days = [];
    for (let date = new Date(Date.UTC(2040, month, 1)); date.getUTCMonth() === month; date.setUTCDate(date.getUTCDate() + 1)) {
        const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
        const notes = [{ value: '' }];
        days.push({
            style: { backgroundColor: '' },
            classList: { contains: name => weekend && name === (yearView ? 'month-day-weekend' : 'weekend') },
            querySelectorAll: () => notes,
            notes,
            weekend
        });
    }
    return days;
}

function setup(yearDays, monthDays, weekendsHidden = true) {
    const listeners = {};
    const toggleListeners = {};
    const count = {};
    const toggle = {
        checked: weekendsHidden,
        addEventListener: (name, handler) => { toggleListeners[name] = handler; }
    };
    const document = {
        getElementById: id => id === 'empty-day-count' ? count : toggle,
        querySelectorAll: selector => selector === '.month-day[data-day-id]' ? yearDays : monthDays,
        addEventListener: (name, handler) => { listeners[name] = handler; }
    };
    vm.runInNewContext(fs.readFileSync('www/empty-day-count.js', 'utf8'), { document });
    return { count, toggle, listeners, toggleListeners };
}

test('year count follows colors, reset, and weekend visibility', () => {
    const days = Array.from({ length: 12 }, (_, month) => daysForMonth(month, true)).flat();
    const app = setup(days, []);
    assert.equal(days.length, 366);
    assert.equal(app.count.textContent, `Empty days: ${days.filter(day => !day.weekend).length}`);

    const weekday = days.find(day => !day.weekend);
    const weekend = days.find(day => day.weekend);
    weekday.style.backgroundColor = 'rgb(255, 0, 0)';
    weekend.style.backgroundColor = 'red';
    app.listeners['calendar-change']();
    assert.equal(app.count.textContent, `Empty days: ${days.filter(day => !day.weekend).length - 1}`);

    app.toggle.checked = false;
    app.toggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 364');
    weekday.style.backgroundColor = '';
    weekend.style.backgroundColor = 'white';
    app.listeners['calendar-change']();
    assert.equal(app.count.textContent, 'Empty days: 366');
});

test('month count follows notes and weekend visibility', () => {
    const days = daysForMonth(1, false);
    const app = setup([], days);
    const weekdayCount = days.filter(day => !day.weekend).length;
    assert.equal(days.length, 29);
    assert.equal(app.count.textContent, `Empty days: ${weekdayCount}`);

    const weekday = days.find(day => !day.weekend);
    const weekend = days.find(day => day.weekend);
    weekday.notes.push({ value: 'Meeting' });
    weekend.notes[0].value = 'Weekend note';
    const noteInput = { matches: selector => selector === '.note' };
    app.listeners.input({ target: noteInput });
    assert.equal(app.count.textContent, `Empty days: ${weekdayCount - 1}`);

    app.toggle.checked = false;
    app.toggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 27');
    weekday.notes[1].value = '   ';
    weekend.notes[0].value = '';
    app.listeners.input({ target: noteInput });
    assert.equal(app.count.textContent, 'Empty days: 29');
});

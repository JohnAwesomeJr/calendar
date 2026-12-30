const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function daysForMonth(month, yearView) {
    const days = [];
    for (let date = new Date(Date.UTC(2040, month, 1)); date.getUTCMonth() === month; date.setUTCDate(date.getUTCDate() + 1)) {
        const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
        const notes = [{ value: '' }];
        const classes = new Set(weekend ? [yearView ? 'month-day-weekend' : 'weekend'] : []);
        days.push({
            dataset: yearView ? { dayId: date.toISOString().slice(0, 10) } : { date: date.toISOString().slice(0, 10) },
            style: { backgroundColor: '' },
            classList: {
                contains: name => classes.has(name),
                toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name)
            },
            querySelectorAll: () => notes,
            notes,
            weekend
        });
    }
    return days;
}

function setup(yearDays, monthDays, weekendsHidden = true, savedPastDays = false, colorsShown = false) {
    const listeners = {};
    const toggleListeners = {};
    const pastToggleListeners = {};
    const colorToggleListeners = {};
    const count = {};
    const toggle = {
        checked: weekendsHidden,
        addEventListener: (name, handler) => { toggleListeners[name] = handler; }
    };
    const pastToggle = {
        checked: false,
        addEventListener: (name, handler) => { pastToggleListeners[name] = handler; }
    };
    const colorToggle = monthDays.length ? {
        checked: colorsShown,
        addEventListener: (name, handler) => { colorToggleListeners[name] = handler; }
    } : undefined;
    const storage = new Map(savedPastDays ? [['gray-past-days', 'true']] : []);
    let now = new Date(2040, 1, 15, 12).getTime();
    let timer;
    class MockDate extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
    }
    const document = {
        getElementById: id => ({ 'empty-day-count': count, 'hide-weekends': toggle, 'gray-past-days': pastToggle, 'show-month-colors': colorToggle })[id],
        createElement: () => ({ style: { backgroundColor: '' } }),
        querySelectorAll: selector => selector === '.month-day[data-day-id]' ? yearDays : monthDays,
        addEventListener: (name, handler) => { listeners[name] = handler; }
    };
    const localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value)
    };
    vm.runInNewContext(fs.readFileSync('www/empty-day-count.js', 'utf8'), {
        document, localStorage, Date: MockDate,
        setTimeout: callback => { timer = callback; return 1; },
        clearTimeout: () => {}
    });
    return {
        count, toggle, pastToggle, colorToggle, listeners, toggleListeners, pastToggleListeners, colorToggleListeners, storage,
        nextDay: () => { now = new Date(2040, 1, 16, 0).getTime(); timer(); }
    };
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

test('monthly count combines shown colors with notes, weekends, and past-day shading', () => {
    const days = daysForMonth(1, false);
    days[0].dataset.dayColor = 'rgb(255, 105, 180)';
    days[14].dataset.dayColor = 'red';
    days[14].notes[0].value = 'Meeting';
    days[15].dataset.dayColor = '#fff';
    days[16].dataset.dayColor = 'rgba(255, 255, 255, 1)';
    days[17].dataset.dayColor = 'pink';
    days[19].dataset.dayColor = 'blue';
    days[19].notes[0].value = '  ';
    days[20].notes[0].value = 'Note';
    const app = setup([], days, false);
    assert.equal(app.count.textContent, 'Empty days: 27');
    app.colorToggle.checked = true;
    app.colorToggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 24');

    app.pastToggle.checked = true;
    app.pastToggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 11');
    app.toggle.checked = true;
    app.toggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 8');

    app.colorToggle.checked = false;
    app.colorToggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 9');
    app.toggle.checked = false;
    app.toggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 13');
    app.pastToggle.checked = false;
    app.pastToggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 27');
});

test('monthly count uses the saved color toggle on initial load', () => {
    const days = daysForMonth(1, false);
    days[0].dataset.dayColor = 'pink';
    const app = setup([], days, false, false, true);
    assert.equal(app.count.textContent, 'Empty days: 28');
});

test('gray past dates excludes them in the year view and retains today', () => {
    const days = Array.from({ length: 12 }, (_, month) => daysForMonth(month, true)).flat();
    const app = setup(days, [], false);
    days[0].style.backgroundColor = 'red';
    app.pastToggle.checked = true;
    app.pastToggleListeners.change();
    assert.equal(app.storage.get('gray-past-days'), 'true');
    assert.equal(app.count.textContent, 'Empty days: 321');
    assert.equal(days[0].classList.contains('past-day-grayed'), true);
    assert.equal(days[0].style.backgroundColor, 'red');
    assert.equal(days[45].classList.contains('past-day-grayed'), false);

    app.nextDay();
    assert.equal(app.count.textContent, 'Empty days: 320');
    assert.equal(days[45].classList.contains('past-day-grayed'), true);
    app.pastToggle.checked = false;
    app.pastToggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 365');
    assert.equal(days[0].classList.contains('past-day-grayed'), false);
});

test('saved gray past setting combines with weekends and notes in month view', () => {
    const days = daysForMonth(1, false);
    const app = setup([], days, true, true);
    const todayAndAfter = days.filter(day => day.dataset.date >= '2040-02-15' && !day.weekend);
    assert.equal(app.pastToggle.checked, true);
    assert.equal(app.count.textContent, `Empty days: ${todayAndAfter.length}`);
    todayAndAfter[0].notes[0].value = 'Note';
    app.listeners.input({ target: { matches: selector => selector === '.note' } });
    assert.equal(app.count.textContent, `Empty days: ${todayAndAfter.length - 1}`);
    app.toggle.checked = false;
    app.toggleListeners.change();
    assert.equal(app.count.textContent, 'Empty days: 14');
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

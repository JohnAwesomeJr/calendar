const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(postData) {
    const listeners = {};
    const formListeners = {};
    const alerts = [];
    let submitted = false;
    const form = {
        addEventListener: (name, handler) => { formListeners[name] = handler; },
        submit: () => { submitted = true; }
    };
    const context = {
        document: {
            addEventListener: (name, handler) => { listeners[name] = handler; },
            querySelector: () => form
        },
        window: { addEventListener: () => {} },
        setTimeout: () => 1,
        clearTimeout: () => {},
        postData,
        alert: message => alerts.push(message),
        console: { error: () => {} }
    };
    vm.runInNewContext(fs.readFileSync('www/month/UpdateJasonToBeSentToServer.js', 'utf8'), context);
    const note = { value: 'A note' };
    const square = {
        dataset: { date: '2040-02-01' },
        getAttribute: () => '2040-02-01',
        querySelectorAll: () => [note]
    };
    note.matches = selector => selector === '.note';
    note.closest = () => square;
    return { listeners, formListeners, form, note, alerts, submitted: () => submitted };
}

test('year navigation waits for pending note saves', async () => {
    let finishSave;
    const sent = [];
    const app = setup(data => {
        sent.push(JSON.parse(data));
        return new Promise(resolve => { finishSave = resolve; });
    });
    app.listeners.input({ target: app.note });
    app.listeners.input({ target: { matches: () => false } });
    const submission = app.formListeners.submit({ preventDefault() {}, target: app.form });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(app.submitted(), false);
    assert.equal(sent[0][0].note, 'A note');
    finishSave();
    await submission;
    assert.equal(app.submitted(), true);
});

test('failed note save blocks navigation and can be retried', async () => {
    let attempts = 0;
    const app = setup(() => {
        attempts++;
        return attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve();
    });
    app.listeners.input({ target: app.note });
    await app.formListeners.submit({ preventDefault() {}, target: app.form });
    assert.equal(app.submitted(), false);
    assert.equal(app.alerts.length, 1);
    await app.formListeners.submit({ preventDefault() {}, target: app.form });
    assert.equal(attempts, 2);
    assert.equal(app.submitted(), true);
});

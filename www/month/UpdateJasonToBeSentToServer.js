
// Function to create JSON from inputs in a square
function createSquareJSON(square) {
    const date = square.getAttribute('data-date');
    const notes = square.querySelectorAll('.note');
    const noteData = [];

    notes.forEach(noteInput => {
        const value = noteInput.value;
        noteData.push({ date, note: value });
    });

    return JSON.stringify(noteData);
}

const pendingNotes = new Map();
let timer;
let noteSave = Promise.resolve();
let notesSaving = false;

function flushNotes() {
    clearTimeout(timer);
    const savePending = async () => {
        notesSaving = true;
        try {
            while (pendingNotes.size > 0) {
                const [date, data] = pendingNotes.entries().next().value;
                await postData(data, '/month/uploadToServer.php');
                if (pendingNotes.get(date) === data) {
                    pendingNotes.delete(date);
                }
            }
        } finally {
            notesSaving = false;
        }
    };
    noteSave = noteSave.then(savePending, savePending);
    return noteSave;
}

function showNoteSaveError(error) {
    console.error('Note save failed:', error);
    alert('Could not save your notes. Check your connection and sign in again if your session has expired.');
}

document.addEventListener('input', event => {
    if (!event.target.matches('.note')) {
        return;
    }
    const square = event.target.closest('.square');
    pendingNotes.set(square.dataset.date, createSquareJSON(square));
    clearTimeout(timer);
    timer = setTimeout(() => flushNotes().catch(showNoteSaveError), 100);
});

document.querySelector('.year-picker').addEventListener('submit', async event => {
    event.preventDefault();
    try {
        await flushNotes();
        event.target.submit();
    } catch (error) {
        showNoteSaveError(error);
    }
});

window.addEventListener('beforeunload', event => {
    if (pendingNotes.size > 0 || notesSaving) {
        event.preventDefault();
        event.returnValue = '';
    }
});

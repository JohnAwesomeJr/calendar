const emptyDayCount = document.getElementById('empty-day-count');
const hideWeekends = document.getElementById('hide-weekends');
const yearDays = document.querySelectorAll('.month-day[data-day-id]');
const monthDays = document.querySelectorAll('.square[data-date]');

function isUncolored(day) {
    const color = day.style.backgroundColor.toLowerCase();
    return color === '' || color === 'white' || color === '#fff' || color === '#ffffff'
        || /^rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(?:,\s*1(?:\.0+)?\s*)?\)$/.test(color);
}

function updateEmptyDayCount() {
    const days = yearDays.length ? yearDays : monthDays;
    let count = 0;
    days.forEach(day => {
        if (hideWeekends.checked &&
            (day.classList.contains('month-day-weekend') || day.classList.contains('weekend'))) {
            return;
        }
        const empty = yearDays.length
            ? isUncolored(day)
            : !Array.from(day.querySelectorAll('.note')).some(note => note.value.trim() !== '');
        if (empty) {
            count++;
        }
    });
    emptyDayCount.textContent = `Empty days: ${count}`;
}

updateEmptyDayCount();
hideWeekends.addEventListener('change', updateEmptyDayCount);
document.addEventListener('calendar-change', updateEmptyDayCount);
document.addEventListener('input', event => {
    if (event.target.matches('.note')) {
        updateEmptyDayCount();
    }
});

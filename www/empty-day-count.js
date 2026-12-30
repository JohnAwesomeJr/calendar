const emptyDayCount = document.getElementById('empty-day-count');
const hideWeekends = document.getElementById('hide-weekends');
const grayPastDays = document.getElementById('gray-past-days');
const countMonthColorToggle = document.getElementById('show-month-colors');
const monthColorStyle = countMonthColorToggle ? document.createElement('span').style : null;
const yearDays = document.querySelectorAll('.month-day[data-day-id]');
const monthDays = document.querySelectorAll('.square[data-date]');

grayPastDays.checked = localStorage.getItem('gray-past-days') === 'true';

function isUncolored(backgroundColor) {
    const color = backgroundColor.toLowerCase();
    return color === '' || color === 'white' || color === '#fff' || color === '#ffffff'
        || /^rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(?:,\s*1(?:\.0+)?\s*)?\)$/.test(color);
}

function updateEmptyDayCount() {
    const days = yearDays.length ? yearDays : monthDays;
    const now = new Date();
    const today = `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    let count = 0;
    days.forEach(day => {
        const date = yearDays.length ? day.dataset.dayId : day.dataset.date;
        const grayedOut = grayPastDays.checked && date < today;
        day.classList.toggle('past-day-grayed', grayedOut);
        if (grayedOut) {
            return;
        }
        if (hideWeekends.checked &&
            (day.classList.contains('month-day-weekend') || day.classList.contains('weekend'))) {
            return;
        }
        let empty;
        if (yearDays.length) {
            empty = isUncolored(day.style.backgroundColor);
        } else {
            empty = !Array.from(day.querySelectorAll('.note')).some(note => note.value.trim() !== '');
            if (empty && countMonthColorToggle && countMonthColorToggle.checked) {
                monthColorStyle.backgroundColor = '';
                monthColorStyle.backgroundColor = day.dataset.dayColor || '';
                empty = isUncolored(monthColorStyle.backgroundColor);
            }
        }
        if (empty) {
            count++;
        }
    });
    emptyDayCount.textContent = `Empty days: ${count}`;
}

function scheduleDateRefresh() {
    clearTimeout(dateRefreshTimer);
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    dateRefreshTimer = setTimeout(() => {
        updateEmptyDayCount();
        scheduleDateRefresh();
    }, tomorrow.getTime() - Date.now());
}

let dateRefreshTimer;
updateEmptyDayCount();
scheduleDateRefresh();
hideWeekends.addEventListener('change', updateEmptyDayCount);
if (countMonthColorToggle) {
    countMonthColorToggle.addEventListener('change', updateEmptyDayCount);
}
grayPastDays.addEventListener('change', () => {
    localStorage.setItem('gray-past-days', String(grayPastDays.checked));
    updateEmptyDayCount();
});
document.addEventListener('calendar-change', updateEmptyDayCount);
document.addEventListener('input', event => {
    if (event.target.matches('.note')) {
        updateEmptyDayCount();
    }
});
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        updateEmptyDayCount();
        scheduleDateRefresh();
    }
});

const monthColorToggle = document.getElementById('show-month-colors');

document.querySelectorAll('.square[data-day-color]').forEach(day => {
    day.style.setProperty('--day-color', day.dataset.dayColor);
});

monthColorToggle.checked = localStorage.getItem('show-month-colors') === 'true';

function updateMonthColors() {
    document.documentElement.classList.toggle('show-day-colors', monthColorToggle.checked);
}

updateMonthColors();
monthColorToggle.addEventListener('change', () => {
    updateMonthColors();
    localStorage.setItem('show-month-colors', String(monthColorToggle.checked));
});

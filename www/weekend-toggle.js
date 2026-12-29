const weekendToggle = document.getElementById('hide-weekends');
weekendToggle.checked = localStorage.getItem('hide-weekends') !== 'false';

function updateWeekendVisibility() {
    document.documentElement.classList.toggle('show-weekends', !weekendToggle.checked);
}

updateWeekendVisibility();
weekendToggle.addEventListener('change', () => {
    updateWeekendVisibility();
    localStorage.setItem('hide-weekends', String(weekendToggle.checked));
});

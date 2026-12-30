const monthTabs = document.querySelectorAll('.month-tabs-tab[data-month]');
const tabYear = Number(document.querySelector('.month-tabs-menu').dataset.year);
let monthRefreshTimer;

function updateCurrentMonthTab() {
    const now = new Date();
    monthTabs.forEach(tab => {
        const isCurrentMonth = tabYear === now.getFullYear() &&
            Number(tab.dataset.month) === now.getMonth() + 1;
        tab.classList.toggle('current-month', isCurrentMonth);
        if (isCurrentMonth) {
            tab.setAttribute('aria-label', `${tab.textContent} (current month)`);
        } else {
            tab.removeAttribute('aria-label');
        }
    });
}

function scheduleMonthRefresh() {
    clearTimeout(monthRefreshTimer);
    const tomorrow = new Date();
    tomorrow.setHours(24, 0, 0, 0);
    monthRefreshTimer = setTimeout(() => {
        updateCurrentMonthTab();
        scheduleMonthRefresh();
    }, tomorrow.getTime() - Date.now());
}

updateCurrentMonthTab();
scheduleMonthRefresh();
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        updateCurrentMonthTab();
        scheduleMonthRefresh();
    }
});

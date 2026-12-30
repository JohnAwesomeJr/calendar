<?php
function makeFooter($year, $viewedMonth = null) {
    $monthsArray = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    echo '<div class="month-tabs-menu" data-year="' . (int) $year . '">';
    // Add the "Dashboard" link
    $baseUrl = '';
    $dashboardCurrent = $viewedMonth === null ? ' aria-current="page"' : '';
    echo '<a class="month-tabs-tab dashboard-tab" href="/?year=' . $year . '"' . $dashboardCurrent . '>Dashboard</a>';
    foreach ($monthsArray as $month) {
        // Build the URL for each month
        $monthNumber = array_search($month, $monthsArray) + 1;
        $monthURL = strtok($baseUrl . '/month', '?') . "?year=$year&month=$monthNumber";
        $monthCurrent = $viewedMonth === $monthNumber ? ' aria-current="page"' : '';
        echo '<a class="month-tabs-tab" data-month="' . $monthNumber . '" href="' . $monthURL . '"' . $monthCurrent . '>' . $month . '</a>';
    }
    echo '</div>';
    echo '<script src="/current-month-tab.js" defer></script>';
}
?>
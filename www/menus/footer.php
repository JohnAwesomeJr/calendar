<?php
function makeFooter($year) {
    $monthsArray = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    echo '<div class="month-tabs-menu">';
    // Add the "Dashboard" link
    $baseUrl = '';
    echo '<a class="month-tabs-tab dashboard-tab" href="/?year=' . $year . '">Dashboard</a>';
    foreach ($monthsArray as $month) {
        // Build the URL for each month
        $monthNumber = array_search($month, $monthsArray) + 1;
        $monthURL = strtok($baseUrl . '/month', '?') . "?year=$year&month=$monthNumber";
        echo '<a class="month-tabs-tab" href="' . $monthURL . '">' . $month . '</a>';
    }
    echo '</div>';
}
?>
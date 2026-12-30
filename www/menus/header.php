<?php function headerPanel($year, $month = null){
$monthInput = $month === null ? '' : '<input type="hidden" name="month" value="' . (int) $month . '">';
$monthColorToggle = $month === null ? '' : '<label class="month-colors-toggle"><input type="checkbox" id="show-month-colors"> Show day colors</label>';
$html = <<<"HTML"
<div class="page-menu">
    <img src="/consulting-logo.png" height=30>
    <p style="margin: 0px 20px;"> $year War Map calendar</p>
    <form class="year-picker" method="post" action="/set-year.php">
        <input type="hidden" name="csrf" value="%s">
        $monthInput
        <label for="calendar-year">Year</label>
        <input id="calendar-year" name="year" type="number" min="1000" max="9999" step="1" value="$year" required>
        <button type="submit">Go</button>
    </form>
    <label class="weekend-toggle">
        <input type="checkbox" id="hide-weekends" checked>
        Hide weekends
    </label>
    <label class="past-days-toggle">
        <input type="checkbox" id="gray-past-days">
        Gray out past days
    </label>
    $monthColorToggle
    <span id="empty-day-count">Empty days: &mdash;</span>
    <form method="post" action="/logout.php" style="margin-left:auto;pointer-events:auto;">
        <input type="hidden" name="csrf" value="%s">
        <button type="submit" style="pointer-events:auto;">Sign out</button>
    </form>
</div>
<script src="/weekend-toggle.js" defer></script>
<script src="/empty-day-count.js" defer></script>
HTML;
return sprintf($html, escapeHtml(csrfToken()), escapeHtml(csrfToken()));
}
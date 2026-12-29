<?php function headerPanel($year){
$html = <<<"HTML"
<div class="page-menu">
    <img src="/consulting-logo.png" height=30>
    <p style="margin: 0px 20px;"> $year War Map calendar</p>
    <label class="weekend-toggle">
        <input type="checkbox" id="hide-weekends" checked>
        Hide weekends
    </label>
    <form method="post" action="/logout.php" style="margin-left:auto;pointer-events:auto;">
        <input type="hidden" name="csrf" value="%s">
        <button type="submit" style="pointer-events:auto;">Sign out</button>
    </form>
</div>
<script src="/weekend-toggle.js" defer></script>
HTML;
return sprintf($html, escapeHtml(csrfToken()));
}
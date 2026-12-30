<?php
require_once __DIR__ . '/../www/menus/footer.php';

function checkCurrentTab($year, $month, $expectedLabel)
{
    ob_start();
    makeFooter($year, $month);
    $html = ob_get_clean();
    preg_match_all('/<a [^>]*aria-current="page"[^>]*>([^<]+)<\/a>/', $html, $matches);
    if ($matches[1] !== [$expectedLabel]) {
        fwrite(STDERR, "Incorrect current tab for year $year, month " . ($month ?? 'dashboard') . ".\n");
        exit(1);
    }
}

checkCurrentTab(2040, null, 'Dashboard');
checkCurrentTab(2040, 2, 'February');
checkCurrentTab(2039, 12, 'December');
echo "Footer current-view tests passed.\n";

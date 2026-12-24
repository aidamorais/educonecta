<?php
$dir = __DIR__ . '/Pages/';
$files = glob($dir . '*.html');

$svg = <<<HTML
                <div class="header-logo" style="display: flex; align-items: center;">
                    <a href="landpage.html" style="color: #1e293b; text-decoration: none;" title="Ir para Landing Page">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                            <polyline points="9 22 9 12 15 12 15 22"></polyline>
                        </svg>
                    </a>
                </div>
HTML;

foreach ($files as $f) {
    if (basename($f) == 'landpage.html' || basename($f) == 'index.html' || basename($f) == 'cadastro.html' || basename($f) == 'email.html') {
        continue;
    }
    
    $content = file_get_contents($f);
    if (strpos($content, '<div class="header-content">') !== false && strpos($content, 'Ir para Landing Page') === false) {
        $content = str_replace('<div class="header-content">', "<div class=\"header-content\">\n" . $svg, $content);
        file_put_contents($f, $content);
        echo "Updated: " . basename($f) . "\n";
    }
}
echo "Done.";

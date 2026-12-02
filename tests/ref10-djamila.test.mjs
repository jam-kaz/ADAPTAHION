import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Точка входа приложения подключена', () => {
    const html = readFileSync('index.html', 'utf8');

    assert.ok(html.includes('js/app.js'));
});

test('Основные модули приложения существуют', () => {
    const files = [
        'js/app.js',
        'js/store/db.js',
        'js/services/analyticsService.js',
        'js/views/studentView.js',
        'js/components/uiKit.js'
    ];

    for (const file of files) {
        assert.ok(
            readFileSync(file, 'utf8').length > 0,
            file
        );
    }
});

import js from '@eslint/js';
import globals from 'globals';

export default [
    // Базовый рекомендуемый набор правил ESLint
    js.configs.recommended,

    // Указываем проверяемые компоненты и игнорируемые папки
    {
        files: ['js/**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.browser
            }
        },
        rules: {
            // Проверка цикломатической сложности (не более 10 ветвлений на функцию)
            'complexity': ['warn', { max: 10 }],
            // Контроль размера модулей (не более 300 строк на файл)
            'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
            // Контроль размера отдельных функций (не более 60 строк)
            'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
            // Запрет неиспользуемых переменных и импортов
            'no-unused-vars': 'warn',
            // Запрет дублирования ключей в объектах и дублирования условий
            'no-dupe-keys': 'error',
            'no-duplicate-case': 'error',
            // Требование строгого равенства (=== вместо ==)
            'eqeqeq': ['warn', 'always'],
            // Запрет объявления переменных через устаревший var
            'no-var': 'error',
            'prefer-const': 'warn'
        }
    },
    {
        ignores: ['node_modules/**', 'tests/**', 'test-support/**']
    }
];
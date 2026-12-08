import globals from "globals";

export default [
    {
        ignores: [
            "node_modules/**",
            "dist/**",
            "build/**",
            "coverage/**",
            "tests/**",
            "reports/**",
            "**/*.config.*"
        ]
    },
    {
        files: ["**/*.{js,mjs,cjs,jsx}"],

        languageOptions: {
            ecmaVersion: "latest",
            globals: {
                ...globals.browser
            },
            parserOptions: {
                ecmaFeatures: {
                    jsx: true
                }
            }
        },

        rules: {
            "no-undef": "error",
            "no-unreachable": "error",
            "no-dupe-keys": "error",
            "no-dupe-args": "error",

            "no-unused-vars": "warn",
            "no-empty": "warn",
            "eqeqeq": ["warn", "always"],

            "complexity": ["warn", 10],

            "max-lines": [
                "warn",
                {
                    max: 300,
                    skipBlankLines: true,
                    skipComments: true
                }
            ]
        }
    }
];

const js = require("@eslint/js");

module.exports = [
    // Start with ESLint recommended rules (like CheckStyle's standard ruleset)
    js.configs.recommended,

    // Global configuration for all JS files
    {
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: "commonjs",
            globals: {
                // Node.js globals
                require: "readonly",
                module: "readonly",
                exports: "readonly",
                __dirname: "readonly",
                __filename: "readonly",
                process: "readonly",
                console: "readonly",
                Buffer: "readonly",
                setTimeout: "readonly",
                setInterval: "readonly",
                clearTimeout: "readonly",
                clearInterval: "readonly",
            },
        },

        rules: {
            // ── Code Quality (like CheckStyle) ──────────────────────────
            "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
            "no-undef": "error",
            "no-console": "off",             // Allow console in Node.js
            "no-debugger": "error",
            "no-duplicate-case": "error",
            "no-empty": "warn",
            "no-extra-semi": "warn",
            "no-unreachable": "error",
            "no-constant-condition": "warn",

            // ── Best Practices ──────────────────────────────────────────
            "eqeqeq": ["warn", "always"],    // Enforce === over ==
            "no-eval": "error",
            "no-implied-eval": "error",
            "no-var": "warn",                // Prefer let/const
            "prefer-const": "warn",
            "no-throw-literal": "warn",
            "no-self-assign": "error",
            "no-self-compare": "error",
            "no-redeclare": "error",

            // ── Style ───────────────────────────────────────────────────
            "semi": ["warn", "always"],       // Require semicolons
            "quotes": ["warn", "single", { avoidEscape: true }],
            "indent": ["warn", 2, { SwitchCase: 1 }],
            "comma-dangle": ["warn", "always-multiline"],
            "no-trailing-spaces": "warn",
            "no-multiple-empty-lines": ["warn", { max: 2 }],
            "eol-last": ["warn", "always"],
            "brace-style": ["warn", "1tbs", { allowSingleLine: true }],
            "space-before-blocks": "warn",
            "keyword-spacing": "warn",
            "space-infix-ops": "warn",
            "object-curly-spacing": ["warn", "always"],
        },
    },

    // Test file overrides (Jest)
    {
        files: ["tests/**/*.js", "**/*.test.js", "**/*.spec.js"],
        languageOptions: {
            globals: {
                // Jest globals
                describe: "readonly",
                it: "readonly",
                test: "readonly",
                expect: "readonly",
                beforeAll: "readonly",
                afterAll: "readonly",
                beforeEach: "readonly",
                afterEach: "readonly",
                jest: "readonly",
            },
        },
        rules: {
            "no-unused-vars": "off",          // Test files often have unused vars
        },
    },

    // Playwright functional tests (browser context)
    {
        files: ["tests/functional/**/*.js"],
        languageOptions: {
            globals: {
                fetch: "readonly",
                document: "readonly",
                localStorage: "readonly",
                window: "readonly",
                location: "readonly",
            },
        },
    },

    // Browser-side JS (public folder)
    {
        files: ["public/**/*.js"],
        languageOptions: {
            sourceType: "script",
            globals: {
                window: "readonly",
                document: "readonly",
                localStorage: "readonly",
                fetch: "readonly",
                alert: "readonly",
                confirm: "readonly",
                location: "readonly",
                FormData: "readonly",
                URLSearchParams: "readonly",
                HTMLElement: "readonly",
                Event: "readonly",
            },
        },
    },

    // Ignore patterns
    {
        ignores: [
            "node_modules/**",
            "playwright-report/**",
            "test-results/**",
            "*.config.js",
            ".scannerwork/**",
        ],
    },
];

const path = require('path');

module.exports = {
    all: true,
    // json-summary and json are what the coverage report of a pull request reads
    reporter: ['html', 'text', 'json-summary', 'json'],
    // The totals of the package, also what karma checks for the client: entry points such as
    // server/index.js stay at 0%, so no per-file check
    'check-coverage': true,
    'per-file': false,
    lines: 90,
    statements: 90,
    functions: 90,
    branches: 80,

    'report-dir': path.join(__dirname, '.nyc_output', 'coverage'),
    'skip-full': true,
    watermarks: {
        lines: [80, 95],
        functions: [80, 95],
        branches: [80, 95],
        statements: [80, 95],
    },
    include: ['common/**', 'server/**'],
    exclude: ['**/*.spec.js', '**/*.spec.ts', '**/*.conf.js', '**/*.config.js', '**/*.d.ts', 'common/**/*.js'],
};

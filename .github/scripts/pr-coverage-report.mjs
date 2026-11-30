// Renders the coverage report of a pull request as one markdown comment.
//
// Reads the Istanbul json-summary and json (coverage-final.json) reports of the pull request and the
// json-summary of its base branch for every package, as the CI workflow downloads them, and writes
// per package the totals with the delta against the base, the files the pull request changed and the
// files whose coverage moved without being changed. Files are named /codebase/... in the reports,
// because every package runs its tests in Docker at /codebase.
//
// Usage: node pr-coverage-report.mjs <changed-files.txt> <report.md>
// Environment: GITHUB_REPOSITORY and HEAD_SHA build the links to the files.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const REPORT_ROOT = '/codebase';

const PACKAGES = [
    {
        name: 'ilc/server',
        folder: 'ilc',
        summary: 'src-server-side-tests-artifacts/coverage/coverage-summary.json',
        final: 'src-server-side-tests-artifacts/coverage/coverage-final.json',
        baseSummary: 'dest-server-side-tests-artifacts/coverage/coverage-summary.json',
    },
    {
        name: 'ilc/client',
        folder: 'ilc',
        summary: 'src-client-side-tests-artifacts/coverage-summary.json',
        final: 'src-client-side-tests-artifacts/coverage-final.json',
        baseSummary: 'dest-client-side-tests-artifacts/coverage-summary.json',
    },
    {
        name: 'registry',
        folder: 'registry',
        summary: 'src-registry-tests-artifacts/coverage/coverage-summary.json',
        final: 'src-registry-tests-artifacts/coverage/coverage-final.json',
        baseSummary: 'dest-registry-tests-artifacts/coverage/coverage-summary.json',
    },
    {
        name: 'registry/client',
        folder: 'registry',
        summary: 'src-registry-client-tests-artifacts/coverage-summary.json',
        final: 'src-registry-client-tests-artifacts/coverage-final.json',
        baseSummary: 'dest-registry-client-tests-artifacts/coverage-summary.json',
    },
];

const METRICS = ['lines', 'statements', 'branches', 'functions'];

// The watermarks of ilc/nyc.config.js
function statusIcon(pct) {
    if (pct >= 95) return '🟢';
    if (pct >= 80) return '🟠';
    return '🔴';
}

function formatDelta(pct, basePct) {
    if (basePct === undefined) return '';
    const delta = Math.round((pct - basePct) * 100) / 100;
    if (delta === 0) return ' (±0)';
    return ` (${delta > 0 ? '+' : '−'}${Math.abs(delta)})`;
}

function formatMetric(metric, baseMetric, withIcon) {
    const icon = withIcon ? `${statusIcon(metric.pct)} ` : '';
    return `${icon}${metric.pct}%${formatDelta(metric.pct, baseMetric?.pct)}`;
}

// A line is uncovered when none of the statements starting on it ran, as the Istanbul reporters count it
function uncoveredLines(fileCoverage) {
    const lineHits = new Map();
    for (const [id, location] of Object.entries(fileCoverage.statementMap)) {
        const line = location.start.line;
        lineHits.set(line, Math.max(lineHits.get(line) ?? 0, fileCoverage.s[id]));
    }
    const lines = [...lineHits.entries()]
        .filter(([, hits]) => hits === 0)
        .map(([line]) => line)
        .sort((a, b) => a - b);
    const ranges = [];
    for (const line of lines) {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === line - 1) last[1] = line;
        else ranges.push([line, line]);
    }
    return ranges;
}

function formatRanges(ranges, fileUrl) {
    return ranges.map(([from, to]) => {
        const label = from === to ? `${from}` : `${from}-${to}`;
        return `[${label}](${fileUrl}#L${from}${from === to ? '' : `-L${to}`})`;
    });
}

async function readJson(file) {
    return JSON.parse(await readFile(file, 'utf8'));
}

function repoPath(reportPath, folder) {
    return path.posix.join(folder, path.posix.relative(REPORT_ROOT, reportPath));
}

function coverageMoved(summary, baseSummary) {
    return METRICS.some((metric) => summary[metric].pct !== baseSummary[metric].pct);
}

function fileRow({ repoFile, summary, baseSummary, final, fileUrl }) {
    const cells = METRICS.map((metric) => formatMetric(summary[metric], baseSummary?.[metric], false));
    const uncovered = final ? formatRanges(uncoveredLines(final), fileUrl) : [];
    const shown = uncovered.slice(0, 10);
    const rest = uncovered.length - shown.length;
    const uncoveredCell = shown.join(', ') + (rest > 0 ? `, … ${rest} more` : '');
    const name = baseSummary ? repoFile : `${repoFile} *(new)*`;
    return `| [${name}](${fileUrl}) | ${cells.join(' | ')} | ${uncoveredCell} |`;
}

function fileTable(rows) {
    return [
        '| File | Lines | Statements | Branches | Functions | Uncovered lines |',
        '| --- | --- | --- | --- | --- | --- |',
        ...rows,
    ].join('\n');
}

async function packageReport(pkg, changedFiles, { repository, headSha }) {
    const [summary, final, baseSummary] = await Promise.all([
        readJson(pkg.summary),
        readJson(pkg.final),
        readJson(pkg.baseSummary),
    ]);

    const totalCells = METRICS.map((metric) => formatMetric(summary.total[metric], baseSummary.total[metric], true));
    const totalRow = `| ${pkg.name} | ${totalCells.join(' | ')} |`;

    const changedRows = [];
    const affectedRows = [];
    for (const [reportFile, fileSummary] of Object.entries(summary)) {
        if (reportFile === 'total') continue;
        const repoFile = repoPath(reportFile, pkg.folder);
        const fileBaseSummary = baseSummary[reportFile];
        const row = {
            repoFile,
            summary: fileSummary,
            baseSummary: fileBaseSummary,
            final: final[reportFile],
            fileUrl: `https://github.com/${repository}/blob/${headSha}/${repoFile}`,
        };
        if (changedFiles.has(repoFile)) changedRows.push(row);
        else if (!fileBaseSummary || coverageMoved(fileSummary, fileBaseSummary)) affectedRows.push(row);
    }
    const byLinesAsc = (a, b) => a.summary.lines.pct - b.summary.lines.pct;
    changedRows.sort(byLinesAsc);
    affectedRows.sort(byLinesAsc);

    const sections = [];
    if (changedRows.length > 0) {
        sections.push(`### ${pkg.name}: changed files\n\n${fileTable(changedRows.map(fileRow))}`);
    }
    if (affectedRows.length > 0) {
        sections.push(
            `<details><summary>${pkg.name}: ${affectedRows.length} unchanged file(s) whose coverage moved</summary>\n\n${fileTable(affectedRows.map(fileRow))}\n\n</details>`,
        );
    }
    return { totalRow, sections };
}

async function main() {
    const [changedFilesPath, reportPath] = process.argv.slice(2);
    if (!changedFilesPath || !reportPath) {
        throw new Error('Usage: node pr-coverage-report.mjs <changed-files.txt> <report.md>');
    }
    const context = { repository: process.env.GITHUB_REPOSITORY, headSha: process.env.HEAD_SHA };
    const changedFiles = new Set((await readFile(changedFilesPath, 'utf8')).split('\n').filter(Boolean));

    const reports = await Promise.all(PACKAGES.map((pkg) => packageReport(pkg, changedFiles, context)));

    const totals = [
        '| Package | Lines | Statements | Branches | Functions |',
        '| --- | --- | --- | --- | --- |',
        ...reports.map((report) => report.totalRow),
    ].join('\n');
    const sections = reports.flatMap((report) => report.sections);
    const body = [
        '## Coverage report',
        totals,
        ...(sections.length > 0 ? sections : ['No changed source files, no file whose coverage moved.']),
        `<sub>Delta in percentage points against the base branch. Lines link to commit ${context.headSha?.slice(0, 7)}.</sub>`,
    ].join('\n\n');
    await writeFile(reportPath, `${body}\n`);
}

await main();

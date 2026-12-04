#!/usr/bin/env node
/**
 * Builds the nightly result email from Playwright JSON reports.
 * Usage: node scripts/build-nightly-email.js <summaryDir> <outFile>
 * Writes the HTML body to <outFile> and a `subject` output for GitHub Actions.
 */
const fs = require('fs');
const path = require('path');

const [summaryDir = 'summary', outFile = 'email.html'] = process.argv.slice(2);
const env = process.env;
const projects = (env.PROJECTS || '').split(',').filter(Boolean);
const overall = env.OVERALL || 'unknown';
const passed = overall === 'success';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtDuration = (ms) => {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};

/** Collect failed test titles from the Playwright JSON suite tree. */
function collectFailures(suites, trail = [], out = []) {
  for (const suite of suites || []) {
    const next = suite.title ? [...trail, suite.title] : trail;
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) {
        if (t.status === 'unexpected') {
          const last = (t.results || []).at(-1);
          const msg = last?.error?.message?.split('\n')[0]?.replace(/\u001b\[[0-9;]*m/g, '') ?? '';
          out.push({ title: [...next, spec.title].join(' › '), error: msg });
        }
      }
    }
    collectFailures(suite.suites, next, out);
  }
  return out;
}

const totals = { passed: 0, failed: 0, flaky: 0, skipped: 0 };
const rows = [];
const failures = [];

for (const project of projects) {
  const file = path.join(summaryDir, `${project}.json`);
  if (!fs.existsSync(file)) {
    rows.push({ project, status: 'NO RESULTS', color: '#8D99AE', passed: '-', failed: '-', flaky: '-', skipped: '-', duration: '-' });
    continue;
  }
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  const st = report.stats || {};
  const r = { passed: st.expected || 0, failed: st.unexpected || 0, flaky: st.flaky || 0, skipped: st.skipped || 0 };
  Object.keys(totals).forEach((k) => (totals[k] += r[k]));
  collectFailures(report.suites).forEach((f) => failures.push({ project, ...f }));
  rows.push({
    project,
    status: r.failed ? 'FAILED' : 'PASSED',
    color: r.failed ? '#D64545' : '#00B2A9',
    ...r,
    duration: fmtDuration(st.duration || 0),
  });
}

const date = new Date().toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric' });
const statusWord = passed ? 'PASSED' : overall === 'cancelled' ? 'CANCELLED' : 'FAILED';
const subject = `${passed ? '✅' : '❌'} Nightly regression ${statusWord}: ${totals.passed} passed, ${totals.failed} failed (${date})`;

const td = 'padding:8px 12px;border-bottom:1px solid #E5E7EB;';
const html = `<!DOCTYPE html>
<html><body style="margin:0;background:#F4F4F4;font-family:Segoe UI,Arial,sans-serif;color:#041E42;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:8px;overflow:hidden;">
  <div style="background:${passed ? '#00B2A9' : '#D64545'};color:#fff;padding:20px 24px;">
    <div style="font-size:13px;opacity:.9;">${esc(env.REPO || '')} · ${esc(date)}</div>
    <div style="font-size:22px;font-weight:600;margin-top:4px;">Nightly regression ${statusWord.toLowerCase()}</div>
  </div>
  <div style="padding:20px 24px;">
    <p style="margin:0 0 16px;font-size:15px;">
      <b>${totals.passed}</b> passed · <b style="color:#D64545;">${totals.failed}</b> failed ·
      <b>${totals.flaky}</b> flaky · <b>${totals.skipped}</b> skipped
    </p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr style="background:#041E42;color:#fff;text-align:left;">
        <th style="padding:8px 12px;">Project</th><th style="padding:8px 12px;">Status</th>
        <th style="padding:8px 12px;">Passed</th><th style="padding:8px 12px;">Failed</th>
        <th style="padding:8px 12px;">Flaky</th><th style="padding:8px 12px;">Skipped</th>
        <th style="padding:8px 12px;">Duration</th>
      </tr>
      ${rows.map((r) => `<tr>
        <td style="${td}">${esc(r.project)}</td>
        <td style="${td}color:${r.color};font-weight:600;">${r.status}</td>
        <td style="${td}">${r.passed}</td><td style="${td}">${r.failed}</td>
        <td style="${td}">${r.flaky}</td><td style="${td}">${r.skipped}</td>
        <td style="${td}">${r.duration}</td></tr>`).join('')}
    </table>
    ${failures.length ? `
    <h3 style="margin:24px 0 8px;font-size:16px;">Failed tests</h3>
    <ul style="padding-left:18px;margin:0;font-size:13px;">
      ${failures.slice(0, 50).map((f) => `<li style="margin-bottom:6px;"><b>[${esc(f.project)}]</b> ${esc(f.title)}
        ${f.error ? `<br><span style="color:#8D99AE;">${esc(f.error.slice(0, 200))}</span>` : ''}</li>`).join('')}
    </ul>
    ${failures.length > 50 ? `<p style="font-size:13px;">…and ${failures.length - 50} more.</p>` : ''}` : ''}
    <p style="margin:24px 0 0;">
      <a href="${esc(env.RUN_URL || '#')}" style="background:#041E42;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none;font-size:14px;">View run${passed ? '' : ' and download reports'}</a>
    </p>
    ${passed ? '' : `<p style="font-size:13px;color:#8D99AE;margin-top:16px;">Screenshots, videos and traces are in the <b>nightly-report-*</b> and <b>nightly-failures-*</b> artifacts of the run.</p>`}
  </div>
  <div style="padding:12px 24px;background:#F4F4F4;font-size:12px;color:#8D99AE;">
    Branch ${esc(env.BRANCH || '')} · Commit ${esc((env.SHA || '').slice(0, 7))} · Trigger: ${esc(env.TRIGGER || '')}
  </div>
</div></body></html>`;

fs.writeFileSync(outFile, html);
if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `subject=${subject}\n`);
console.log(subject);

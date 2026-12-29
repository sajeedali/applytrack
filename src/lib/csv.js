/** CSV export. Excel and Sheets both want CRLF rows and doubled quotes. */
import { STATUS_LABEL } from './model.js';

const COLUMNS = [
  ['title', 'Role'],
  ['company', 'Company'],
  ['location', 'Location'],
  ['salary', 'Salary'],
  ['status', 'Status'],
  ['savedAt', 'Saved'],
  ['appliedAt', 'Applied'],
  ['url', 'URL'],
  ['source', 'Source'],
  ['notes', 'Notes'],
];

function cell(value) {
  const s = value == null ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(apps) {
  const head = COLUMNS.map(([, label]) => cell(label)).join(',');
  const rows = apps.map((app) =>
    COLUMNS.map(([key]) => {
      if (key === 'status') return cell(STATUS_LABEL[app.status] || app.status);
      if (key === 'savedAt' || key === 'appliedAt') return cell(app[key] ? app[key].slice(0, 10) : '');
      return cell(app[key]);
    }).join(','),
  );
  // Leading BOM so Excel opens UTF-8 names correctly.
  return `﻿${[head, ...rows].join('\r\n')}`;
}

export function downloadCsv(apps, filename = `applytrack-${new Date().toISOString().slice(0, 10)}.csv`) {
  const blob = new Blob([toCsv(apps)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

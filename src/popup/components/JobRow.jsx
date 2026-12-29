import { useState } from 'react';
import StatusPill from './StatusPill.jsx';
import { daysSince, formatDate } from '../../lib/model.js';

export default function JobRow({ app, open, onToggle, onPatch, onRemove }) {
  const [confirming, setConfirming] = useState(false);
  const waiting = app.status === 'applied' ? daysSince(app.appliedAt) : null;

  const setStatus = (status) => {
    const patch = { status };
    // Stamp the apply date the first time it reaches Applied; that date is what
    // the follow-up reminder counts from.
    if (status === 'applied' && !app.appliedAt) patch.appliedAt = new Date().toISOString();
    if (status !== 'applied') patch.remindedAt = null;
    onPatch(app.id, patch);
  };

  return (
    <li className="bx p-2.5">
      <div className="flex items-start gap-2">
        <button className="min-w-0 flex-1 text-left" onClick={onToggle} aria-expanded={open}>
          <div className="truncate font-bold leading-tight">{app.title}</div>
          <div className="truncate text-[12px] text-[#5c5850]">
            {[app.company, app.location].filter(Boolean).join(' · ') || '—'}
          </div>
        </button>
        <StatusPill value={app.status} onChange={setStatus} />
      </div>

      {waiting != null && waiting >= 7 && (
        <div className="mt-1.5 border-2 border-[#222] px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: '#e3c27a' }}>
          No reply in {waiting} days. Worth a nudge.
        </div>
      )}

      {open && (
        <div className="mt-2 grid gap-2 border-t-2 border-dashed border-[#222] pt-2">
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
            <div>
              <span className="label">Saved</span>
              <div>{formatDate(app.savedAt)}</div>
            </div>
            <div>
              <span className="label">Applied</span>
              <div>{formatDate(app.appliedAt)}</div>
            </div>
            {app.salary && (
              <div className="col-span-2">
                <span className="label">Salary</span>
                <div>{app.salary}</div>
              </div>
            )}
          </div>

          <label className="grid gap-1">
            <span className="label">Notes</span>
            <textarea
              className="field resize-y"
              rows={2}
              value={app.notes}
              placeholder="Recruiter name, interview date, what to prepare…"
              onChange={(e) => onPatch(app.id, { notes: e.target.value })}
            />
          </label>

          {app.jd && (
            <details>
              <summary className="label cursor-pointer">Job description</summary>
              <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap text-[11px] leading-snug text-[#5c5850]">
                {app.jd}
              </p>
            </details>
          )}

          <div className="flex gap-1.5">
            {app.url && (
              <a className="btn flex-1 text-center text-[11px] no-underline" href={app.url} target="_blank" rel="noreferrer">
                Open posting ↗
              </a>
            )}
            {confirming ? (
              <>
                <button className="btn text-[11px]" style={{ background: '#d9a09a' }} onClick={() => onRemove(app.id)}>
                  Delete
                </button>
                <button className="btn text-[11px]" onClick={() => setConfirming(false)}>
                  Keep
                </button>
              </>
            ) : (
              <button className="btn text-[11px]" onClick={() => setConfirming(true)}>
                Remove
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import SavePanel from './components/SavePanel.jsx';
import JobRow from './components/JobRow.jsx';
import { parseActiveTab } from './activeTab.js';
import { downloadCsv } from '../lib/csv.js';
import { makeApplication, STATUSES, STATUS_LABEL } from '../lib/model.js';
import {
  addApplication,
  findByUrl,
  getApplications,
  getSettings,
  onApplicationsChanged,
  removeApplication,
  setSettings,
  stripQuery,
  updateApplication,
} from '../lib/storage.js';

export default function App() {
  const [apps, setApps] = useState([]);
  const [settings, setLocalSettings] = useState({ followUpDays: 7, notifications: true });
  const [scan, setScan] = useState({ loading: true, job: null, error: null });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    getApplications().then((loaded) => {
      setApps(loaded);
      // Dev preview only: open a card so the detail view can be screenshotted.
      if (import.meta.env?.DEV && new URLSearchParams(location.search).has('open')) {
        setOpenId(loaded[0]?.id ?? null);
      }
    });
    getSettings().then(setLocalSettings);
    parseActiveTab().then(({ job, error }) => setScan({ loading: false, job, error }));
    return onApplicationsChanged(setApps);
  }, []);

  // Already in the pipeline? Compare without tracking parameters.
  const existing = useMemo(() => {
    if (!scan.job?.url) return null;
    const bare = stripQuery(scan.job.url);
    return apps.find((a) => stripQuery(a.url) === bare) || null;
  }, [apps, scan.job]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => (filter === 'all' ? true : a.status === filter))
      .filter((a) =>
        !q
          ? true
          : [a.title, a.company, a.location, a.notes].some((v) => (v || '').toLowerCase().includes(q)),
      );
  }, [apps, query, filter]);

  const live = apps.filter((a) => a.status !== 'closed').length;

  const save = async (job) => {
    // Re-check at save time: the same posting can be open in two tabs.
    if (await findByUrl(job.url)) return;
    setApps(await addApplication(makeApplication(job)));
  };

  const patch = async (id, changes) => {
    setApps((current) => current.map((a) => (a.id === id ? { ...a, ...changes } : a)));
    await updateApplication(id, changes);
  };

  const remove = async (id) => {
    setOpenId((current) => (current === id ? null : current));
    setApps(await removeApplication(id));
  };

  const revealExisting = () => {
    setFilter('all');
    setQuery('');
    setOpenId(existing.id);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex max-h-[580px] min-h-[380px] flex-col gap-2.5 p-3">
      <header className="flex items-center justify-between">
        <div className="flex items-baseline gap-1.5">
          <h1 className="text-[17px] font-black uppercase tracking-tight">ApplyTrack</h1>
          <span className="text-[11px] text-[#5c5850]">{live} live</span>
        </div>
        <div className="flex gap-1.5">
          <button className="btn text-[11px]" onClick={() => downloadCsv(apps)} disabled={!apps.length} title="Export CSV">
            CSV
          </button>
          <button
            className="btn text-[11px]"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            title="Settings"
          >
            ⚙
          </button>
        </div>
      </header>

      {showSettings && (
        <div className="bx grid gap-2 p-3">
          <label className="grid gap-1">
            <span className="label">Follow-up reminder after</span>
            <select
              className="field"
              value={settings.followUpDays}
              onChange={async (e) => setLocalSettings(await setSettings({ followUpDays: Number(e.target.value) }))}
            >
              {[3, 5, 7, 10, 14].map((d) => (
                <option key={d} value={d}>
                  {d} days with no reply
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={async (e) => setLocalSettings(await setSettings({ notifications: e.target.checked }))}
            />
            <span>Desktop reminders</span>
          </label>
          <p className="text-[11px] text-[#5c5850]">
            Everything is stored in this browser only. Nothing is sent anywhere.
          </p>
        </div>
      )}

      {scan.loading ? (
        <div className="bx p-3 text-[12px] text-[#5c5850]">Reading this page…</div>
      ) : (
        <SavePanel job={scan.job} existing={existing} onSave={save} onOpen={revealExisting} />
      )}

      {!scan.loading && !scan.job && scan.error && (
        <div className="bx p-3 text-[12px] text-[#5c5850]">{scan.error}</div>
      )}

      <div className="flex gap-1.5">
        <input
          className="field"
          placeholder="Search roles, companies…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search applications"
        />
        <select className="field w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option value="all">All ({apps.length})</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]} ({apps.filter((a) => a.status === s).length})
            </option>
          ))}
        </select>
      </div>

      <div ref={listRef} className="-mr-1 flex-1 overflow-y-auto pr-1">
        {visible.length ? (
          <ul className="grid list-none gap-2 p-0">
            {visible.map((app) => (
              <JobRow
                key={app.id}
                app={app}
                open={openId === app.id}
                onToggle={() => setOpenId((id) => (id === app.id ? null : app.id))}
                onPatch={patch}
                onRemove={remove}
              />
            ))}
          </ul>
        ) : (
          <p className="px-1 py-6 text-center text-[12px] text-[#5c5850]">
            {apps.length ? 'Nothing matches that.' : 'No applications yet. Open a job posting and save it.'}
          </p>
        )}
      </div>
    </div>
  );
}

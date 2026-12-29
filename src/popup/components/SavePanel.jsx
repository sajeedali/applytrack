import { useEffect, useState } from 'react';

const SOURCE_LABEL = {
  linkedin: 'LinkedIn',
  indeed: 'Indeed',
  naukri: 'Naukri',
  generic: 'Job page',
  manual: 'This page',
};

/** The top card: what was read off the current tab, editable before saving. */
export default function SavePanel({ job, existing, onSave, onOpen }) {
  const [form, setForm] = useState(() => pick(job));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(pick(job));
  }, [job]);

  if (existing) {
    return (
      <div className="bx p-3" style={{ background: '#b8c4a0' }}>
        <div className="label">Already tracked</div>
        <div className="mt-1 font-bold leading-tight">{existing.title}</div>
        <div className="text-[12px]">{existing.company}</div>
        <button className="btn mt-2 text-[11px]" onClick={onOpen}>
          Show it below ↓
        </button>
      </div>
    );
  }

  if (!job) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const thin = !form.title || !form.company;

  const save = async () => {
    setSaving(true);
    try {
      await onSave({ ...job, ...form });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bx p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="label">Save this role</span>
        <span className="border-2 border-[#222] px-1 text-[10px] font-bold" style={{ background: '#a9c1cc' }}>
          {SOURCE_LABEL[job.source] || 'Page'}
        </span>
      </div>

      {thin && (
        <p className="mt-1 text-[11px] text-[#5c5850]">
          Couldn’t read everything from this page. Fill in what’s missing.
        </p>
      )}

      <div className="mt-2 grid gap-1.5">
        <input className="field font-bold" value={form.title} onChange={set('title')} placeholder="Role title" aria-label="Role title" />
        <input className="field" value={form.company} onChange={set('company')} placeholder="Company" aria-label="Company" />
        <div className="grid grid-cols-2 gap-1.5">
          <input className="field" value={form.location} onChange={set('location')} placeholder="Location" aria-label="Location" />
          <input className="field" value={form.salary} onChange={set('salary')} placeholder="Salary" aria-label="Salary" />
        </div>
      </div>

      <button className="btn mt-2 w-full" style={{ background: '#e3c27a' }} onClick={save} disabled={saving || !form.title}>
        {saving ? 'Saving…' : '+ Save to pipeline'}
      </button>
    </div>
  );
}

function pick(job) {
  return {
    title: job?.title || '',
    company: job?.company || '',
    location: job?.location || '',
    salary: job?.salary || '',
  };
}

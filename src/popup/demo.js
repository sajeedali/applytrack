/** Demo data for the dev preview only.
 *
 *  Opening the popup outside the extension (npm run preview) has no chrome.*
 *  APIs, so storage falls back to localStorage. This seeds it with a plausible
 *  pipeline so the UI can be looked at — and screenshotted — without installing
 *  anything. Vite strips this whole module from a production build.
 */
import { makeApplication } from '../lib/model.js';
import { getApplications, setApplications } from '../lib/storage.js';

export const DEMO_JOB = {
  title: 'Product Engineer',
  company: 'Kestrel Software',
  location: 'Remote (UK)',
  salary: '£55,000 – £70,000',
  url: 'https://www.linkedin.com/jobs/view/4099123456/',
  source: 'linkedin',
  jd: 'React, Node and a product team that ships weekly.',
  confidence: 'high',
};

const SEED = [
  { title: 'Senior Frontend Engineer', company: 'Acme Labs', location: 'London (remote)', salary: '£65,000 – £80,000', source: 'linkedin', status: 'interview', days: 18, applied: 16 },
  { title: 'Full Stack Developer', company: 'Blue River Tech', location: 'Mumbai / Pune', salary: '₹ 8–14 Lacs PA', source: 'naukri', status: 'applied', days: 11, applied: 11 },
  { title: 'Backend Developer', company: 'Northwind Ltd', location: 'Manchester', salary: '£45,000 – £55,000', source: 'indeed', status: 'applied', days: 4, applied: 3 },
  { title: 'Platform Engineer', company: 'Halcyon Systems', location: 'Bengaluru', salary: 'INR 18–24 LPA', source: 'generic', status: 'saved', days: 2 },
  { title: 'React Developer (contract)', company: 'Tiny Studio', location: 'Remote', salary: '', source: 'generic', status: 'closed', days: 30, applied: 28 },
];

export async function seedDemo() {
  if ((await getApplications()).length) return;
  const ago = (d) => new Date(Date.now() - d * 86400000).toISOString();
  await setApplications(
    SEED.map((s) => ({
      ...makeApplication({ ...s, url: `https://example.com/jobs/${s.title.toLowerCase().replace(/\W+/g, '-')}` }),
      status: s.status,
      savedAt: ago(s.days),
      updatedAt: ago(s.days),
      appliedAt: s.applied ? ago(s.applied) : null,
      notes: s.status === 'interview' ? 'Second round Thursday 2pm. Prepare the design-system story.' : '',
    })),
  );
}

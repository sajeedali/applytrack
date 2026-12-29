import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// Seed a sample pipeline so the UI can be run in a normal tab, outside the extension.
//   - dev preview (`npm run preview`): opt in with ?demo, used for screenshots
//   - hosted demo build (`npm run build:demo`, VITE_DEMO=1): always seeded
// Both flags are build-time constants, so this whole branch — and demo.js with it —
// is statically dropped from the extension bundle that scripts/build.js produces.
if (import.meta.env.VITE_DEMO || (import.meta.env.DEV && new URLSearchParams(location.search).has('demo'))) {
  const { seedDemo } = await import('./demo.js');
  await seedDemo();
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

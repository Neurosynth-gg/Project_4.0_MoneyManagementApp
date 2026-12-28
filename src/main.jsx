import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Smoothly dismiss the branded loading splash screen once the app mounts
const splash = document.getElementById('app-splash');
if (splash) {
  window.setTimeout(() => {
    splash.classList.add('splash-hide');
    window.setTimeout(() => splash.remove(), 340);
  }, 420);
}

import { initPage } from './site.js';

// Show the address that wasn't found (as text, never as HTML).
const path = decodeURIComponent(location.pathname + location.search).slice(0, 80) || '/';
const slot = document.getElementById('err-path');
if (slot) slot.textContent = path;

initPage()
  .then(() => {
    // "Report this link" opens the Feedback form with the details filled in.
    document.getElementById('err-report')?.addEventListener('click', () => {
      document.getElementById('feedback-open')?.click();
      const msg = document.getElementById('fb-message');
      if (msg && !msg.value) {
        const from = document.referrer ? ` (linked from ${document.referrer})` : '';
        msg.value = `Broken link: ${path}${from}`;
      }
    });
  })
  .catch(console.error);

const sourcePage = document.currentScript.dataset.page;
function countAction(action) {
  if (navigator.globalPrivacyControl || [navigator.doNotTrack, window.doNotTrack].some(v => v === '1' || v === 'yes')) return;
  fetch('https://api.porchandpaige.com/events/' + sourcePage + '/' + action, {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer'
  }).catch(() => {});
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!event.isTrusted || document.visibilityState !== 'visible' || !link || event.defaultPrevented) return;
  if (link.hostname === 'github.com') countAction('github');
  if (link.hostname === 'porchandpaige.com') countAction('porch');
  if (link.origin === location.origin && link.pathname === '/explore/') countAction('explorer');
});

const run = document.querySelector('#run-example');
const statusLine = document.querySelector('#example-status');
const output = document.querySelector('#example-result');
if (run) run.hidden = false;
run?.addEventListener('click', async () => {
  run.disabled = true;
  output.hidden = true;
  statusLine.textContent = 'Requesting NYC records…';
  try {
    const response = await fetch(document.querySelector('#example-url').href, {
      credentials: 'omit', signal: AbortSignal.timeout(12000)
    });
    if (response.status === 429) {
      statusLine.textContent = 'Request limit reached. Try again in a minute.';
      return;
    }
    if (!response.ok) throw new Error();
    const {results, matched} = await response.json();
    statusLine.textContent = 'Showing ' + results.length + ' of ' + matched.toLocaleString('en-US') + ' matches. Open raw JSON for attribution and pagination.';
    output.textContent = JSON.stringify(results, null, 2);
    output.hidden = false;
    countAction('example_ok');
  } catch {
    statusLine.textContent = 'Could not load the example. Open raw JSON or try again.';
  } finally {
    run.disabled = false;
  }
});

/* global AbortSignal, console, document, fetch */
// The "Tell me when it's ready" box. It says it worked only when the server said so.
const form = document.getElementById('join');
const { email, website } = form.elements;
const button = form.querySelector('button');
const said = form.querySelector('[role=status]');

const say = (text, bad = false) => {
  said.textContent = text;
  form.classList.toggle('bad', bad);
  email.setAttribute('aria-invalid', String(bad));
};

form.noValidate = true;
email.addEventListener('input', () => said.textContent && say(''));
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (button.disabled) return;
  const address = email.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address) || address.length > 254) {
    say(address ? 'Check your email. It should look like name@example.com.' : 'Type your email first.', true);
    email.focus();
    return;
  }
  // People never see this field; only programs fill it in.
  if (website.value) return;
  const { url, key } = form.dataset;
  button.disabled = true;
  say('Adding you...');
  try {
    const res = await fetch(`${url}/rest/v1/rpc/join_launch_list`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ address }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) {
      // The database's own code for "too many in the last hour", see join_launch_list.
      const { code } = await res.json().catch(() => ({}));
      if (code === '54000') {
        say('Too many people are signing up right now. Please try again in an hour.', true);
        return;
      }
      throw new Error(`join ${res.status}`);
    }
    form.classList.add('done');
    say("You're on the list. We'll email you when it's ready.");
    said.focus();
  } catch (err) {
    console.warn(err);
    say("That didn't work. Check your internet and try again.", true);
  } finally {
    button.disabled = false;
  }
});

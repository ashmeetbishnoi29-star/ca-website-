const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.topbar nav');
menuButton?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
}));

const bookingForm = document.querySelector('#booking-form');
bookingForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const note = document.querySelector('#form-note');
  const button = bookingForm.querySelector('.submit-button');
  const values = Object.fromEntries(new FormData(bookingForm).entries());
  if (values.website) return;
  const config = window.SUPABASE_CONFIG || {};
  if (!config.url || !config.publishableKey) {
    note.textContent = 'Booking is not connected yet. Please try again later.';
    note.classList.remove('is-confirmed');
    return;
  }
  button.disabled = true;
  button.textContent = 'Sending request…';
  note.textContent = '';
  try {
    const response = await fetch(`${config.url}/functions/v1/booking-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: config.publishableKey },
      body: JSON.stringify({
        name: String(values.name || '').trim(),
        contact: String(values.contact || '').trim(),
        service: values.service,
        preferred_date: values.date || null,
        note: String(values.note || '').trim(),
        website: ''
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'We could not save your request. Please try again.');
    bookingForm.reset();
    note.textContent = 'Thank you — your fitting request has been received.';
    note.classList.add('is-confirmed');
  } catch (error) {
    note.textContent = error.message || 'We could not save your request. Please try again.';
    note.classList.remove('is-confirmed');
  } finally {
    button.disabled = false;
    button.innerHTML = 'Request an appointment <span>↗</span>';
  }
});

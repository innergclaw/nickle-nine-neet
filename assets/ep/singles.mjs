import { access, endpoint, validDownload } from './delivery.mjs';

const links = {
  "I MAY BE LIGHT SKIN": "https://buy.stripe.com/28E6oH6mggZn7vIc228IU00",
  "I WISH A BITCH WOULD": "https://buy.stripe.com/6oU6oHcKE7oN17kc228IU01",
  "COMFORTABILITY": "https://buy.stripe.com/6oUbJ1aCw6kJbLYeaa8IU02",
  "ON THE WIRE": "https://buy.stripe.com/4gM4gz4e8gZn2boc228IU03",
  "RUN EM OFF THE CORNER": "https://buy.stripe.com/4gM7sL3a4bF35nA6HI8IU04"
};
const cards = new Map(Array.from(document.querySelectorAll('[data-track]'), card =>
  [card.querySelector('h3').textContent.trim(), card]));
const panel = document.querySelector('#delivery');
const retry = panel.querySelector('button');
const credentials = access(location.hash);
const returning = /(?:^#|&)(session_id|token)=/.test(location.hash);

function show(message, canRetry = false) {
  panel.hidden = false;
  panel.querySelector('p').textContent = message;
  retry.hidden = !canRetry;
}

async function checkout() {
  const response = await fetch(new URL('health', endpoint), {cache: 'no-store'});
  if (!response.ok || !(await response.json()).enabled) return;
  for (const [title, card] of cards) {
    const button = card.querySelector('button.track-buy');
    if (!button || !Object.hasOwn(links, title)) continue;
    button.onclick = () => location.assign(links[title]);
    button.disabled = false;
  }
}

async function download() {
  show('Checking your payment…');
  panel.scrollIntoView({block:'center'});
  try {
    for (let attempt = 0; attempt < 12; attempt++) {
      const response = await fetch(endpoint, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(credentials), cache:'no-store', signal:AbortSignal.timeout(10000)
      });
      if (response.status === 404) {
        await new Promise(resolve => setTimeout(resolve, 2500));
        continue;
      }
      if (response.status === 410) {
        return show('Download access has expired or been revoked. Contact handsoverfistmusic@gmail.com with your receipt.');
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      const card = cards.get(data.title);
      if (!card || !validDownload(data)) throw new Error();
      const button = card.querySelector('button.track-buy');
      const save = document.createElement('a');
      save.className = 'track-buy';
      save.textContent = 'Download MP3 ↓';
      save.href = data.download_url;
      button.replaceWith(save);
      show(data.title + ' is ready. Tap Download MP3 if the download doesn’t start. Keep your link private.');
      card.after(panel);
      card.scrollIntoView({block:'center'});
      save.click();
      setTimeout(() => {
        button.disabled = true;
        save.replaceWith(button);
        show('Check again for a fresh download link.', true);
      }, data.expires_in * 1000);
      return;
    }
    show('Waiting for payment confirmation. Check again later. You don’t need to pay again.', true);
  } catch {
    show('We couldn’t retrieve your track. Try again or email handsoverfistmusic@gmail.com with your receipt.', true);
  }
}

retry.onclick = download;
if (credentials) download();
else if (returning) show('Open the private link from checkout or your delivery email.');
else checkout().catch(() => show('Checkout is temporarily unavailable.'));

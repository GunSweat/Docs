// Everything here is an extra: the pages are complete without it.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Narrow screens: bring the current project into view in the menu
const here = document.querySelector('.bar [aria-current]');
if (here) here.parentElement.scrollLeft = here.offsetLeft - 20;

// List of sections next to the text
const toc = document.querySelector('.toc');
if (toc) {
  const links = new Map();
  for (const h of document.querySelectorAll('main h2[id]')) {
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent;
    toc.append(a);
    links.set(h, a);
  }
  const mark = () => {
    let now = null;
    for (const h of links.keys()) if (h.getBoundingClientRect().top < 160) now = h;
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) now = [...links.keys()].pop();
    for (const [h, a] of links) a.classList.toggle('on', h === now);
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
}

// Conversations play message by message once they are on screen
if (!calm) for (const talk of document.querySelectorAll('.talk')) {
  const steps = [...talk.querySelectorAll('li')];
  const again = talk.querySelector('.again');
  let timers = [];
  const play = () => {
    timers.forEach(clearTimeout);
    steps.forEach(s => s.classList.remove('on'));
    timers = steps.map((s, i) => setTimeout(() => s.classList.add('on'), 250 + i * 650));
  };
  talk.classList.add('ready');
  again.hidden = false;
  again.addEventListener('click', play);
  new IntersectionObserver((seen, o) => {
    if (seen.some(e => e.isIntersecting)) { o.disconnect(); play(); }
  }, { threshold: 0.25 }).observe(talk);
}

// PMB: turn a control message into its bytes
const box = document.querySelector('.bytes');
if (box) {
  const input = box.querySelector('input');
  const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
  const show = () => {
    const text = new TextEncoder().encode(input.value);
    const length = new Uint8Array(4);
    new DataView(length.buffer).setUint32(0, text.length);
    box.querySelector('[data-length]').textContent = hex(length);
    box.querySelector('[data-text]').textContent = hex(text) || '(empty)';
  };
  input.addEventListener('input', show);
  show();
}

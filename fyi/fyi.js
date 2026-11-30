// Draws the game's pixel art into the FYI page and highlights the section you're reading in the contents.
import { scene, trailStrip, tombstone } from '../art.js';

const ART = {
  dome: () => scene('dome', 'The team walking toward the Great Dome'),
  strip: () => trailStrip(0.45),
  tomb: () => tombstone('a teammate'),
};
for (const el of document.querySelectorAll('[data-art]')) el.innerHTML = ART[el.dataset.art]?.() ?? '';

const links = new Map([...document.querySelectorAll('.toc a')].map((a) => [a.hash.slice(1), a]));
links.values().next().value?.classList.add('on'); // start on Summary
const seen = new Set();
const spy = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id);
  const current = [...links.keys()].find((id) => seen.has(id));
  if (!current) return;
  for (const [id, a] of links) a.classList.toggle('on', id === current);
}, { rootMargin: '-80px 0px -55% 0px' });
for (const id of links.keys()) {
  const section = document.getElementById(id);
  if (section) spy.observe(section);
}

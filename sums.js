/* global document */
// The two sliders: what someone would get back with their own numbers. The 3D shows the same week, see `week` in main.js.
const form = document.getElementById('sums');
const { now, goal } = form.elements;
const $ = (id) => document.getElementById(id);
const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;

/** Hours a day: now, and wanted. */
export const picked = { now: 5, goal: 3 };
let heard = () => {};
export const onPick = (tell) => (heard = tell);

function count(moved) {
  let [a, b] = [Number(now.value), Number(goal.value)];
  // The goal is always under what it is now; the slider that is not being moved gives way.
  if (b >= a) {
    if (moved === goal) now.value = a = b + 1;
    else goal.value = b = a - 1;
  }
  Object.assign(picked, { now: a, goal: b });
  for (const [input, n] of [
    [now, a],
    [goal, b],
  ]) {
    $(`${input.id}-is`).textContent = `${hours(n)} a day`;
    input.setAttribute('aria-valuetext', `${hours(n)} a day`);
    input.style.setProperty('--at', `${((n - input.min) / (input.max - input.min)) * 100}%`);
  }
  $('week').textContent = `${(a - b) * 7} hours a week`;
  $('year').textContent = `That is ${Math.round(((a - b) * 365) / 24)} full days a year.`;
  heard();
}
form.addEventListener('input', (e) => count(e.target));
form.addEventListener('submit', (e) => e.preventDefault());
count();

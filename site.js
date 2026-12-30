// Sample timetable on the visitor's own clock. Nothing is stored or sent.
const SUBJECTS = {
  algebra: 'Linear Algebra',
  programming: 'Programming',
  statistics: 'Statistics',
};
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
// [subject, start, end, room], times in minutes since midnight
const at = (h, m = 0) => h * 60 + m;
const WEEK = [
  [['algebra', at(9), at(10, 30), 'A4'], ['programming', at(11), at(13), 'Lab 2'], ['statistics', at(15), at(16, 30), 'C201']],
  [['statistics', at(10), at(11, 30), 'C201'], ['algebra', at(14), at(16), 'A4']],
  [['programming', at(9), at(10, 30), 'B12'], ['algebra', at(12), at(13, 30), 'A4'], ['statistics', at(15), at(17), 'C201']],
  [['programming', at(10), at(12), 'Lab 2'], ['algebra', at(13), at(14, 30), 'A4'], ['programming', at(16), at(17, 30), 'B12']],
  [['statistics', at(9), at(11), 'C201'], ['programming', at(12), at(14), 'Lab 2']],
  [],
  [],
];

const $ = (s) => document.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const clock = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
const span = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ');
const reading = () => {
  const d = new Date();
  return { today: (d.getDay() + 6) % 7, min: d.getHours() * 60 + d.getMinutes() };
};

let shown = reading().today;

function answer() {
  const { today, min } = reading();
  const list = WEEK[today];
  const current = list.find(([, s, e]) => min >= s && min < e);
  const next = list.find(([, s]) => s > min);
  let text;
  if (next) text = `${SUBJECTS[next[0]]} at ${clock(next[1])}, room ${next[3]}.`;
  else if (current) text = `Nothing after ${SUBJECTS[current[0]]}.`;
  else {
    let d = 1;
    while (!WEEK[(today + d) % 7].length) d++;
    const when = d === 1 ? 'tomorrow' : DAYS[(today + d) % 7];
    text = `Nothing until ${when} at ${clock(WEEK[(today + d) % 7][0][1])}.`;
  }
  if ($('.answer').textContent !== text) $('.answer').textContent = text;
}

function rail(animate, dir = 1) {
  const { today, min } = reading();
  const isToday = shown === today;
  const list = WEEK[shown];
  $('.day').textContent = DAYS[shown];
  const ul = $('.rail');
  ul.style.setProperty('--dir', dir);
  if (!list.length) {
    ul.innerHTML = `<li class="free"><b>${DAYS[shown]} is free</b><span>No classes on this day.</span></li>`;
  } else {
    ul.innerHTML = list.map(([key, start, end, room], i) => {
      const prev = list[i - 1];
      const now = isToday && min >= start && min < end;
      const past = isToday && end <= min;
      const inGap = prev && isToday && min >= prev[2] && min < start;
      const gap = prev
        ? `<li class="gap${inGap ? ' on' : ''}" style="--min:${start - prev[2]}"><span>${inGap ? `Now free until ${clock(start)}` : `Free for ${span(start - prev[2])}`}</span></li>`
        : '';
      return `${gap}<li class="slot${past ? ' past' : ''}" style="--i:${i}">
        <time>${clock(start)}<span>${clock(end)}</span></time>
        <div class="class" style="--c:var(--${key});--min:${end - start}">
          <span class="edge">${now ? `<i style="height:${((min - start) / (end - start)) * 100}%"></i>` : ''}</span>
          ${now ? '<span class="pill">Now</span>' : ''}<b>${SUBJECTS[key]}</b><p>${span(end - start)}, room ${room}</p>
        </div></li>`;
    }).join('');
  }
  if (!animate) ul.querySelectorAll('.slot,.free').forEach((el) => (el.style.animation = 'none'));
  document.querySelectorAll('.strip button').forEach((b, i) => {
    b.setAttribute('aria-pressed', i === shown);
    b.classList.toggle('today', i === today);
    b.setAttribute('aria-label', DAYS[i] + (i === today ? ', today' : ''));
  });
}

$('.strip').hidden = false;
document.querySelectorAll('.strip button').forEach((b, i) =>
  b.addEventListener('click', () => {
    if (i === shown) return;
    const dir = i > shown ? 1 : -1;
    shown = i;
    rail(true, dir);
  }),
);
answer();
rail(true);
$('.sample').textContent = 'A sample timetable, running on your clock.';
setInterval(() => { answer(); rail(false); }, 30000);

// Tasks
const boxes = [...document.querySelectorAll('.tasks input')];
const tally = () => {
  const open = boxes.filter((b) => !b.checked).length;
  $('.tally').textContent = open ? `${open} open in total` : 'Nothing open. Nice.';
};
boxes.forEach((b) => b.addEventListener('change', tally));
tally();

// Focus timer
const title = document.title;
const go = $('#go');
const spans = $('.spans');
let minutes = 25;
let endsAt = 0;
let ticking;
const draw = (left) => {
  $('.clock').textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
  const done = endsAt ? Math.floor((minutes * 60 - left) / 60) + 1 : 0;
  $('.ticks').innerHTML = Array.from({ length: minutes }, (_, i) => `<i${i < done ? ' class="done"' : ''}></i>`).join('');
};
const stop = (message) => {
  clearInterval(ticking);
  endsAt = 0;
  spans.disabled = false;
  document.title = title;
  go.textContent = `Start ${minutes} minutes`;
  $('.state').textContent = message;
  draw(minutes * 60);
};
const tick = () => {
  const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  if (!left) return stop('Session complete. Take a break.');
  draw(left);
  document.title = `${$('.clock').textContent} Focusing`;
};
spans.addEventListener('change', (e) => {
  minutes = Number(e.target.value);
  stop('Ready when you are');
});
go.addEventListener('click', () => {
  if (endsAt) return stop('Ready when you are');
  endsAt = Date.now() + minutes * 60000;
  spans.disabled = true;
  go.textContent = 'End session';
  $('.state').textContent = 'Focusing';
  tick();
  ticking = setInterval(tick, 500);
});
stop('Ready when you are');
$('.timer').hidden = false;

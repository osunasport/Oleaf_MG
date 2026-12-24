const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)');

/* 3D stage: loaded after the page is usable; the posters stay if anything is missing */
let stage = null;
async function loadStage() {
  const canvas = $('#stage');
  if (still.matches || navigator.connection?.saveData) return;
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    await document.fonts.load('500 40px "Archivo Variable"');
    document.documentElement.classList.add('gl-size');
    const { createStage } = await import(document.body.dataset.scene);
    stage = createStage(canvas);
    // the pinned sections grow when 3D is on: keep whatever the reader is looking at in place
    const anchor = [...document.querySelectorAll('main > section')].find((s) => s.getBoundingClientRect().bottom > 0);
    const before = anchor.getBoundingClientRect().top, y = scrollY;
    document.documentElement.classList.add('gl');
    const drift = anchor.getBoundingClientRect().top - before;
    if (y > 0 && Math.abs(drift) > 1) scrollBy({ top: drift, behavior: 'instant' });
    canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('gl', 'gl-size'));
  } catch (e) { document.documentElement.classList.remove('gl-size'); console.warn('3D stage unavailable', e); }
}
// The still image already shows the same bottle, so the 3D engine waits for the first sign of interest.
const cues = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown'];
const begin = () => { cues.forEach((c) => removeEventListener(c, begin)); loadStage(); };
cues.forEach((c) => addEventListener(c, begin, { passive: true }));

/* opening sequence copy */
const inside = $('.inside'), stepA = $('.step-a'), stepB = $('.step-b');
function steps() {
  if (!document.documentElement.classList.contains('gl')) { for (const s of [stepA, stepB]) s.removeAttribute('style'); return; }
  const r = inside.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  const p = -r.top / (r.height - innerHeight);
  const fade = (a, b, c, d) => Math.max(0, Math.min(1, (p - a) / (b - a), (d - p) / (d - c)));
  const set = (el, o, y) => { el.style.opacity = o; el.style.transform = `translateY(${y}px)`; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; };
  const a = fade(-0.12, 0.02, 0.24, 0.33), b = fade(0.36, 0.46, 1.4, 1.5);
  set(stepA, a, (1 - a) * (p < 0.15 ? 32 : -32)); set(stepB, b, (1 - b) * 32);
}
addEventListener('scroll', steps, { passive: true }); addEventListener('resize', steps);
new MutationObserver(steps).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

/* ripeness */
const ripe = $('#ripe'), ripeBox = $('.ripe'), ripeText = $('#ripe-text');
const stages = JSON.parse(ripeBox.dataset.stages); let shown = 0;
const onRipe = () => {
  const v = ripe.value / 100, i = v < 0.34 ? 0 : v < 0.72 ? 1 : 2;
  stage?.setRipeness(v); ripeBox.dataset.at = i;
  if (i !== shown) { shown = i; ripeText.textContent = stages[i][1]; ripe.setAttribute('aria-valuetext', stages[i][0]); }
};
ripeBox.dataset.at = 0; ripe.addEventListener('input', onRipe);

/* mill footage: plays only while on screen, with one visible pause control */
const mill = $('.mill'), clips = [...mill.querySelectorAll('video')], millBtn = $('button', mill);
let wanted = !still.matches && !navigator.connection?.saveData, seen = false;
clips.forEach((v) => { v.controls = false; });
const roll = () => { millBtn.textContent = wanted ? mill.dataset.pause : mill.dataset.play; clips.forEach((v) => (wanted && seen ? v.play().catch(() => {}) : v.pause())); };
millBtn.hidden = false; millBtn.addEventListener('click', () => { wanted = !wanted; roll(); });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; roll(); }, { threshold: 0.05 }).observe(mill); roll();

/* waiting list */
const form = $('#wait'), status = $('.status', form), btn = $('button', form), done = $('#done');
form.noValidate = true;
const fail = (msg, field) => { status.textContent = msg; if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); } };
form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
form.addEventListener('submit', async (e) => {
  e.preventDefault(); if (btn.disabled) return;
  const mail = form.elements.correo, ok = form.elements.consentimiento;
  if (!mail.value.trim() || !mail.checkValidity()) return fail(form.dataset.email, mail);
  if (!ok.checked) return fail(form.dataset.consent, ok);
  btn.disabled = true; status.textContent = form.dataset.sending;
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    if (res.ok) { form.hidden = true; done.classList.add('is-on'); done.focus(); return; }
    fail(res.status === 429 ? form.dataset.wait : res.status === 400 ? form.dataset.email : form.dataset.err);
  } catch { fail(form.dataset.err); }
  btn.disabled = false;
});

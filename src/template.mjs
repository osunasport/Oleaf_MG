import { plates } from './plates.mjs';
import { content } from './content.mjs';
import { readFileSync } from 'node:fs';

const logo = JSON.parse(readFileSync(new URL('./assets/logo.json', import.meta.url)));
const mark = (cls, label) => `<svg class="${cls}" viewBox="0 0 ${logo.w} ${logo.h}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true" focusable="false"'}>${logo.paths.map((p) => `<path class="${p.gold ? 'm-gold' : 'm-ink'}" fill-rule="evenodd" d="${p.d}"/>`).join('')}</svg>`;

const langs = Object.values(content); const tag = (l) => l.html ?? l.lang;
// Fonts for the first paint of each script
const faces = { ar: '/fonts/readex-ar.woff2', zh: '/fonts/noto-zh.woff2' };

// Structured data. No Product entry: there is nothing on sale, so there is no honest price or stock to declare.
function graph(c, a) {
  const url = (p) => (a.preview ? undefined : a.site + p); const id = (x) => `${a.site}/#${x}`; const lang = tag(c);
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': id('org'), name: 'Oleaf', legalName: 'TERRA OIL S.L.', description: c.description, url: url('/'), logo: url('/img/og.png'), knowsAbout: ['Extra virgin olive oil', 'Picual olive variety', 'Early-harvest olive oil'] },
    { '@type': 'WebSite', '@id': id('site'), name: 'Oleaf', url: url('/'), publisher: { '@id': id('org') }, inLanguage: langs.map(tag) },
    { '@type': ['WebPage', 'FAQPage'], '@id': `${a.site}${c.path}#page`, name: c.title, description: c.description, url: url(c.path), inLanguage: lang, isPartOf: { '@id': id('site') }, about: { '@id': id('org') }, primaryImageOfPage: url('/img/og.png'),
      mainEntity: c.faq.items.map(([q, t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })) },
  ] };
}

function head(c, a, { title, description, path, legal }) {
  const abs = (p) => a.site + p;
  const alt = (l) => abs(legal ? l.legal.path : l.path);
  return `<!doctype html>
<html lang="${tag(c)}" dir="${c.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="#e6e7e1">
${a.preview ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${abs(path)}">
${langs.map((l) => `<link rel="alternate" hreflang="${tag(l)}" href="${alt(l)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${alt(content.en)}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Oleaf">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${c.locale}">
<meta property="og:image" content="${abs('/img/og.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="preload" href="${faces[c.lang] ?? a.font}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a.css}">
${legal ? '' : `<script type="application/ld+json">${JSON.stringify(graph(c, a)).replace(/</g, '\\u003c')}</script>
<script type="module" src="${a.js}"></script>`}
</head>`;
}

const langLinks = (c, legal) => langs.map((l) => `<a class="link" href="${legal ? l.legal.path : l.path}" hreflang="${tag(l)}" lang="${tag(l)}" dir="${l.dir}"${l === c ? ' aria-current="true"' : ''}>${l.name}</a>`).join('');
const header = (c, legal) => `<header class="nav"><a class="nav-brand" href="${c.path}">${mark('mark', 'Oleaf')}</a><nav aria-label="${c.main}"><details class="langs"><summary><span class="vh">${c.languages}: </span>${[c, ...langs.filter((l) => l !== c && !(c.lang === 'us' ? ['es', 'en'] : ['es', 'us']).includes(l.lang))].slice(0, 3).map((l) => `<span lang="${tag(l)}">${l.short}</span>`).join(' ')}</summary><div class="langs-list">${langLinks(c, legal)}</div></details><a class="link nav-cta" href="${c.path}#list">${c.nav}</a></nav></header>`;
const footer = (c, legal) => `<footer class="foot"><p>${c.foot.line}</p><nav aria-label="${c.languages}">${langLinks(c, legal)}</nav><nav aria-label="${c.foot.privacy}"><a class="link" href="${c.legal.path}">${c.foot.privacy}</a><a class="link" href="${c.legal.path}#cookies">${c.foot.cookies}</a></nav></footer>`;
const poster = (name, w, h, cls, eager, alt = '') => `<img class="poster ${cls}" src="/img/${name}.webp" width="${w}" height="${h}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

export function page(c, a) {
  const f = c.form;
  return `${head(c, a, { title: c.title, description: c.description, path: c.path })}
<body data-scene="${a.scene}">
<a class="skip" href="#main">${c.skip}</a>
<canvas id="stage" aria-hidden="true"></canvas>
${header(c)}
<main id="main">

<section class="hero" data-stage="hero">
  ${mark('giant')}
  ${poster('bottle', 616, 919, 'poster-hero', true, c.alt)}
  <div class="hero-copy">
    <h1 class="hero-head"><span class="label">${c.hero.label}</span> <span class="hero-h">${c.hero.h}</span></h1>
    <div class="hero-act"><p class="lede">${c.hero.p}</p><a class="btn" href="#list">${c.hero.cta}</a><p class="note">${c.hero.note}</p></div>
  </div>
</section>

<section class="inside" data-stage="inside">
  <div class="inside-pin">
    <div class="step step-a"><h2>${c.inside.a.h}</h2><p>${c.inside.a.p}</p></div>
    <div class="step step-b"><h2>${c.inside.b.h}</h2><p>${c.inside.b.p}</p></div>
  </div>
</section>

<section class="early" data-stage="early">
  <div class="early-pin">
    ${poster('olive', 357, 823, 'poster-olive')}
    <div class="early-copy">
      <p class="label">${c.early.label}</p><h2>${c.early.h}</h2><p class="lede">${c.early.p}</p>
      <div class="ripe" data-stages='${JSON.stringify(c.early.stages).replace(/'/g, '&#39;')}'>
        <label class="vh" for="ripe">${c.early.range}</label>
        <input id="ripe" type="range" min="0" max="100" value="0" step="1" aria-valuetext="${c.early.stages[0][0]}" aria-describedby="ripe-text">
        <div class="ripe-ticks" aria-hidden="true">${c.early.stages.map((s) => `<span>${s[0]}</span>`).join('')}</div>
        <p id="ripe-text" class="ripe-text">${c.early.stages[0][1]}</p>
      </div>
    </div>
  </div>
</section>

<section class="mill" data-pause="${c.mill.pause}" data-play="${c.mill.play}">
  <div class="wrap mill-grid">
    <figure class="clip clip-oil"><video src="/video/oil.mp4" poster="/img/oil.webp" width="478" height="850" muted loop playsinline preload="none" controls aria-label="${c.mill.oil}"></video><figcaption>${c.mill.oil}</figcaption></figure>
    <div class="mill-copy"><h2>${c.mill.h}</h2><p class="lede">${c.mill.p}</p><button class="btn btn-line" type="button" hidden>${c.mill.pause}</button></div>
    <figure class="clip clip-olives"><video src="/video/olives.mp4" poster="/img/olives.webp" width="478" height="850" muted loop playsinline preload="none" controls aria-label="${c.mill.olives}"></video><figcaption>${c.mill.olives}</figcaption></figure>
  </div>
</section>

<section class="taste">
  <div class="wrap">
    <div class="taste-head"><p class="label">${c.taste.label}</p><h2>${c.taste.h}</h2><p class="lede">${c.taste.p}</p></div>
    <dl class="notes">${c.taste.items.map(([t, d]) => `<div class="note-row"><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl>
  </div>
</section>

<section class="table">
  <form class="wrap table-grid" autocomplete="off">
    <div class="table-copy"><p class="label">${c.table.label}</p><h2>${c.table.h}</h2>
      <fieldset class="dishes"><legend class="vh">${c.table.legend}</legend>
        ${c.table.dishes.map(([id, n, d], i) => `<label class="dish"><input type="radio" name="dish" value="${id}"${i ? '' : ' checked'}><span class="dish-name">${n}</span><span class="dish-text">${d}</span></label>`).join('')}
      </fieldset>
    </div>
    <div class="plates">${c.table.dishes.map(([id]) => `<div class="plate plate-${id}">${plates[id]}</div>`).join('')}</div>
  </form>
</section>

<section class="journey" data-stage="journey">
  <div class="journey-pin">
    ${c.journey.map(([h, p]) => `<div class="leg"><h2>${h}</h2><p class="lede">${p}</p></div>`).join('')}
    ${poster('groves', 1600, 1000, 'poster-groves')}
  </div>
</section>

<section class="runs">
  <div class="wrap runs-grid">
    <div class="runs-copy"><p class="label">${c.runs.label}</p><h2>${c.runs.h}</h2><p class="prose">${c.runs.p}</p></div>
    <div class="habits"><p class="label">${c.home.label}</p><h3>${c.home.h}</h3><ol>${c.home.items.map((t) => `<li>${t}</li>`).join('')}</ol></div>
  </div>
</section>

<section class="faq" id="faq">
  <div class="wrap faq-grid"><h2>${c.faq.h}</h2>
    <div class="faq-list">${c.faq.items.map(([q, t], i) => `<details${i ? '' : ' open'}><summary><h3>${q}</h3></summary><p>${t}</p></details>`).join('')}</div>
  </div>
</section>

<section class="closing" id="list" data-stage="closing">
  <div class="wrap closing-grid">
    <div class="closing-form">
      <p class="label">${f.label}</p><h2>${f.h}</h2>
      <p class="lede only-home">${f.p}</p><p class="lede only-trade">${f.tradeP}</p>
      <p class="done" id="done" tabindex="-1">${f.ok}</p>
      <form id="wait" action="/api/espera" method="post" data-err="${f.err}" data-email="${f.badEmail}" data-consent="${f.needConsent}" data-wait="${f.wait}" data-sending="${f.sending}">
        <input type="hidden" name="idioma" value="${c.lang}"><input type="hidden" name="campana">
        <fieldset class="who"><legend>${f.who}</legend>
          ${(f.tradeFirst ? [['negocio', f.trade], ['casa', f.home]] : [['casa', f.home], ['negocio', f.trade]]).map(([v, t], i) => `<label><input type="radio" name="tipo" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}
        </fieldset>
        <div class="field"><label for="correo">${f.email}</label><input id="correo" name="correo" type="email" dir="ltr" autocomplete="email" inputmode="email" maxlength="254" required></div>
        <div class="trade only-trade">
          <div class="field"><label for="empresa">${f.company}</label><input id="empresa" name="empresa" autocomplete="organization" maxlength="120"></div>
          <div class="field"><label for="pais">${f.country}</label><input id="pais" name="pais" autocomplete="country-name" maxlength="80"></div>
          <div class="field field-wide"><label for="contacto">${f.chat}</label><input id="contacto" name="contacto" autocomplete="off" maxlength="60" dir="ltr"></div>
          <div class="field field-wide"><label for="mensaje">${f.message}</label><textarea id="mensaje" name="mensaje" rows="3" maxlength="1000"></textarea></div>
        </div>
        <div class="trap" aria-hidden="true"><label for="web">${f.trap}</label><input id="web" name="web" tabindex="-1" autocomplete="off"></div>
        <label class="check"><input type="checkbox" name="consentimiento" value="si" required><span><span class="only-home">${f.consentHome}</span><span class="only-trade">${f.consentTrade}</span></span></label>
        <button class="btn btn-gold" type="submit"><span class="only-home">${f.submit}</span><span class="only-trade">${f.submitTrade}</span></button>
        <p class="status" role="status" aria-live="polite"></p>
      </form>
    </div>
    ${poster('bottle-dark', 337, 962, 'poster-close')}
  </div>
</section>
</main>
${footer(c)}
</body>
</html>`;
}

export function legalPage(c, a) {
  return `${head(c, a, { title: `${c.legal.title} | Oleaf`, description: c.legal.title, path: c.legal.path, legal: true })}
<body class="plain">
${header(c, true)}
<main id="main" class="wrap legal"><h1>${c.legal.title}</h1>
<h2 id="privacy">${c.foot.privacy}</h2>${c.legal.privacy.map((p) => `<p>${p}</p>`).join('')}
<h2 id="cookies">${c.foot.cookies}</h2><p>${c.legal.cookies}</p>
<p><a class="link" href="${c.path}">${c.legal.back}</a></p></main>
${footer(c, true)}
</body></html>`;
}

export function notFound(c, a) {
  return `${head(c, { ...a, preview: true }, { title: `${c.notFound.h} | Oleaf`, description: c.notFound.p, path: '/404', legal: true })}
<body class="plain">${header(c)}<main id="main" class="wrap legal"><h1>${c.notFound.h}</h1><p>${c.notFound.p}</p><p><a class="link" href="${c.path}">${c.legal.back}</a></p></main>${footer(c)}</body></html>`;
}

export const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -8 256 274"><rect x="-28" y="-8" width="256" height="274" rx="44" fill="#16170f"/>${logo.paths.filter((p, i) => p.gold).map((p) => p.d).filter((d) => { const n = d.match(/-?[\d.]+/g).map(Number).filter((_, i) => i % 2 === 0); return Math.max(...n) < 210; }).map((d) => `<path fill="#d29a35" fill-rule="evenodd" d="${d}"/>`).join('')}</svg>`;
export { mark };

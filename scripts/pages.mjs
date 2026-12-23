import { readFileSync, readdirSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const origin = 'https://zachwright.xyz';
const common = `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#06090f">
<meta property="og:image" content="https://zachwright.xyz/media/orbit.jpg">
<link rel="icon" href="/zw.svg">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
<script type="module" src="/site.js"></script>`;
const navigation = `
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
  <div class="mast-inner">
    <a href="/" class="monogram" aria-label="Zach Wright home"></a>
    <button id="toggle" aria-expanded="false" aria-label="Open menu" aria-controls="menu"></button>
    <nav id="menu" aria-label="Main">
      <a href="/#projects">Projects</a>
      <a href="/referee">Eryn Referee</a>
      <a href="/work">Live work</a>
      <a href="/check">Repository check</a>
      <a class="external mobile-only" href="https://github.com/zwright8">GitHub</a>
    </nav>
    <a class="contact external" href="mailto:zach@zachwright.xyz">Get in touch</a>
  </div>
</header>`;
const footer = `
<footer class="site-foot">
  <div class="page">
    <div class="foot-top">
      <div>
        <p class="eyebrow">Get in touch</p>
        <a class="address external" href="mailto:zach@zachwright.xyz">zach@zachwright.xyz</a>
        <button class="copy-email" hidden>Copy email</button>
        <span role="status" class="copy-status"></span>
      </div>
      <a class="back-top" href="#" aria-label="Back to top"></a>
    </div>
    <div class="foot-links">
      <a class="brand" href="/">Zach Wright</a>
      <a href="/#projects">Projects</a><a href="/referee">Eryn Referee</a><a href="/work">Live work</a><a href="/check">Repository check</a>
      <a class="external" href="https://github.com/zwright8">GitHub</a>
    </div>
    <small>Orbital footage courtesy of the <a href="https://eol.jsc.nasa.gov/BeyondThePhotography/CrewEarthObservationsVideos/#eunitedstates_iss_20120129">ISS Crew Earth Observations Facility and NASA Johnson Space Center</a>.</small>
  </div>
</footer>`;

function sourceLink(_match, href) {
  const {hostname, pathname} = new URL(href);
  const repo = hostname === 'github.com' && pathname.match(/^\/[\w.-]+\/[\w.-]+/);
  const label = repo ? repo[0].slice(1) : hostname.replace(/^www\./, '');
  return `<a class="source" href="${href}" title="${href}">${label}</a>`;
}

const posts = readdirSync('updates').filter(file => /^\d{4}-\d{2}-\d{2}\.html$/.test(file)).sort().reverse().map(file => {
  const source = read('updates/'+file);
  let article = source.match(/<article[^>]*>([\s\S]+?)<\/article>/i)[1]
    .replace(/<a [^>]*class="back-link"[^>]*>.*?<\/a>/gi,'')
    .replace(/<a href="(https?:\/\/[^"]+)">\1<\/a>/gi, sourceLink)
    .replace(/ style="[^"]*"/g, '')
    .replace(/src="(?:\/updates\/)?img\//g,'src="/updates/img/');
  article = article.replace(/<p>Here is what you missed while you were shipping\.<\/p>/i,'');
  if (!article.includes('<h1')) {
    const heading = source.match(/<title>(.*?)<\/title>/i)[1].split(' | ')[0];
    article = '<h1>'+heading+'</h1>'+article;
  }
  const title = article.match(/<h1[^>]*>([\s\S]+?)<\/h1>/i)?.[1].replace(/<[^>]+>/g,'').trim();
  if (!title || /<(script|iframe|form)\b/i.test(article)) throw Error('Check archive source '+file);
  return {date:file.slice(0,10),path:'updates/'+file,article,title};
});
const dateLabel = date => new Date(date).toLocaleDateString('en-US', {
  month:'short', day:'numeric', year:'numeric', timeZone:'UTC'
});
const dateTag = date => `<time datetime="${date}">${dateLabel(date)}</time>`;
export function layout(html) {
  return html.replace('<!-- common -->',common).replace('<!-- navigation -->',navigation)
    .replace('<!-- footer -->',footer);
}

function page(path,title,body) {
  return layout(`<!doctype html><html lang="en"><head><!-- common -->
  <meta name="robots" content="noindex">
  <title>${title} — Zach Wright</title><link rel="canonical" href="${origin}/${path}">
  </head><body><!-- navigation --><main id="main" class="page interior">${body}</main><!-- footer --></body></html>`);
}
export const pages = new Map();
for (const post of posts) {
  const series = /^Swarm Daily:/i.test(post.title) ? 'Swarm Daily · ' : '';
  pages.set(post.path, page(post.path, post.title, `
    <article>
      <div class="byline"><a class="back" href="/">Home</a><span>${series}${dateTag(post.date)}</span></div>
      ${post.article.replace(/<h1>Swarm Daily:\s*/i, '<h1>')}
    </article>`));
}
pages.set('referee/index.html',layout(read('src/templates/referee.html')));
pages.set('work/index.html',layout(read('src/templates/work.html')));
pages.set('404.html',page('404','Page unavailable','<h1>Page unavailable</h1><a class="outline" href="/">Back to the homepage</a>'));
pages.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['','work','check','referee'].map(path=>'<url><loc>'+origin+'/'+path+'</loc></url>').join('\n')}
</urlset>`);

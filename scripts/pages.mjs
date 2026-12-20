import { readFileSync, readdirSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const origin = 'https://zachwright.xyz';
const common = `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1c1e22">
<meta property="og:image" content="https://zachwright.xyz/media/orbit.jpg">
<link rel="icon" href="/zw.svg">
<link rel="stylesheet" href="/site.css">
<script type="module" src="/site.js"></script>`;
const navigation = `
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
  <a href="/" class="brand" aria-label="Zach Wright home"><img src="/zw.svg" width="28" height="28" alt="">Zach Wright</a>
  <div class="actions">
    <a class="contact" href="mailto:zach@zachwright.xyz">Get in touch ↗</a>
    <button id="toggle" aria-expanded="false" aria-label="Open menu" aria-controls="menu"><span></span></button>
  </div>
  <nav id="menu" hidden>
    <a href="/#projects">Selected projects <span>↘</span></a>
    <a href="/work">Live work <span>→</span></a>
    <a href="/check">Repository check <span>→</span></a>
    <a href="/updates/">Archive <span>→</span></a>
    <a href="https://github.com/zwright8">GitHub <span>↗</span></a>
    <a href="mailto:zach@zachwright.xyz">zach@zachwright.xyz <span>↗</span></a>
  </nav>
</header>`;
const footer = `
<footer class="site-foot">
  <a class="address" href="mailto:zach@zachwright.xyz">zach@zachwright.xyz ↗</a>
  <div><a href="/">Zach Wright</a><a href="/#projects">Projects</a><a href="/work">Live work</a><a href="/updates/">Archive</a><a href="https://github.com/zwright8">GitHub ↗</a></div>
  <small>Orbital footage courtesy of the <a href="https://eol.jsc.nasa.gov/BeyondThePhotography/CrewEarthObservationsVideos/#eunitedstates_iss_20120129">ISS Crew Earth Observations Facility and NASA Johnson Space Center</a>.</small>
</footer>`;

const posts = readdirSync('updates').filter(file => /^\d{4}-\d{2}-\d{2}\.html$/.test(file)).sort().reverse().map(file => {
  const source = read('updates/'+file);
  let article = source.match(/<article[^>]*>([\s\S]+?)<\/article>/i)[1]
    .replace(/<a [^>]*class="back-link"[^>]*>.*?<\/a>/gi,'')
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
const rows = list => list.map(({date,title,path}) =>
  `<a class="entry" href="/${path}"><time>${date}</time><span>${title.replace(/^Swarm Daily:\s*/i,'')}</span><span>→</span></a>`
).join('\n');

export function layout(html) {
  return html.replace('<!-- common -->',common).replace('<!-- navigation -->',navigation)
    .replace('<!-- footer -->',footer).replace('<!-- recent -->',rows(posts.slice(0,3)));
}

function page(path,title,body) {
  return layout(`<!doctype html><html lang="en"><head><!-- common -->
  <title>${title} — Zach Wright</title><link rel="canonical" href="${origin}/${path}">
  </head><body><!-- navigation --><main id="main" class="page interior">${body}</main><!-- footer --></body></html>`);
}
export const pages = new Map();
for (const post of posts) {
  pages.set(post.path, page(post.path,post.title,`<article><div class="byline"><a href="/updates/">← Archive</a><time>${post.date}</time></div>${post.article}</article>`));
}
pages.set('updates/index.html',page('updates/','Archive',`
  <h1>Archive</h1><div class="archive-tools"><p>AI briefings and notes from past projects.</p>
  <input type="search" id="filter" aria-label="Search the archive" placeholder="Search titles or dates"></div>
  <p id="none" hidden>No matching posts.</p>${rows(posts)}`));
pages.set('work/index.html',layout(read('src/templates/work.html')));
pages.set('404.html',page('404','Page unavailable','<h1>Page unavailable</h1><a class="outline" href="/">Back to the homepage →</a>'));
pages.set('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['','work','check','updates/',...posts.map(p=>p.path)].map(path=>'<url><loc>'+origin+'/'+path+'</loc></url>').join('\n')}
</urlset>`);

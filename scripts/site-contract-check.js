const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../dist");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const routes = ["index.html", "work/index.html", "check/index.html"];
const posts = fs.readdirSync("updates").filter(name => /^\d{4}-\d{2}-\d{2}\.html$/.test(name));
assert.ok(posts.length >= 150);
const sitemap = read("sitemap.xml");
assert.ok(!fs.existsSync(path.join(root,"updates/index.html")));
assert.doesNotMatch(sitemap, /\/updates\//);
assert.ok(!fs.existsSync(path.join(root, "referee")));
for (const file of ["sitemap.xml", "llms.txt", "index.html", "work/index.html", "check/index.html"]) {
  assert.doesNotMatch(read(file), /Eryn Referee|\/referee\b/i, file);
}
assert.doesNotMatch(read("llms.txt"), /\/updates\//);
for (const post of posts) {
  assert.match(read("updates/" + post), /<meta name="robots" content="noindex">/, post);
  routes.push("updates/" + post);
}
for (const file of [...routes, "404.html"]) {
  const html = read(file);
  assert.equal(html.match(/<h1\b/g)?.length, 1, file);
  assert.match(html, /mailto:zach@zachwright\.xyz/);
  assert.match(html, /aria-controls="menu"/);
  assert.match(html, /href="\/site.css"/);
  assert.match(html, /href="\/work"/);
  assert.doesNotMatch(html, /href="\/updates\/(?:index\.html)?"|From the archive|Browse the archive/i, file);
  if (file !== "404.html" && !file.startsWith("updates/")) {
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    assert.ok(sitemap.includes("<loc>" + canonical + "</loc>"), file);
  }
  for (const [,url] of html.matchAll(/(?:src|href|poster)="(\/[^"]*)"/g)) {
    const local = path.join(root, url.split(/[?#]/)[0]);
    assert.ok(fs.existsSync(local), file + " missing " + url);
    if (fs.statSync(local).isDirectory()) assert.ok(fs.existsSync(path.join(local, "index.html")));
  }
}
for (const file of fs.readdirSync(root, {recursive:true})) {
  if (/\.(js|html|css|txt|xml)$/.test(file)) {
    assert.doesNotMatch(read(file), /WrightOps|buy\.stripe\.com|paypal\.me|audit-request\.yml/i,file);
  }
}
// Fonts, the site mark and controls are referenced by CSS rather than HTML.
for (const file of ["site.css", "work/dashboard.css"]) {
  for (const [, url] of read(file).matchAll(/url\(["']?(\/[^"')]+)["']?\)/g)) {
    assert.ok(fs.existsSync(path.join(root, url)), file + " missing " + url);
  }
}
const home = read("index.html");
assert.match(home, /"@type":"Person"/);
assert.match(home, /https:\/\/github.com\/zwright8\/flight-recorder/);
assert.match(home, /https:\/\/pickyour.ai/);
assert.match(home, /aria-label="Play background video"/);
assert.match(read("home.js"), /prefers-reduced-motion/);
assert.match(read("site.css"), /:focus-visible/);
assert.match(read("work/index.html"), /Eryn Lasgalen’s fleet/);
for (const id of ["recent-title", "recent-window", "recent-list", "recent-empty"]) {
  assert.ok(read("work/index.html").includes('id="' + id + '"'), "Missing recent starts element " + id);
}
assert.match(read("work/feed.js"), /https:\/\/erynlasgalen.com\/api\/activity/);
assert.match(read("work/activity.js"), /Feed unavailable/);
assert.ok(!fs.existsSync(path.join(root,"dashboard-data.json")));
const config = require("../vercel.json");
for (const source of ["/updates", "/updates/", "/updates/index.html"]) {
  assert.equal(config.redirects.find(rule => rule.source === source)?.destination, "/", source);
}
for (const rule of config.redirects) assert.ok(fs.existsSync(path.join(root,rule.destination,"index.html")));
console.log("Personal site contract passed for", routes.length, "pages and the 404 page.");

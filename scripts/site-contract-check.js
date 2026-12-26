const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../dist");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const dashboard = "https://erynlasgalen.com/work";
const routes = ["index.html", "check/index.html"];
const posts = fs.readdirSync("updates").filter(name => /^\d{4}-\d{2}-\d{2}\.html$/.test(name));
assert.ok(posts.length >= 150);
const sitemap = read("sitemap.xml");
assert.ok(!fs.existsSync(path.join(root,"updates/index.html")));
assert.doesNotMatch(sitemap, /\/updates\//);
assert.ok(!fs.existsSync(path.join(root, "referee")));
for (const file of ["sitemap.xml", "llms.txt", "index.html", "check/index.html"]) {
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
  assert.ok(html.includes('href="' + dashboard + '"'), file);
  assert.doesNotMatch(html, /href="(?:https:\/\/zachwright\.xyz)?\/work(?:[/?#"])/, file);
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
for (const [, url] of read("site.css").matchAll(/url\(["']?(\/[^"')]+)["']?\)/g)) {
  assert.ok(fs.existsSync(path.join(root, url)), "site.css missing " + url);
}
const home = read("index.html");
assert.match(home, /"@type":"Person"/);
assert.match(home, /https:\/\/github.com\/zwright8\/flight-recorder/);
assert.match(home, /https:\/\/pickyour.ai/);
assert.match(home, /aria-label="Play background video"/);
assert.match(read("home.js"), /prefers-reduced-motion/);
assert.match(read("site.css"), /:focus-visible/);
assert.ok(!fs.existsSync(path.join(root, "work")));
assert.doesNotMatch(sitemap, /\/work[<\/]/);
assert.ok(read("llms.txt").includes(dashboard));
assert.ok(home.includes('class="feature" href="' + dashboard + '"'));
assert.ok(read("home.js").includes("location.replace('" + dashboard + "')"));
assert.match(read("home.js"), /from '\.\/fleet-feed\.js'/);
assert.match(read("fleet-feed.js"), /https:\/\/erynlasgalen\.com\/api\/activity/);
assert.ok(!fs.existsSync(path.join(root,"dashboard-data.json")));
const config = require("../vercel.json");
for (const source of ["/updates", "/updates/", "/updates/index.html"]) {
  assert.equal(config.redirects.find(rule => rule.source === source)?.destination, "/", source);
}
const moved = ["/work", "/work/", "/work/index.html"];
const snapshot = "/ai-agent-cost-reliability-snapshot/:rest*";
for (const source of [...moved, "/dashboard.html", snapshot, snapshot + "/"]) {
  const rule = config.redirects.find(rule => rule.source === source);
  assert.equal(rule?.destination, dashboard, source);
  assert.equal(rule.permanent, moved.includes(source), source);
}
assert.ok(!config.rewrites.some(rule => moved.includes(rule.source)));
for (const rule of config.redirects) {
  if (rule.destination !== dashboard) assert.ok(fs.existsSync(path.join(root,rule.destination,"index.html")));
}
console.log("Personal site contract passed for", routes.length, "pages and the 404 page.");

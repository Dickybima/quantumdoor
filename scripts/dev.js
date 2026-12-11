// Local dev server: serves the static pages plus /api/mcp and /api/token, like Vercel does.
// Usage: node scripts/dev.js [port]   (default 3000)
const http = require("http"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), port = Number(process.argv[2] || 3000);
const handler = require(path.join(root, "api/mcp.js"));
const tokenHandler = require(path.join(root, "api/token.js"));
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json" };
http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/api/mcp") return handler(req, res);
  if (u.pathname === "/api/token") return tokenHandler(req, res);
  let p = path.join(root, decodeURIComponent(u.pathname));
  if (u.pathname === "/") p = path.join(root, "index.html");
  else if (!path.extname(p)) p += ".html";
  fs.readFile(p, (err, data) => {
    if (err) { res.statusCode = 404; return res.end("not found"); }
    res.setHeader("Content-Type", types[path.extname(p)] || "application/octet-stream");
    res.end(data);
  });
}).listen(port, () => console.log(`Qeyhole running at http://localhost:${port}`));

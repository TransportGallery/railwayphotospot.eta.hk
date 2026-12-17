const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const API_BASE = "https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml"
};

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  response.end(JSON.stringify(value));
}

async function proxySchedule(request, response) {
  const url = new URL(request.url, "http://localhost");
  const line = url.searchParams.get("line");
  const station = url.searchParams.get("sta");

  if (!line || !station) {
    sendJson(response, 400, { error: "Both line and sta parameters are required." });
    return;
  }

  const upstream = new URL(API_BASE);
  upstream.searchParams.set("line", line.toUpperCase());
  upstream.searchParams.set("sta", station.toUpperCase());

  try {
    const result = await fetch(upstream, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    const text = await result.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch {
      sendJson(response, 502, { error: "The government API returned invalid JSON." });
      return;
    }

    if (!result.ok) {
      sendJson(response, 502, { error: "The government API returned an error.", upstream: data });
      return;
    }

    sendJson(response, 200, data);
  } catch (error) {
    sendJson(response, 502, {
      error: "Unable to reach the government API.",
      detail: error.message
    });
  }
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");

  if (url.pathname === "/api/schedule") {
    proxySchedule(request, response);
    return;
  }

  const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, requestedPath));

  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500);
      response.end(error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }

    response.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    response.end(content);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`MTR dashboard running at http://localhost:${PORT}`);
});

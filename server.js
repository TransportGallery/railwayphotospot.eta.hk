const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const API_BASE = "https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php";
const DATA_FILE = path.join(__dirname, "data", "photo-spots.json");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const SESSION_SECRET = crypto.randomBytes(32).toString("hex");
const sessions = new Map();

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

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request body too large"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    request.on("error", reject);
  });
}

function getCookie(request, name) {
  const cookie = (request.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
}

function isAdmin(request) {
  const token = getCookie(request, "mtr_admin");
  return Boolean(token && sessions.has(token));
}

function readSpots() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeSpots(spots) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, `${JSON.stringify(spots, null, 2)}\n`, "utf8");
}

function passwordsMatch(value) {
  if (!ADMIN_PASSWORD || typeof value !== "string") return false;
  const supplied = Buffer.from(value);
  const expected = Buffer.from(ADMIN_PASSWORD);
  return supplied.length === expected.length &&
    crypto.timingSafeEqual(supplied, expected);
}

async function handleAdminApi(request, response, url) {
  if (url.pathname === "/api/admin/status") {
    sendJson(response, 200, { authenticated: isAdmin(request), configured: Boolean(ADMIN_PASSWORD) });
    return true;
  }

  if (url.pathname === "/api/admin/login" && request.method === "POST") {
    try {
      const body = await readBody(request);
      if (!passwordsMatch(body.password)) {
        sendJson(response, 401, { error: "Incorrect password." });
        return true;
      }
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, Date.now());
      response.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": `mtr_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
        "Cache-Control": "no-store"
      });
      response.end(JSON.stringify({ authenticated: true }));
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return true;
  }

  if (url.pathname === "/api/admin/logout" && request.method === "POST") {
    const token = getCookie(request, "mtr_admin");
    if (token) sessions.delete(token);
    response.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Set-Cookie": "mtr_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
      "Cache-Control": "no-store"
    });
    response.end(JSON.stringify({ authenticated: false }));
    return true;
  }
  return false;
}

async function handleSpotApi(request, response, url) {
  if (url.pathname === "/api/spots" && request.method === "GET") {
    sendJson(response, 200, readSpots());
    return true;
  }

  if (url.pathname.startsWith("/api/spots/") && request.method === "DELETE") {
    if (!isAdmin(request)) {
      sendJson(response, 401, { error: "Admin login required." });
      return true;
    }
    const id = url.pathname.split("/").pop();
    const next = readSpots().filter((spot) => spot.id !== id);
    writeSpots(next);
    sendJson(response, 200, { ok: true });
    return true;
  }

  if (url.pathname === "/api/spots" && ["POST", "PUT"].includes(request.method)) {
    if (!isAdmin(request)) {
      sendJson(response, 401, { error: "Admin login required." });
      return true;
    }
    try {
      const body = await readBody(request);
      if (!body.name || !body.region || !Array.isArray(body.platforms) || !body.platforms.length) {
        sendJson(response, 400, { error: "Name, region and at least one platform are required." });
        return true;
      }
      const spots = readSpots();
      const spot = {
        id: request.method === "PUT" && body.id ? body.id : crypto.randomUUID(),
        name: String(body.name).trim(),
        region: body.region,
        area: String(body.area || "").trim(),
        latitude: Number(body.latitude),
        longitude: Number(body.longitude),
        description: String(body.description || "").trim(),
        platforms: body.platforms.map((platform) => ({
          line: String(platform.line).toUpperCase(),
          station: String(platform.station).toUpperCase(),
          platform: String(platform.platform || "").trim()
        })).filter((platform) => platform.line && platform.station)
      };
      const index = spots.findIndex((item) => item.id === spot.id);
      if (index >= 0) spots[index] = spot;
      else spots.push(spot);
      writeSpots(spots);
      sendJson(response, 200, spot);
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return true;
  }
  return false;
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

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");

  if (url.pathname === "/api/schedule") {
    proxySchedule(request, response);
    return;
  }

  if (url.pathname.startsWith("/api/admin/")) {
    await handleAdminApi(request, response, url);
    return;
  }

  if (url.pathname === "/api/spots" || url.pathname.startsWith("/api/spots/")) {
    await handleSpotApi(request, response, url);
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

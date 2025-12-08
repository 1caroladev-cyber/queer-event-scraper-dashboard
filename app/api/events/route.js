// app/api/events/route.js
// Events collection: GET list and POST create using Upstash (command-array REST format)

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const SECRET_API_KEY = process.env.SECRET_API_KEY;

if (!UPSTASH_URL || !UPSTASH_TOKEN) {
  console.warn("Missing Upstash env vars. Make sure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set.");
}

/**
 * Generic helper: send a command-array to Upstash REST endpoint.
 * We send JSON body: ["COMMAND", "arg1", "arg2", ...]
 * Upstash responds with JSON like: { "result": ... } or an error.
 */
async function upstashCmd(cmdArray) {
  const res = await fetch(UPSTASH_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(cmdArray)
  });

  // Read text for better debug messages on failures
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upstash command failed: ${res.status} – ${text}`);
  }

  const json = await res.json();
  return json; // contains .result, or other fields depending on command
}

/**
 * Store a string value under `key`. If value is an object, we stringify it.
 * Uses: ["SET", key, valueString]
 */
async function upstashSet(key, value) {
  const valueString = typeof value === "string" ? value : JSON.stringify(value);
  // Redis SET expects key then value
  const resp = await upstashCmd(["SET", key, valueString]);
  return resp; // resp.result is usually "OK"
}

/**
 * Get the raw stored value for `key` using ["GET", key].
 * Returns parsed object if stored value is JSON, otherwise returns the raw string.
 */
async function upstashGet(key) {
  const resp = await upstashCmd(["GET", key]);
  // Upstash returns { result: <value|null> }
  const raw = resp?.result ?? null;
  if (raw === null) return null;

  // Try parse JSON, fallback to raw string
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

/**
 * Delete a key.
 */
async function upstashDel(key) {
  const resp = await upstashCmd(["DEL", key]);
  return resp;
}

/** Helper: check x-api-key header matches SECRET_API_KEY */
function requireApiKey(request) {
  const header = request.headers.get("x-api-key") || request.headers.get("x-secret");
  return Boolean(header && SECRET_API_KEY && header === SECRET_API_KEY);
}

/** GET -> list all events */
export async function GET() {
  try {
    // Read index (stored as JSON array under 'event:index')
    const ids = await upstashGet("event:index"); // returns array or null

    if (!Array.isArray(ids) || ids.length === 0) {
      return new Response(JSON.stringify({ success: true, events: [] }), { status: 200 });
    }

    // Fetch each event in parallel
    const promises = ids.map((id) => upstashGet(`event:${id}`));
    const events = (await Promise.all(promises)).filter(Boolean);

    return new Response(JSON.stringify({ success: true, events }), { status: 200 });
  } catch (err) {
    console.error("GET /api/events error", err);
    return new Response(JSON.stringify({ success: false, error: "Server error", details: err.message }), { status: 500 });
  }
}

/** POST -> create and save a new event (protected) */
export async function POST(request) {
  try {
    if (!requireApiKey(request)) {
      return new Response(JSON.stringify({ success: false, error: "Unauthorized (missing x-api-key)" }), { status: 401 });
    }

    const body = await request.json();
    if (!body || !body.source_url) {
      return new Response(JSON.stringify({ success: false, error: "Missing event data (source_url required)" }), { status: 400 });
    }

    // Generate ID (crypto.randomUUID if available)
    const id = (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : `evt_${Date.now()}`;

    const now = new Date().toISOString();
    const event = {
      id,
      createdAt: now,
      updatedAt: now,
      status: "draft",
      ...body
    };

    // 1) Save event under event:<id> (value is JSON string)
    await upstashSet(`event:${id}`, event);

    // 2) Update index: read-modify-write the array stored in event:index
    let ids = await upstashGet("event:index"); // may be array or null
    if (!Array.isArray(ids)) ids = [];
    ids.push(id);

    // Save updated index (stringified inside upstashSet)
    await upstashSet("event:index", ids);

    return new Response(JSON.stringify({ success: true, event }), { status: 201 });
  } catch (err) {
    console.error("POST /api/events error", err);
    return new Response(JSON.stringify({ success: false, error: "Server error", details: err.message }), { status: 500 });
  }
}
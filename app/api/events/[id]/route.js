// app/api/events/[id]/route.js

const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

async function redisGet(key) {
  const res = await fetch(`${UPSTASH_URL}/get/${key}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
  });

  if (!res.ok) throw new Error(`Upstash GET ${key} failed: ${res.status}`);
  
  const data = await res.json();
  //Only parse once
  return data?.result ? JSON.parse(data.result) : null;
}

async function redisSet(key, value) {
  const res = await fetch(`${UPSTASH_URL}/set/${key}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${UPSTASH_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(value) //Only stringify once
  });
  if (!res.ok) throw new Error(`Upstash SET ${key} failed: ${res.status}`);
}

async function redisDel(key) {
  const res = await fetch(`${UPSTASH_URL}/del/${key}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Upstash DEL ${key} failed: ${res.status}`);
}

export async function GET(_req, context) {
  try {
    const { id } = await context.params;   // 👈 await here
    const key = `event:${id}`;
    const event = await redisGet(key);

    if (!event) {
      return new Response(JSON.stringify({ success: false, error: "Event not found" }), { status: 404 });
    }
    return new Response(JSON.stringify({ success: true, event }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}

export async function PATCH(request, context) {
  try {
    const { id } = await context.params;   // 👈 await here
    const key = `event:${id}`;

    const existing = await redisGet(key);
    if (!existing) {
      return new Response(JSON.stringify({ success: false, error: "Event not found" }), { status: 404 });
    }

    const body = await request.json();
    const updated = {
      ...existing,
      ...body,
      updatedAt: new Date().toISOString()
    };

    await redisSet(key, updated);
    return new Response(JSON.stringify({ success: true, event: updated }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}

export async function DELETE(_req, context) {
  try {
    const { id } = await context.params;   // 👈 await here
    const key = `event:${id}`;
    await redisDel(key);
    return new Response(JSON.stringify({ success: true, deleted: id }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: err.message }), { status: 500 });
  }
}
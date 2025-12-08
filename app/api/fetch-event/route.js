// app/api/fetch-event/route.js

import ogs from "open-graph-scraper";
import * as cheerio from "cheerio";

/* ----------------------------------------------------
   1. Platform Detection
-----------------------------------------------------*/
function detectPlatform(url) {
  try {
    const { hostname } = new URL(url);
    const host = hostname.toLowerCase();
    if (host.includes("humanitix")) return "humanitix";
    if (host.includes("eventbrite")) return "eventbrite";
    return "og";
  } catch {
    return "og";
  }
}

/* ----------------------------------------------------
   2. Humanitix Scraper (JSON-LD)
-----------------------------------------------------*/
async function scrapeHumanitix(url) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "QueerEventHubBot/1.0" }
    });
    const html = await res.text();
    const $ = cheerio.load(html);

    const scripts = $('script[type="application/ld+json"]')
      .map((i, el) => $(el).html())
      .get();

    let parsed = null;
    for (const script of scripts) {
      try {
        const j = JSON.parse(script);
        const candidate = Array.isArray(j)
          ? j.find(x => x["@type"]?.toLowerCase() === "event")
          : j;

        if (candidate?.["@type"] || candidate?.name) {
          parsed = candidate;
          break;
        }
      } catch {}
    }

    // fallback to OG scraper if JSON-LD missing
    if (!parsed) {
      const { result } = await ogs({ url });
      return {
        platform: "humanitix",
        raw: null,
        normalized: {
          name: result?.ogTitle || "",
          description: result?.ogDescription || "",
          image:
            result?.ogImage?.url ||
            (Array.isArray(result?.ogImage) ? result.ogImage[0]?.url : null),
          eventStartDate: null,
          eventEndDate: null,
          venue: "",
          address: "",
          url
        }
      };
    }

    const normalized = {
      name: parsed.name || "",
      description: parsed.description || "",
      image: Array.isArray(parsed.image)
        ? parsed.image[0]
        : parsed.image || null,
      eventStartDate: parsed.startDate || null,
      eventEndDate: parsed.endDate || null,
      venue: parsed.location?.name || "",
      address:
        parsed.location?.address?.streetAddress ||
        [
          parsed.location?.address?.streetAddress,
          parsed.location?.address?.addressLocality,
          parsed.location?.address?.addressRegion,
          parsed.location?.address?.postalCode
        ]
          .filter(Boolean)
          .join(", "),
      url
    };

    return { platform: "humanitix", raw: parsed, normalized };
  } catch (err) {
    console.warn("Humanitix scrape error:", err.message);
    return { platform: "humanitix", raw: null, normalized: {} };
  }
}

/* ----------------------------------------------------
   3. Eventbrite Scraper (JSON-LD)
-----------------------------------------------------*/
async function scrapeEventbrite(url) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });
    const html = await res.text();
    const $ = cheerio.load(html);

    const scripts = $('script[type="application/ld+json"]')
      .map((i, el) => $(el).html())
      .get();

    let parsed = null;
    for (const script of scripts) {
      try {
        const j = JSON.parse(script);
        const candidate = Array.isArray(j)
          ? j.find(x => /event/i.test(x["@type"]))
          : j;

        if (candidate) {
          parsed = candidate;
          break;
        }
      } catch {}
    }

    if (!parsed) {
      const { result } = await ogs({ url });
      return {
        platform: "eventbrite",
        raw: null,
        normalized: {
          name: result?.ogTitle || "",
          description: result?.ogDescription || "",
          image:
            result?.ogImage?.url ||
            (Array.isArray(result?.ogImage) ? result.ogImage[0]?.url : null),
          eventStartDate: null,
          eventEndDate: null,
          venue: "",
          address: "",
          url
        }
      };
    }

    const normalized = {
      name: parsed.name || "",
      description: parsed.description || "",
      image: Array.isArray(parsed.image)
        ? parsed.image[0]
        : parsed.image || null,
      eventStartDate: parsed.startDate || null,
      eventEndDate: parsed.endDate || null,
      venue: parsed.location?.name || "",
      address:
        parsed.location?.address?.streetAddress ||
        [
          parsed.location?.address?.streetAddress,
          parsed.location?.address?.addressLocality,
          parsed.location?.address?.addressRegion
        ]
          .filter(Boolean)
          .join(", "),
      url
    };

    return { platform: "eventbrite", raw: parsed, normalized };
  } catch (err) {
    console.warn("Eventbrite scrape error:", err.message);
    return { platform: "eventbrite", raw: null, normalized: {} };
  }
}

/* ----------------------------------------------------
   4. OG Fallback Scraper
-----------------------------------------------------*/
async function scrapeOG(url) {
  try {
    const { result, error } = await ogs({ url, timeout: 10000 });
    if (error) return { platform: "og", raw: null, normalized: {} };

    return {
      platform: "og",
      raw: result,
      normalized: {
        name: result?.ogTitle || result?.title || "",
        description: result?.ogDescription || "",
        image:
          result?.ogImage?.url ||
          (Array.isArray(result?.ogImage) ? result.ogImage[0]?.url : null),
        eventStartDate: null,
        eventEndDate: null,
        venue: "",
        address: "",
        url
      }
    };
  } catch (err) {
    console.warn("OG scrape error:", err.message);
    return { platform: "og", raw: null, normalized: {} };
  }
}

/* ----------------------------------------------------
   5. POST → Unified Scrape Handler
-----------------------------------------------------*/
export async function POST(request) {
  try {
    const body = await request.json();
    const url = body?.url;

    if (!url) {
      return Response.json(
        { success: false, error: "Missing URL in request body" },
        { status: 400 }
      );
    }

    const platform = detectPlatform(url);

    let result;
    if (platform === "humanitix") result = await scrapeHumanitix(url);
    else if (platform === "eventbrite") result = await scrapeEventbrite(url);
    else result = await scrapeOG(url);

    const out = {
      platform: result.platform,
      source_url: url,
      name: result.normalized?.name || "",
      description: result.normalized?.description || "",
      image: result.normalized?.image || null,
      event_start: result.normalized?.eventStartDate || null,
      event_end: result.normalized?.eventEndDate || null,
      venue: result.normalized?.venue || "",
      address: result.normalized?.address || "",
      raw: result.raw || null
    };

    return Response.json({ success: true, event: out });
  } catch (err) {
    console.error("fetch-event error:", err);
    return Response.json(
      { success: false, error: "Server error", details: err.message },
      { status: 500 }
    );
  }
}
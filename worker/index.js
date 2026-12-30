const SITE_URL = "https://cliccymraeg.reillyfeatherstone.com"
const DOWNLOAD_URL = `${SITE_URL}/download`
const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/nhejabkgoafjpnaoefemmpaikepoaalk"
const FIREFOX_ADDONS_URL =
  "https://addons.mozilla.org/en-GB/firefox/addon/cliccymraeg/"
const CONTACT_EMAIL = "contact@reillyfeatherstone.com"

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000 // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5
const ipRequests = new Map()

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}

function isValidEmail(email) {
  if (typeof email !== "string") return false
  if (email.length < 5 || email.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

function isRateLimited(ip) {
  const now = Date.now()
  const cutoff = now - RATE_LIMIT_WINDOW_MS

  // Prune stale entries occasionally to bound memory
  if (ipRequests.size > 500) {
    for (const [key, timestamps] of ipRequests.entries()) {
      const recent = timestamps.filter((t) => t > cutoff)
      if (recent.length === 0) {
        ipRequests.delete(key)
      } else {
        ipRequests.set(key, recent)
      }
    }
  }

  const timestamps = (ipRequests.get(ip) || []).filter((t) => t > cutoff)
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, timestamps)
    return true
  }

  timestamps.push(now)
  ipRequests.set(ip, timestamps)
  return false
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function toBase64Url(bytes) {
  let binary = ""
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

async function getUnsubscribeKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  )
}

async function buildUnsubscribeUrl(email, env) {
  const secret = env.UNSUBSCRIBE_SECRET || env.RESEND_API_KEY
  const key = await getUnsubscribeKey(secret)
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`unsubscribe:${email}`),
  )
  const sig = toBase64Url(new Uint8Array(sigBuf))
  return `${SITE_URL}/api/unsubscribe?email=${encodeURIComponent(email)}&sig=${encodeURIComponent(sig)}`
}

async function verifyUnsubscribeSig(email, sig, env) {
  const secret = env.UNSUBSCRIBE_SECRET || env.RESEND_API_KEY
  if (!secret || !sig) return false
  try {
    const key = await getUnsubscribeKey(secret)
    const sigBytes = fromBase64Url(sig)
    return await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(`unsubscribe:${email}`),
    )
  } catch {
    return false
  }
}

function buildEmailHtml(unsubscribeUrl) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>You requested a reminder to install ClicCymraeg on your computer</title>
  </head>
  <body style="margin:0;padding:0;background-color:#111318;color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#111318;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#181b23;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:28px 24px;">
            <tr>
              <td style="padding-bottom:16px;">
                <span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.02em;">Clic<span style="border-bottom:3px solid #f8a51b;padding-bottom:2px;">Cymraeg</span></span>
              </td>
            </tr>
            <tr>
              <td style="font-size:18px;font-weight:700;color:#f3f4f6;padding-bottom:12px;line-height:1.35;">
                You requested a reminder to install ClicCymraeg on your computer
              </td>
            </tr>
            <tr>
              <td style="font-size:15px;color:#cbd5e1;line-height:1.6;padding-bottom:14px;">
                Here's how to install ClicCymraeg and start learning Welsh with <strong style="color:#f8a51b;">hover translations</strong> and <strong style="color:#f8a51b;">dual subtitles</strong> on S4C Clic:
              </td>
            </tr>
            <tr>
              <td style="font-size:14px;color:#cbd5e1;line-height:1.7;padding-bottom:20px;">
                <ol style="margin:0;padding-left:20px;">
                  <li style="margin-bottom:6px;">Open this email on your computer.</li>
                  <li style="margin-bottom:6px;">Click the button below.</li>
                  <li>Click <strong>"Add to Chrome"</strong> or <strong>"Add to Firefox"</strong> to finish installing.</li>
                </ol>
              </td>
            </tr>
            <tr>
              <td style="padding-bottom:20px;">
                <a href="${DOWNLOAD_URL}" style="display:inline-block;background-color:#f8a51b;color:#111318;font-weight:700;font-size:15px;text-decoration:none;padding:12px 20px;border-radius:6px;">
                  Download ClicCymraeg
                </a>
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid rgba(255,255,255,0.1);padding-top:16px;font-size:12px;color:#7c8496;line-height:1.5;">
                You may receive occasional news &amp; updates from Reilly Featherstone about ClicCymraeg and other projects.<br />
                <a href="${unsubscribeUrl}" style="color:#9ca3af;text-decoration:underline;">Unsubscribe</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

function buildEmailText(unsubscribeUrl) {
  return [
    "You requested a reminder to install ClicCymraeg on your computer.",
    "",
    "How to install ClicCymraeg:",
    "1. Open this email on your computer.",
    `2. Open the download link: ${DOWNLOAD_URL}`,
    '3. Click "Add to Chrome" or "Add to Firefox" to finish installing.',
    "",
    "---",
    "You may receive occasional news & updates from Reilly Featherstone about ClicCymraeg and other projects.",
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join("\n")
}

function htmlPageResponse(title, heading, message, status = 200) {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} - ClicCymraeg</title>
  </head>
  <body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background-color:#111318;color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;box-sizing:border-box;">
    <main style="max-width:440px;width:100%;background-color:#181b23;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:28px 24px;text-align:center;">
      <div style="margin-bottom:16px;font-size:20px;font-weight:700;color:#ffffff;letter-spacing:0.02em;">
        Clic<span style="border-bottom:3px solid #f8a51b;padding-bottom:2px;">Cymraeg</span>
      </div>
      <h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;color:#f3f4f6;">${escapeHtml(heading)}</h1>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#cbd5e1;">${message}</p>
      <a href="${SITE_URL}" style="display:inline-block;background-color:#f8a51b;color:#111318;font-weight:600;font-size:14px;text-decoration:none;padding:10px 18px;border-radius:6px;">
        Back to ClicCymraeg
      </a>
    </main>
  </body>
</html>`
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}

async function handleUnsubscribe(request, env) {
  if (request.method !== "GET" && request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405)
  }

  const url = new URL(request.url)
  const email = (url.searchParams.get("email") || "").trim().toLowerCase()
  const sig = url.searchParams.get("sig") || ""

  if (!isValidEmail(email) || !(await verifyUnsubscribeSig(email, sig, env))) {
    if (request.method === "POST") {
      return jsonResponse({ error: "Invalid unsubscribe link" }, 400)
    }
    return htmlPageResponse(
      "Invalid Link",
      "Invalid unsubscribe link",
      `This unsubscribe link is invalid or expired. You can also email <a href="mailto:${CONTACT_EMAIL}" style="color:#f8a51b;">${CONTACT_EMAIL}</a> to be removed.`,
      400,
    )
  }

  if (!env.RESEND_API_KEY) {
    console.error("Missing RESEND_API_KEY secret for unsubscribe")
    return htmlPageResponse(
      "Error",
      "Could not unsubscribe right now",
      `Please try again later or email <a href="mailto:${CONTACT_EMAIL}" style="color:#f8a51b;">${CONTACT_EMAIL}</a>.`,
      503,
    )
  }

  const segmentId = env.RESEND_SEGMENT_ID || env.RESEND_AUDIENCE_ID

  try {
    const res = segmentId
      ? await fetch(
          `https://api.resend.com/contacts/${encodeURIComponent(email)}/segments/${encodeURIComponent(segmentId)}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
            },
          },
        )
      : await fetch(
          `https://api.resend.com/contacts/${encodeURIComponent(email)}`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ unsubscribed: true }),
          },
        )

    if (!res.ok && res.status !== 404) {
      const detail = await res.text().catch(() => "")
      console.error("Resend unsubscribe failed:", res.status, detail)
      if (request.method === "POST") {
        return jsonResponse({ error: "Could not unsubscribe right now" }, 502)
      }
      return htmlPageResponse(
        "Error",
        "Could not unsubscribe right now",
        `Please try again in a moment or email <a href="mailto:${CONTACT_EMAIL}" style="color:#f8a51b;">${CONTACT_EMAIL}</a>.`,
        502,
      )
    }
  } catch (err) {
    console.error("Resend unsubscribe network error:", err)
    if (request.method === "POST") {
      return jsonResponse({ error: "Could not unsubscribe right now" }, 502)
    }
    return htmlPageResponse(
      "Error",
      "Could not unsubscribe right now",
      `Please try again in a moment or email <a href="mailto:${CONTACT_EMAIL}" style="color:#f8a51b;">${CONTACT_EMAIL}</a>.`,
      502,
    )
  }

  if (request.method === "POST") {
    return jsonResponse({ ok: true })
  }

  return htmlPageResponse(
    "Unsubscribed",
    "You've been unsubscribed",
    `<strong>${escapeHtml(email)}</strong> has been unsubscribed from future updates.`,
    200,
  )
}

async function saveResendContact(email, env) {
  const segmentId = env.RESEND_SEGMENT_ID || env.RESEND_AUDIENCE_ID

  try {
    const res = await fetch("https://api.resend.com/contacts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        unsubscribed: false,
      }),
    })

    let contactKey = email
    if (res.ok) {
      const data = await res.json().catch(() => null)
      if (data?.id) contactKey = data.id
    } else {
      const detail = await res.text().catch(() => "")
      console.error("Resend contact save failed:", res.status, detail)
    }

    // Assign contact to the ClicCymraeg segment (works for both new and existing contacts)
    if (segmentId) {
      const segRes = await fetch(
        `https://api.resend.com/contacts/${encodeURIComponent(contactKey)}/segments/${encodeURIComponent(segmentId)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
          },
        },
      )

      if (!segRes.ok) {
        const detail = await segRes.text().catch(() => "")
        console.error("Resend segment assign failed:", segRes.status, detail)
      }
    }
  } catch (err) {
    console.error("Resend contact save error:", err)
  }
}

async function handleSendLink(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405)
  }

  const contentType = request.headers.get("Content-Type") || ""
  if (!contentType.includes("application/json")) {
    return jsonResponse({ error: "Invalid content type" }, 400)
  }

  let payload
  try {
    payload = await request.json()
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400)
  }

  // Honeypot field for simple bot filtering
  if (typeof payload?.hp_check === "string" && payload.hp_check.trim() !== "") {
    return jsonResponse({ ok: true })
  }

  const email =
    typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : ""

  if (!isValidEmail(email)) {
    return jsonResponse({ error: "Please enter a valid email address." }, 400)
  }

  const ip =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For") ||
    "unknown"

  if (isRateLimited(ip)) {
    return jsonResponse(
      { error: "Too many requests. Please try again in a few minutes." },
      429,
    )
  }

  if (!env.RESEND_API_KEY) {
    console.error("Missing RESEND_API_KEY secret")
    return jsonResponse(
      { error: "Email sending is not configured yet. Please copy the link instead." },
      503,
    )
  }

  // Save contact in Resend first so leads are captured even if daily send limits are hit
  await saveResendContact(email, env)

  const unsubscribeUrl = await buildUnsubscribeUrl(email, env)

  const fromEmail =
    env.RESEND_FROM_EMAIL ||
    "ClicCymraeg <contact@reillyfeatherstone.com>"

  let emailRes
  try {
    emailRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        reply_to: CONTACT_EMAIL,
        subject: "Your link to install ClicCymraeg on your computer",
        headers: {
          "List-Unsubscribe": `<${unsubscribeUrl}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        html: buildEmailHtml(unsubscribeUrl),
        text: buildEmailText(unsubscribeUrl),
      }),
    })
  } catch (err) {
    console.error("Resend email send network error:", err)
    return jsonResponse(
      { error: "Could not send email right now. Please try again or copy the link." },
      502,
    )
  }

  if (!emailRes.ok) {
    const detail = await emailRes.text().catch(() => "")
    console.error("Resend email send failed:", emailRes.status, detail)
    if (emailRes.status === 422) {
      return jsonResponse({ error: "Please enter a valid email address." }, 400)
    }
    return jsonResponse(
      { error: "Could not send email right now. Please try again or copy the link." },
      502,
    )
  }

  return jsonResponse({ ok: true })
}

function handleDownloadRedirect(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return jsonResponse({ error: "Method not allowed" }, 405)
  }

  const ua = request.headers.get("User-Agent") || ""
  const isMobile =
    /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      ua,
    )
  const isFirefox =
    !isMobile && /Firefox\//i.test(ua) && !/Seamonkey\//i.test(ua)
  const isEdgeOrOpera =
    /Edg\/|OPR\/|Opera|SamsungBrowser\/|UCBrowser\//i.test(ua)
  const isChrome =
    !isMobile && !isFirefox && !isEdgeOrOpera && /Chrome\//i.test(ua)

  let target = SITE_URL
  if (isChrome) {
    target = CHROME_STORE_URL
  } else if (isFirefox) {
    target = FIREFOX_ADDONS_URL
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: target,
      "Cache-Control": "no-store",
      Vary: "User-Agent",
    },
  })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === "/download" || url.pathname === "/download/") {
      return handleDownloadRedirect(request)
    }

    if (url.pathname === "/api/send-link") {
      return handleSendLink(request, env)
    }

    if (url.pathname === "/api/unsubscribe") {
      return handleUnsubscribe(request, env)
    }

    return env.ASSETS.fetch(request)
  },
}

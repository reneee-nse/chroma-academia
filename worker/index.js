function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function hexToBytes(hex) {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;

  const bytes = new Uint8Array(32);

  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }

  return bytes;
}

async function verifySignature(rawBody, timestamp, signature, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signatureBytes = hexToBytes(signature);

  if (!signatureBytes) return false;

  const signedContent = `${timestamp}.${rawBody}`;

  return crypto.subtle.verify(
    "HMAC",
    key,
    signatureBytes,
    new TextEncoder().encode(signedContent)
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/api/registrations") {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    if (!env.RESEND_API_KEY || !env.SUPABASE_WEBHOOK_SECRET) {
      return jsonResponse({ error: "Worker secrets not configured" }, 500);
    }

    const timestamp = request.headers.get("x-chroma-timestamp") || "";
    const signature = request.headers.get("x-chroma-signature") || "";

    if (!/^\d{10}$/.test(timestamp)) {
      return jsonResponse({ error: "Invalid timestamp" }, 401);
    }

    const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));

    if (age > 300) {
      return jsonResponse({ error: "Request expired" }, 401);
    }

    const rawBody = await request.text();

    let validSignature;

    try {
      validSignature = await verifySignature(
        rawBody,
        timestamp,
        signature,
        env.SUPABASE_WEBHOOK_SECRET
      );
    } catch {
      return jsonResponse({ error: "Signature verification failed" }, 401);
    }

    if (!validSignature) {
      return jsonResponse({ error: "Invalid signature" }, 401);
    }

    let payload;

    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: "Invalid JSON" }, 400);
    }

    if (
      payload.type !== "INSERT" ||
      payload.table !== "registrations" ||
      payload.schema !== "public"
    ) {
      return jsonResponse({ message: "Event ignored" });
    }

    const registration = payload.record;

    if (
      !registration ||
      !registration.id ||
      !registration.student_name ||
      !registration.contact_email
    ) {
      return jsonResponse({ error: "Incomplete registration data" }, 400);
    }

    const studentName = escapeHtml(registration.student_name);
    const studentEmail = escapeHtml(registration.contact_email);
    const phone = escapeHtml(registration.contact_phone || "No proporcionado");
    const message = escapeHtml(registration.message || "Sin comentarios");
    const registrationId = escapeHtml(registration.id);

    const createdAt = registration.created_at
      ? new Date(registration.created_at).toLocaleString("es-MX", {
          timeZone: "America/Mexico_City"
        })
      : "No disponible";

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#2A1636">
        <h1 style="color:#3A1050">Nueva solicitud de inscripción</h1>
        <p>Se ha recibido una nueva solicitud en Chroma Academia de Arte.</p>
        <hr>
        <p><strong>Alumno:</strong> ${studentName}</p>
        <p><strong>Correo:</strong> ${studentEmail}</p>
        <p><strong>Teléfono:</strong> ${phone}</p>
        <p><strong>Solicitud:</strong><br>${message.replaceAll("\n", "<br>")}</p>
        <p><strong>Fecha:</strong> ${escapeHtml(createdAt)}</p>
        <p><strong>Folio:</strong> ${registrationId}</p>
        <hr>
        <p style="color:#777;font-size:12px">
          Notificación automática de Chroma Academia de Arte.
        </p>
      </div>
    `;

    try {
      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `chroma-registration-${registration.id}`
        },
        body: JSON.stringify({
          from: "Chroma Academia <notificaciones@chromaacademia.com>",
          to: [
          "mbenavidesarq@yahoo.com.mx",
          "rene_bena@hotmail.com",
          "pamvides@gmail.com"
          ],
          subject: `Nueva solicitud de inscripción - ${String(registration.student_name).replace(/[\r\n]/g, " ")}`,
          html
        })
      });

      const result = await emailResponse.json();

      if (!emailResponse.ok) {
        return jsonResponse({
          error: "Email delivery request failed",
          details: result
        }, 502);
      }

      return jsonResponse({
        success: true,
        message: "Notification sent",
        email_id: result.id
      });

    } catch {
      return jsonResponse({ error: "Email service unavailable" }, 502);
    }
  }
};

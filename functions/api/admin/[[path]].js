const API = "https://api.github.com";
const OWNER = "kuyocperez";
const REPO = "escribe-ik-nah-kite-school";
const BRANCH = "main";
const COOKIE = "iknah_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const encoder = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const fromB64url = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cookieValue(request) {
  const raw = request.headers.get("Cookie") || "";
  const item = raw.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="));
  return item ? decodeURIComponent(item.slice(COOKIE.length + 1)) : "";
}
async function validSession(request, env) {
  if (!env.SESSION_SECRET) return false;
  const token = cookieValue(request);
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  try {
    const payload = new TextDecoder().decode(fromB64url(parts[0]));
    const [expires, nonce] = payload.split(":");
    if (!expires || !nonce || Number(expires) < Math.floor(Date.now() / 1000)) return false;
    return safeEqual(parts[1], await sign(payload, env.SESSION_SECRET));
  } catch { return false; }
}
function originAllowed(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}
async function github(path, env, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: {
      "Authorization": "Bearer " + env.GITHUB_TOKEN,
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || ("GitHub respondió " + response.status));
  return body;
}
function decodeContent(file) {
  const bytes = Uint8Array.from(atob((file.content || "").replace(/\n/g, "")), c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function encodeContent(value) {
  const bytes = encoder.encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
async function readFile(path, env, fallback) {
  try {
    const file = await github("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH, env);
    return { content: decodeContent(file), sha: file.sha };
  } catch (error) {
    if (String(error.message).includes("Not Found")) return { content: fallback, sha: null };
    throw error;
  }
}
async function writeFile(path, content, message, env) {
  const current = await readFile(path, env, "");
  const body = { message, content: encodeContent(content), branch: BRANCH };
  if (current.sha) body.sha = current.sha;
  await github("/repos/" + OWNER + "/" + REPO + "/contents/" + path, env, {
    method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
  });
}
function cleanSite(input) {
  const fields = ["seoTitle","seoDescription","ogTitle","ogDescription","canonical","phone","email","course1Title","course1Price","course2Title","course2Price","course3Title","course3Price","heroPhoto","experiencePhoto","mobilePhoto","instructorPhoto"];
  const output = {};
  for (const key of fields) {
    if (typeof input?.[key] === "string") output[key] = input[key].trim().slice(0, key.includes("Description") ? 320 : (key.includes("Price") || key.includes("Title")) ? 180 : 180);
  }
  if (output.canonical) { try { if (new URL(output.canonical).protocol !== "https:") throw new Error(); } catch { throw new Error("La URL canónica debe ser una dirección https:// válida."); } }
  for (const key of ["heroPhoto","experiencePhoto","mobilePhoto","instructorPhoto"]) {
    if (output[key] && !/^assets\/photos\/[a-zA-Z0-9._-]+\.webp$/.test(output[key])) throw new Error("La ruta de fotografía seleccionada no es válida.");
  }
  if (output.phone && !/^\+?[0-9]{8,16}$/.test(output.phone.replace(/[\s()-]/g, ""))) throw new Error("Revisa el número de WhatsApp.");
  if (output.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(output.email)) throw new Error("Revisa el correo electrónico.");
  return output;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function applySeo(html, site) {
  if (site.seoTitle) html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + escapeHtml(site.seoTitle) + "</title>");
  if (site.seoDescription) html = html.replace(/<meta name="description" content="[^"]*">/i, '<meta name="description" content="' + escapeHtml(site.seoDescription) + '">');
  if (site.ogTitle) html = html.replace(/<meta property="og:title" content="[^"]*">/i, '<meta property="og:title" content="' + escapeHtml(site.ogTitle) + '">');
  if (site.ogDescription) html = html.replace(/<meta property="og:description" content="[^"]*">/i, '<meta property="og:description" content="' + escapeHtml(site.ogDescription) + '">');
  if (site.canonical) {
    html = html.replace(/<link rel="canonical" href="[^"]*">/i, '<link rel="canonical" href="' + escapeHtml(site.canonical) + '">');
    html = html.replace(/<meta property="og:url" content="[^"]*">/i, '<meta property="og:url" content="' + escapeHtml(site.canonical) + '">');
  }
  for (const key of ["course1Title","course2Title","course3Title"]) {
    if (site[key]) {
      const tag = key === "course1Title" ? "h3" : "h3";
      const pattern = new RegExp("(<" + tag + " data-admin-field=\"" + key + "\">)[\\s\\S]*?(<\\/" + tag + ">)", "i");
      html = html.replace(pattern, "$1" + escapeHtml(site[key]) + "$2");
    }
  }
  for (const key of ["course1Price","course2Price","course3Price"]) {
    if (site[key]) {
      const pattern = new RegExp("(<b data-admin-field=\"" + key + "\">)[\\s\\S]*?(<\\/b>)", "i");
      html = html.replace(pattern, "$1" + escapeHtml(site[key]) + "$2");
    }
  }
  if (site.email || site.phone || site.canonical) {
    html = html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i, (match, raw) => {
      try {
        const schema = JSON.parse(raw);
        if (site.email) schema.email = site.email;
        if (site.phone) schema.telephone = "+" + site.phone.replace(/[^0-9]/g, "");
        if (site.canonical) schema.url = site.canonical;
        return '<script type="application/ld+json">' + JSON.stringify(schema).replace(/</g, "\\u003c") + "</script>";
      } catch { return match; }
    });
  }
  return html;
}

async function requireGitHub(env) {
  if (!env.GITHUB_TOKEN) throw new Error("Falta configurar el secreto GITHUB_TOKEN en Cloudflare Pages.");
}
export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const action = url.pathname.replace(/^\/api\/admin\/?/, "");
  if (!["GET","POST","PUT","DELETE"].includes(request.method)) return json({ error: "Método no permitido." }, 405, { allow: "GET, POST, PUT, DELETE" });

  if (action === "login" && request.method === "POST") {
    if (!originAllowed(request)) return json({ error: "Origen no permitido." }, 403);
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET || !env.GITHUB_TOKEN) {
      return json({ error: "El administrador todavía no está configurado. Faltan los secretos ADMIN_PASSWORD, SESSION_SECRET o GITHUB_TOKEN en Cloudflare Pages." }, 503);
    }
    const input = await request.json().catch(() => ({}));
    if (!safeEqual(String(input.password || ""), env.ADMIN_PASSWORD)) return json({ error: "Contraseña incorrecta." }, 401);
    const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
    const payload = expires + ":" + crypto.randomUUID();
    const token = b64url(encoder.encode(payload)) + "." + await sign(payload, env.SESSION_SECRET);
    return json({ ok: true }, 200, { "set-cookie": COOKIE + "=" + encodeURIComponent(token) + "; Path=/api/admin; Max-Age=" + SESSION_SECONDS + "; HttpOnly; Secure; SameSite=Strict" });
  }

  if (action === "logout" && request.method === "POST") {
    if (!originAllowed(request)) return json({ error: "Origen no permitido." }, 403);
    return json({ ok: true }, 200, { "set-cookie": COOKIE + "=; Path=/api/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict" });
  }

  if (!(await validSession(request, env))) return json({ error: "Sesión vencida. Vuelve a iniciar sesión." }, 401);
  try {
    await requireGitHub(env);
    if (action === "data" && request.method === "GET") {
      const [gallery, overrides, site] = await Promise.all([
        readFile("assets/photos/gallery.json", env, "[]"),
        readFile("content/overrides.json", env, "{}"),
        readFile("content/site.json", env, "{}")
      ]);
      return json({ gallery: JSON.parse(gallery.content), overrides: JSON.parse(overrides.content), site: JSON.parse(site.content) });
    }
    if (action === "data" && request.method === "PUT") {
      if (!originAllowed(request)) return json({ error: "Origen no permitido." }, 403);
      const input = await request.json();
      if (!Array.isArray(input.gallery) || input.gallery.length > 80) return json({ error: "La galería no es válida." }, 400);
      const gallery = input.gallery.map(item => {
        if (!item || typeof item.src !== "string" || !/^assets\/photos\/[a-zA-Z0-9._-]+\.webp$/.test(item.src)) throw new Error("Hay una fotografía con una ruta no permitida.");
        return { src: item.src, alt: String(item.alt || "").slice(0, 240) };
      });
      const overrides = {};
      for (const [key, value] of Object.entries(input.overrides || {})) {
        if (!/^\d{1,4}$/.test(key) || !value || typeof value !== "object") continue;
        overrides[key] = {};
        for (const lang of ["es","en"]) if (typeof value[lang] === "string") overrides[key][lang] = value[lang].slice(0, 1200);
      }
      const site = cleanSite(input.site || {});
      await writeFile("assets/photos/gallery.json", JSON.stringify(gallery, null, 2) + "\n", "Admin: actualizar galería Ik Nah", env);
      await writeFile("content/overrides.json", JSON.stringify(overrides, null, 2) + "\n", "Admin: actualizar textos Ik Nah", env);
      await writeFile("content/site.json", JSON.stringify(site, null, 2) + "\n", "Admin: actualizar SEO y datos Ik Nah", env);
      const homepage = await readFile("index.html", env, "");
      if (homepage.content) await writeFile("index.html", applySeo(homepage.content, site), "Admin: actualizar metadatos SEO de Ik Nah", env);
      return json({ ok: true, message: "Cambios guardados en GitHub. Cloudflare Pages los publicará automáticamente." });
    }
    if (action === "photos" && request.method === "POST") {
      if (!originAllowed(request)) return json({ error: "Origen no permitido." }, 403);
      const input = await request.json();
      if (typeof input.base64 !== "string" || input.base64.length > 2_000_000) return json({ error: "La imagen supera el límite permitido (aprox. 1.4 MB)." }, 413);
      const bytes = Uint8Array.from(atob(input.base64), c => c.charCodeAt(0));
      if (bytes.length < 16 || bytes.length > 1_500_000 || bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46 || bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50) return json({ error: "Solo se permiten imágenes WebP válidas de hasta 1.5 MB." }, 400);
      const slug = String(input.name || "foto").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "foto";
      const path = "assets/photos/admin-" + slug + "-" + Date.now().toString(36) + ".webp";
      const saved = await github("/repos/" + OWNER + "/" + REPO + "/contents/" + path, env, {
        method: "PUT", headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: "Admin: subir fotografía Ik Nah", content: input.base64, branch: BRANCH })
      });
      const file = await readFile("assets/photos/gallery.json", env, "[]");
      const gallery = JSON.parse(file.content);
      gallery.push({ src: path, alt: String(input.alt || "Fotografía de Ik Nah Kite School en El Cuyo").slice(0, 240) });
      await writeFile("assets/photos/gallery.json", JSON.stringify(gallery, null, 2) + "\n", "Admin: agregar fotografía a galería Ik Nah", env);
      return json({ ok: true, photo: { src: path, alt: String(input.alt || "") }, commit: saved.commit?.sha || null });
    }
    if (action === "photos/delete" && request.method === "POST") {
      if (!originAllowed(request)) return json({ error: "Origen no permitido." }, 403);
      const input = await request.json();
      const path = String(input.src || "");
      if (!/^assets\/photos\/[a-zA-Z0-9._-]+\.webp$/.test(path)) return json({ error: "La ruta de fotografía no es válida." }, 400);
      const galleryFile = await readFile("assets/photos/gallery.json", env, "[]");
      const gallery = JSON.parse(galleryFile.content);
      if (!gallery.some(item => item.src === path)) return json({ error: "La fotografía ya no está en la galería." }, 404);
      await writeFile("assets/photos/gallery.json", JSON.stringify(gallery.filter(item => item.src !== path), null, 2) + "\n", "Admin: quitar fotografía de galería Ik Nah", env);
      if (path.split("/").pop().startsWith("admin-")) {
        const photo = await github("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH, env);
        await github("/repos/" + OWNER + "/" + REPO + "/contents/" + path, env, {
          method: "DELETE", headers: { "content-type": "application/json" },
          body: JSON.stringify({ message: "Admin: eliminar fotografía Ik Nah", sha: photo.sha, branch: BRANCH })
        });
      }
      return json({ ok: true });
    }
    return json({ error: "Ruta no encontrada." }, 404);
  } catch (error) {
    return json({ error: error.message || "Ocurrió un error al guardar." }, 500);
  }
}
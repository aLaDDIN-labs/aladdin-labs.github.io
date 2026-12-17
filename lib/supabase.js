// Minimal Supabase client for the News posts (plain fetch, no extra package).
// The publishable key below is meant to be public. What it may do is decided by the row-level security
// rules in the database: anyone can read published posts, only a lab admin can write.
export const SB_URL = "https://rmjlsjqctogrdnnmyini.supabase.co";
export const SB_KEY = "sb_publishable_dVwij-CjDqySdL9hBKuXRA_wPtiO-Gy";
export const IMG_BUCKET = "news-images";

const head = (token) => ({ apikey: SB_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) });

async function fail(r) {
  let m = "";
  try { const j = await r.json(); m = j.message || j.msg || j.error_description || j.error || ""; } catch { /* no body */ }
  throw new Error(m || `Request failed (${r.status})`);
}

async function rest(path, { token, method = "GET", body, prefer } = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    method,
    headers: { ...head(token), ...(body ? { "Content-Type": "application/json" } : {}), ...(prefer ? { Prefer: prefer } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) await fail(r);
  return r.status === 204 ? null : r.json();
}

const isId = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || "");

// ---- public reads
export const fetchPosts = (limit) =>
  rest(`news_posts?select=id,post_date,title,summary,tag,link,cover_url,has_body&published=eq.true&order=post_date.desc,created_at.desc${limit ? `&limit=${limit}` : ""}`);

export async function fetchPost(id, token) {
  if (!isId(id)) return null;
  const rows = await rest(`news_posts?id=eq.${id}&select=*`, { token });
  return rows[0] || null;
}

// ---- admin
export const fetchAllPosts = (token) => rest("news_posts?select=id,post_date,title,tag,published,has_body&order=post_date.desc,created_at.desc", { token });
export const savePost = (token, id, p) =>
  id ? rest(`news_posts?id=eq.${id}`, { token, method: "PATCH", body: p, prefer: "return=representation" }).then((r) => r[0])
     : rest("news_posts", { token, method: "POST", body: p, prefer: "return=representation" }).then((r) => r[0]);
export const deletePost = (token, id) => rest(`news_posts?id=eq.${id}`, { token, method: "DELETE" });
export const isAdmin = async (token) => (await rest("rpc/is_lab_admin", { token, method: "POST", body: {} })) === true;

// ---- publications
const PUB_COLS = "id,title,authors,journal,year,type,status,doi,url,mark,pos,tags,selected,home_order,figure,state";
export const fetchPublications = () => rest(`publications?select=${PUB_COLS}&state=eq.published&order=year.desc`);
export const fetchAllPublications = (token) => rest(`publications?select=${PUB_COLS}&order=year.desc.nullslast,title.asc`, { token });
export const savePublication = (token, id, p) =>
  id ? rest(`publications?id=eq.${id}`, { token, method: "PATCH", body: p, prefer: "return=representation" }).then((r) => r[0])
     : rest("publications", { token, method: "POST", body: p, prefer: "return=representation" }).then((r) => r[0]);
export const deletePublication = (token, id) => rest(`publications?id=eq.${id}`, { token, method: "DELETE" });

// ---- patents
const PAT_COLS = "id,title,inventors,country,number,application,registration,status,year,url,state";
export const fetchPatents = () => rest(`patents?select=${PAT_COLS}&state=eq.published&order=year.desc`);
export const fetchAllPatents = (token) => rest(`patents?select=${PAT_COLS}&order=year.desc.nullslast,title.asc`, { token });
export const savePatent = (token, id, p) =>
  id ? rest(`patents?id=eq.${id}`, { token, method: "PATCH", body: p, prefer: "return=representation" }).then((r) => r[0])
     : rest("patents", { token, method: "POST", body: p, prefer: "return=representation" }).then((r) => r[0]);
export const deletePatent = (token, id) => rest(`patents?id=eq.${id}`, { token, method: "DELETE" });

// ---- sign-in (same Supabase accounts as the lab hub)
const SK = "aladdinNewsSession";
export const loadSession = () => { try { return JSON.parse(localStorage.getItem(SK)); } catch { return null; } };
const saveSession = (s) => { try { localStorage.setItem(SK, JSON.stringify(s)); } catch { /* private mode */ } return s; };
export const signOut = () => { try { localStorage.removeItem(SK); } catch { /* ignore */ } };

const toSession = (j) => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600), email: j.user?.email || "" });

// Email code sign-in (same flow as the lab hub): request a code, then verify it
export async function verifyCode(email, token) {
  const r = await fetch(`${SB_URL}/auth/v1/verify`, { method: "POST", headers: { ...head(), "Content-Type": "application/json" }, body: JSON.stringify({ type: "email", email, token }) });
  if (!r.ok) await fail(r);
  return saveSession(toSession(await r.json()));
}
export async function sendLink(email) {
  const redirect = window.location.origin + window.location.pathname;
  const r = await fetch(`${SB_URL}/auth/v1/otp?redirect_to=${encodeURIComponent(redirect)}`, { method: "POST", headers: { ...head(), "Content-Type": "application/json" }, body: JSON.stringify({ email, create_user: false }) });
  if (!r.ok) await fail(r);
}

// back from an emailed sign-in link: the tokens arrive in the URL hash
export async function sessionFromHash() {
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const at = h.get("access_token"), rt = h.get("refresh_token");
  if (!at || !rt) return null;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: head(at) });
  if (!r.ok) await fail(r);
  const u = await r.json();
  return saveSession({ access_token: at, refresh_token: rt, expires_at: Math.floor(Date.now() / 1000) + (+h.get("expires_in") || 3600), email: u.email || "" });
}

// a valid access token, refreshed when it is about to expire; null if signed out
export async function freshToken() {
  const s = loadSession();
  if (!s) return null;
  if (s.expires_at - 60 > Math.floor(Date.now() / 1000)) return s.access_token;
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { ...head(), "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
  if (!r.ok) { signOut(); return null; }
  return saveSession({ ...toSession(await r.json()), email: s.email }).access_token;
}

// ---- images
export async function uploadImage(token, blob, ext) {
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/${IMG_BUCKET}/${name}`, { method: "POST", headers: { ...head(token), "Content-Type": blob.type || "application/octet-stream", "x-upsert": "false" }, body: blob });
  if (!r.ok) await fail(r);
  return `${SB_URL}/storage/v1/object/public/${IMG_BUCKET}/${name}`;
}

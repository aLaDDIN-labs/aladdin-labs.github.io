"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import MdBody from "./MdBody";
import { deletePost, fetchAllPosts, fetchPost, freshToken, isAdmin, loadSession, savePost, sendLink, sessionFromHash, signOut, verifyCode, uploadImage } from "../lib/supabase";

const today = () => new Date().toLocaleDateString("sv-SE");
const BLANK = { id: null, post_date: today(), tag: "", title: "", summary: "", body: "", link: "", cover_url: "", author: "", published: true };
const TAGS = ["Paper", "Award", "Talk", "Lab", "Funding", "Media"];

// Shrink to at most 1600 px and re-encode as WebP before upload
async function prepImage(file) {
  if (file.type === "image/gif") return { blob: file, ext: "gif" };
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
  return { blob, ext: "webp" };
}

export default function NewsWriter() {
  const [sess, setSess] = useState(null);       // { email }
  const [ok, setOk] = useState(null);           // null = checking, true/false = lab admin
  const [list, setList] = useState([]);
  const [f, setF] = useState(null);             // post being edited
  const [prev, setPrev] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const [cred, setCred] = useState({ email: "", code: "" });
  const bodyRef = useRef(null);
  const fileRef = useRef(null);
  const coverRef = useRef(null);

  const reload = async () => {
    const t = await freshToken();
    if (!t) { setSess(null); return; }
    const admin = await isAdmin(t);
    setOk(admin);
    if (admin) setList(await fetchAllPosts(t));
  };
  useEffect(() => {
    (async () => {
      try {
        const s = (await sessionFromHash()) || loadSession();
        if (s) { setSess({ email: s.email }); await reload(); }
      } catch (e) { setErr(String(e.message || e)); }
    })();
  }, []);

  const sendCode = async (e) => {
    e?.preventDefault(); setErr(""); setMsg("");
    if (!cred.email.trim()) { setErr("Enter your email first."); return; }
    setBusy(true);
    try { await sendLink(cred.email.trim()); setSent(true); setMsg("A code was sent to your email. Enter it below."); }
    catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };
  const login = async (e) => {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    try { const s = await verifyCode(cred.email.trim(), cred.code.trim()); setSess({ email: s.email || cred.email.trim() }); setMsg(""); await reload(); }
    catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };
  const out = () => { signOut(); setSess(null); setOk(null); setList([]); setF(null); };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const edit = async (id) => {
    setErr(""); setMsg(""); setPrev(false);
    if (!id) { setF({ ...BLANK }); return; }
    try { const p = await fetchPost(id, await freshToken()); setF({ ...BLANK, ...p, tag: p.tag || "", summary: p.summary || "", body: p.body || "", link: p.link || "", cover_url: p.cover_url || "", author: p.author || "" }); }
    catch (x) { setErr(String(x.message || x)); }
  };

  const save = async () => {
    setErr(""); setMsg("");
    if (!f.title.trim()) { setErr("Add a title."); return; }
    setBusy(true);
    try {
      const t = await freshToken(); if (!t) throw new Error("Your session ended. Sign in again.");
      const row = { post_date: f.post_date || today(), title: f.title.trim(), summary: f.summary.trim() || null, body: f.body.trim() || null, tag: f.tag.trim() || null, link: f.link.trim() || null, cover_url: f.cover_url.trim() || null, author: f.author.trim() || null, published: !!f.published };
      const saved = await savePost(t, f.id, row);
      setF({ ...f, id: saved.id });
      setMsg(f.published ? "Saved. The post is live." : "Saved as a draft. It is not shown on the site.");
      setList(await fetchAllPosts(t));
    } catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };

  const del = async () => {
    if (!f.id || !window.confirm("Delete this post for good?")) return;
    setBusy(true); setErr("");
    try { const t = await freshToken(); await deletePost(t, f.id); setF(null); setList(await fetchAllPosts(t)); setMsg("Deleted."); }
    catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };

  // ---- editor helpers
  const wrap = (a, b = a, ph = "text") => {
    const el = bodyRef.current; if (!el) return;
    const s = el.selectionStart, e = el.selectionEnd, v = f.body, sel = v.slice(s, e) || ph;
    setF({ ...f, body: v.slice(0, s) + a + sel + b + v.slice(e) });
    setTimeout(() => { el.focus(); el.setSelectionRange(s + a.length, s + a.length + sel.length); }, 0);
  };
  const lineStart = (pre) => {
    const el = bodyRef.current; if (!el) return;
    const s = el.selectionStart, v = f.body, ls = v.lastIndexOf("\n", s - 1) + 1;
    setF({ ...f, body: v.slice(0, ls) + pre + v.slice(ls) });
    setTimeout(() => { el.focus(); el.setSelectionRange(s + pre.length, s + pre.length); }, 0);
  };
  const insertAt = (txt) => {
    const el = bodyRef.current, s = el ? el.selectionStart : f.body.length, v = f.body;
    setF({ ...f, body: v.slice(0, s) + txt + v.slice(s) });
  };

  const upload = async (file, as) => {
    if (!file) return;
    setErr(""); setMsg(""); setBusy(true);
    try {
      const t = await freshToken(); if (!t) throw new Error("Your session ended. Sign in again.");
      const { blob, ext } = await prepImage(file);
      const url = await uploadImage(t, blob, ext);
      if (as === "cover") setF((x) => ({ ...x, cover_url: url })); else insertAt(`\n\n![${file.name.replace(/\.[^.]+$/, "")}](${url})\n\n`);
      setMsg("Image uploaded.");
    } catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = ""; if (coverRef.current) coverRef.current.value = "";
  };

  return (
    <div className="container nw">
      <p className="np-back"><Link href="/news/">← All news</Link></p>
      <h1 className="np-title">Write a news post</h1>

      {!sess && (
        <form className="pv-card nw-login" onSubmit={sent ? login : sendCode}>
          <p className="pv-lbl">Lab sign-in</p>
          <p className="pv-small" style={{ margin: 0 }}>Use the same email as the lab hub. A sign-in code is sent to it. Only lab admins can write posts.</p>
          <label className="pp-fld"><span>Email</span><input className="pp-in" type="email" autoComplete="email" value={cred.email} onChange={(e) => setCred({ ...cred, email: e.target.value })} required /></label>
          {sent && <label className="pp-fld"><span>Code from the email</span><input className="pp-in" inputMode="numeric" autoComplete="one-time-code" value={cred.code} onChange={(e) => setCred({ ...cred, code: e.target.value })} autoFocus /></label>}
          <div className="pv-row">
            {sent
              ? <><button className="pv-btn pv-primary" type="submit" disabled={busy || !cred.code.trim()}>{busy ? "Checking…" : "Sign in"}</button>
                  <button className="pv-chip" type="button" onClick={sendCode} disabled={busy}>Send a new code</button></>
              : <button className="pv-btn pv-primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>}
          </div>
        </form>
      )}

      {err && <p className="pv-err" role="alert">{err}</p>}
      {msg && <p className="nw-ok" role="status">{msg}</p>}

      {sess && (
        <p className="pv-small nw-who">Signed in as {sess.email} · <button className="nw-linkbtn" onClick={out}>Sign out</button></p>
      )}
      {sess && ok === false && <p className="pv-err" role="alert">This account is not a lab admin, so it cannot write posts. Ask the PI to set your role to admin in the hub.</p>}

      {sess && ok && !f && (
        <section className="pv-card">
          <div className="pv-head"><p className="pv-lbl">Posts</p><button className="pv-btn pv-primary" onClick={() => edit(null)}>New post</button></div>
          {list.length === 0 ? <p className="muted">No posts yet. Items from data/news.yaml are not listed here; they stay in that file.</p> : (
            <ul className="nw-list">
              {list.map((p) => (
                <li key={p.id}>
                  <time>{p.post_date}</time>
                  <button className="nw-title" onClick={() => edit(p.id)}>{p.title}</button>
                  {p.tag && <span className="chip-tag">{p.tag}</span>}
                  {!p.published && <span className="chip-tag">Draft</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {sess && ok && f && (
        <section className="pv-card nw-form">
          <div className="pv-head"><p className="pv-lbl">{f.id ? "Edit post" : "New post"}</p><button className="pv-chip" onClick={() => { setF(null); setMsg(""); setErr(""); }}>Back to list</button></div>
          <div className="nw-row">
            <label className="pp-fld"><span>Date</span><input className="pp-in" type="date" value={f.post_date} onChange={set("post_date")} style={{ width: 150 }} /></label>
            <label className="pp-fld"><span>Tag</span><input className="pp-in" list="nw-tags" value={f.tag} onChange={set("tag")} style={{ width: 140 }} placeholder="Lab" /><datalist id="nw-tags">{TAGS.map((t) => <option key={t} value={t} />)}</datalist></label>
            <label className="pp-chk"><input type="checkbox" checked={f.published} onChange={set("published")} /> Published (untick to keep as a draft)</label>
          </div>
          <label className="pp-fld nw-wide"><span>Title</span><input className="pp-in" value={f.title} onChange={set("title")} placeholder="One-line headline" /></label>
          <label className="pp-fld nw-wide"><span>Summary (shown in the list)</span><textarea className="pp-in" rows={2} value={f.summary} onChange={set("summary")} placeholder="One or two sentences with the key point." /></label>

          <div className="nw-tools" role="toolbar" aria-label="Formatting">
            <button type="button" className="pv-chip" onClick={() => wrap("**")}><b>B</b></button>
            <button type="button" className="pv-chip" onClick={() => wrap("*")}><i>I</i></button>
            <button type="button" className="pv-chip" onClick={() => lineStart("## ")}>Heading</button>
            <button type="button" className="pv-chip" onClick={() => lineStart("- ")}>List</button>
            <button type="button" className="pv-chip" onClick={() => lineStart("> ")}>Quote</button>
            <button type="button" className="pv-chip" onClick={() => wrap("[", "](https://)", "link text")}>Link</button>
            <button type="button" className="pv-chip" onClick={() => fileRef.current?.click()} disabled={busy}>Insert image</button>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files[0], "body")} />
            <button type="button" className={`pv-chip ${prev ? "pv-go" : ""}`} onClick={() => setPrev(!prev)}>{prev ? "Edit" : "Preview"}</button>
          </div>
          {prev
            ? <div className="nw-prev"><MdBody text={f.body} />{!f.body.trim() && <p className="muted">Nothing to preview yet.</p>}</div>
            : <textarea ref={bodyRef} className="pp-in nw-body" rows={16} value={f.body} onChange={set("body")} placeholder="Write the full post here. A blank line starts a new paragraph. Leave it empty for a short item that only has a title and summary." />}
          <p className="pv-small" style={{ margin: 0 }}>Format: **bold**, *italic*, ## heading, - list, &gt; quote, [text](https://…) link. Use Insert image to add a picture where the cursor is.</p>

          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Cover image URL (optional)</span><input className="pp-in" value={f.cover_url} onChange={set("cover_url")} placeholder="https://…" /></label>
            <button type="button" className="pv-chip" onClick={() => coverRef.current?.click()} disabled={busy}>Upload cover</button>
            <input ref={coverRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files[0], "cover")} />
          </div>
          {f.cover_url && <img className="nw-cover" src={f.cover_url} alt="" />}
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Related link (optional, e.g. the paper DOI)</span><input className="pp-in" value={f.link} onChange={set("link")} placeholder="https://doi.org/…" /></label>
            <label className="pp-fld"><span>Author (optional)</span><input className="pp-in" value={f.author} onChange={set("author")} style={{ width: 160 }} /></label>
          </div>
          <div className="pv-row">
            <button className="pv-btn pv-primary" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            {f.id && f.published && <Link className="pv-chip" href={`/news/post/?id=${f.id}`} target="_blank">View on the site ↗</Link>}
            {f.id && <button className="pv-chip nw-del" onClick={del} disabled={busy}>Delete</button>}
          </div>
        </section>
      )}
    </div>
  );
}

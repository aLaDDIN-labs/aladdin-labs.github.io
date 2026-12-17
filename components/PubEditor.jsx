"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AdminGate from "./AdminGate";
import { deletePatent, deletePublication, fetchAllPatents, fetchAllPublications, freshToken, savePatent, savePublication } from "../lib/supabase";

const BLANK = { id: null, title: "", authors: "", journal: "", year: "", type: "journal", status: "", doi: "", url: "", mark: null, pos: null, tags: [], selected: null, home_order: "", figure: "", state: "published" };
const TYPES = ["journal", "review", "chapter", "conference", "preprint"];
const STATUSES = ["in press", "accepted", "published online"];
const normDoi = (d) => (d || "").toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim();
const stripTags = (s) => String(s || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const initials = (g) => (g || "").split(/[\s-]+/).filter(Boolean).map((x) => x[0].toUpperCase()).join("");
const CR_TYPE = { "book-chapter": "chapter", "posted-content": "preprint", "proceedings-article": "conference", "reference-entry": "chapter" };

// Crossref (public, no key): title, authors, journal, year, type from a DOI
async function fromCrossref(doi) {
  const r = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`);
  if (!r.ok) throw new Error(r.status === 404 ? "Crossref has no record for this DOI." : `Crossref error (${r.status})`);
  const m = (await r.json()).message;
  const issued = m.issued?.["date-parts"]?.[0]?.[0] ?? m.published?.["date-parts"]?.[0]?.[0] ?? "";
  return {
    title: stripTags(m.title?.[0]),
    authors: (m.author ?? []).map((a) => (a.family ? `${a.family} ${initials(a.given)}`.trim() : a.name || "")).filter(Boolean).join(", "),
    journal: stripTags(m["container-title"]?.[0] ?? m.institution?.[0]?.name ?? ""),
    year: issued,
    type: CR_TYPE[m.type] ?? "journal",
    url: m.URL || `https://doi.org/${doi}`,
  };
}

const toRow = (f) => ({
  title: f.title.trim(), authors: f.authors.trim(), journal: f.journal.trim(),
  year: f.year === "" ? null : Number(f.year), type: f.type, status: f.status.trim(),
  doi: normDoi(f.doi), url: f.url.trim(), mark: f.mark, pos: f.pos,
  tags: f.tags, selected: f.selected, home_order: f.home_order === "" ? null : Number(f.home_order),
  figure: f.figure.trim(), state: f.state,
});

export default function PubEditor({ topics, orcid }) {
  const [tab, setTab] = useState("papers");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("tab") === "patents") setTab("patents"); }, []);
  return (
    <div className="container nw" style={{ maxWidth: 980 }}>
      <p className="np-back"><Link href="/publications/">← Publications</Link></p>
      <h1 className="np-title">Edit publications</h1>
      <AdminGate>{() => (
        <>
          <div className="nw-tools" role="tablist" aria-label="What to edit">
            <button className={`pv-chip ${tab === "papers" ? "pv-go" : ""}`} role="tab" aria-selected={tab === "papers"} onClick={() => setTab("papers")}>Papers</button>
            <button className={`pv-chip ${tab === "patents" ? "pv-go" : ""}`} role="tab" aria-selected={tab === "patents"} onClick={() => setTab("patents")}>Patents</button>
          </div>
          {tab === "papers" ? <Editor topics={topics} orcid={orcid} /> : <PatentEditor />}
        </>
      )}</AdminGate>
    </div>
  );
}

const PBLANK = { id: null, title: "", inventors: "", country: "KR", number: "", application: "", registration: "", status: "Filed", year: "", url: "", state: "published" };
const COUNTRIES = ["KR", "US", "PCT", "EP", "JP", "CN", "AU"];
const PSTATUS = ["Filed", "Published", "Registered", "Granted"];
const toPatentRow = (f) => ({
  title: f.title.trim(), inventors: f.inventors.trim(), country: f.country.trim(), number: f.number.trim(),
  application: f.application.trim(), registration: f.registration.trim(), status: f.status.trim(),
  year: f.year === "" ? null : Number(f.year), url: f.url.trim(), state: f.state,
});

function PatentEditor() {
  const [list, setList] = useState(null);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const reload = async () => { setList(await fetchAllPatents(await freshToken())); };
  useEffect(() => { reload().catch((x) => setErr(String(x.message || x))); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const run = async (fn) => { setErr(""); setMsg(""); setBusy(true); try { await fn(); } catch (x) { setErr(String(x.message || x)); } setBusy(false); };

  const save = () => run(async () => {
    if (!f.title.trim()) throw new Error("Add a title.");
    const t = await freshToken(); if (!t) throw new Error("Your session ended. Sign in again.");
    const saved = await savePatent(t, f.id, toPatentRow(f));
    setF({ ...f, id: saved.id });
    setMsg(f.state === "published" ? "Saved. It shows on the site right away." : "Saved. It is not shown on the site.");
    await reload();
  });
  const del = () => run(async () => {
    if (!f.id || !window.confirm("Delete this patent for good?")) return;
    await deletePatent(await freshToken(), f.id); setF(null); await reload(); setMsg("Deleted.");
  });

  return (
    <>
      {err && <p className="pv-err" role="alert">{err}</p>}
      {msg && <p className="nw-ok" role="status">{msg}</p>}
      {!f && (
        <section className="pv-card">
          <div className="pv-head"><p className="pv-lbl">Patents{list ? ` · ${list.length}` : ""}</p>
            <button className="pv-btn pv-primary" onClick={() => { setMsg(""); setErr(""); setF({ ...PBLANK }); }}>New patent</button></div>
          {!list ? <p className="muted">Loading…</p> : list.length === 0 ? <p className="muted">No patents yet.</p> : (
            <ul className="nw-list">
              {list.map((p) => (
                <li key={p.id} style={{ gridTemplateColumns: "56px 1fr auto auto" }}>
                  <time>{p.year || "-"}</time>
                  <button className="nw-title" onClick={() => { setMsg(""); setErr(""); setF({ ...PBLANK, ...p, year: p.year ?? "" }); }}>{p.title}</button>
                  <span className="chip-tag">{[p.country, p.status].filter(Boolean).join(" · ")}</span>
                  {p.state !== "published" && <span className="chip-tag">{p.state === "pending" ? "Pending" : "Hidden"}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {f && (
        <section className="pv-card nw-form">
          <div className="pv-head"><p className="pv-lbl">{f.id ? "Edit patent" : "New patent"}</p><button className="pv-chip" onClick={() => { setF(null); setMsg(""); setErr(""); }}>Back to list</button></div>
          <p className="pv-small" style={{ margin: 0 }}>An application that is not yet published can reveal the idea from its title alone. Keep it as <b>Hidden</b> until the application is published, then switch to Published.</p>
          <label className="pp-fld nw-wide"><span>Title</span><textarea className="pp-in" rows={2} value={f.title} onChange={set("title")} /></label>
          <label className="pp-fld nw-wide"><span>Inventors (e.g. Kim D, Lee J)</span><input className="pp-in" value={f.inventors} onChange={set("inventors")} /></label>
          <div className="nw-row">
            <label className="pp-fld"><span>Country</span><input className="pp-in" list="pt-country" value={f.country} onChange={set("country")} style={{ width: 100 }} /><datalist id="pt-country">{COUNTRIES.map((c) => <option key={c} value={c} />)}</datalist></label>
            <label className="pp-fld"><span>Status</span><input className="pp-in" list="pt-status" value={f.status} onChange={set("status")} style={{ width: 150 }} /><datalist id="pt-status">{PSTATUS.map((c) => <option key={c} value={c} />)}</datalist></label>
            <label className="pp-fld"><span>Year</span><input className="pp-in" type="number" value={f.year} onChange={set("year")} style={{ width: 100 }} /></label>
          </div>
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Application No.</span><input className="pp-in" value={f.application} onChange={set("application")} placeholder="10-2025-0000000" /></label>
            <label className="pp-fld nw-grow"><span>Registration No.</span><input className="pp-in" value={f.registration} onChange={set("registration")} placeholder="10-0000000" /></label>
            <label className="pp-fld nw-grow"><span>Publication / patent No.</span><input className="pp-in" value={f.number} onChange={set("number")} placeholder="AU2022214582C1" /></label>
          </div>
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Link (optional)</span><input className="pp-in" value={f.url} onChange={set("url")} placeholder="https://…" /></label>
            <label className="pp-fld"><span>Visibility</span>
              <select className="pp-in" value={f.state} onChange={set("state")}><option value="published">Published on the site</option><option value="pending">Pending review</option><option value="hidden">Hidden</option></select></label>
          </div>
          <div className="pv-row">
            <button className="pv-btn pv-primary" onClick={save} disabled={busy}>{busy ? "Working…" : "Save"}</button>
            {f.id && <button className="pv-chip nw-del" onClick={del} disabled={busy}>Delete</button>}
          </div>
        </section>
      )}
    </>
  );
}

function Editor({ topics, orcid }) {
  const [list, setList] = useState(null);
  const [f, setF] = useState(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [orc, setOrc] = useState(null);

  const reload = async () => { const t = await freshToken(); setList(await fetchAllPublications(t)); return t; };
  useEffect(() => { reload().catch((x) => setErr(String(x.message || x))); }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k) => (e) => setF({ ...f, [k]: e.target.value === "" ? null : Number(e.target.value) });
  const run = async (fn) => { setErr(""); setMsg(""); setBusy(true); try { await fn(); } catch (x) { setErr(String(x.message || x)); } setBusy(false); };

  const fill = () => run(async () => {
    const doi = normDoi(f.doi); if (!doi) throw new Error("Enter a DOI first.");
    const c = await fromCrossref(doi);
    setF({ ...f, doi, title: c.title || f.title, authors: c.authors || f.authors, journal: c.journal || f.journal, year: c.year || f.year, type: c.type, url: c.url, status: "" });
    setMsg("Filled from Crossref. Check the author list, then add the author mark (*, #) below if needed. Status was cleared.");
  });

  const save = () => run(async () => {
    if (!f.title.trim()) throw new Error("Add a title.");
    const t = await freshToken(); if (!t) throw new Error("Your session ended. Sign in again.");
    const saved = await savePublication(t, f.id, toRow(f));
    setF({ ...f, id: saved.id });
    setMsg(f.state === "published" ? "Saved. It shows on the site right away (the built copy updates at the next deploy)." : "Saved. It is not shown on the site.");
    await reload();
  });

  const del = () => run(async () => {
    if (!f.id || !window.confirm("Delete this paper for good?")) return;
    const t = await freshToken(); await deletePublication(t, f.id); setF(null); await reload(); setMsg("Deleted.");
  });

  const checkOrcid = () => run(async () => {
    const r = await fetch(`https://pub.orcid.org/v3.0/${orcid}/works`, { headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`ORCID error (${r.status})`);
    const have = new Set((list ?? []).map((p) => normDoi(p.doi)).filter(Boolean));
    const found = [];
    for (const g of (await r.json()).group ?? []) {
      const w = g["work-summary"]?.[0]; if (!w) continue;
      const hit = (w["external-ids"]?.["external-id"] ?? []).find((e) => e["external-id-type"] === "doi");
      const doi = normDoi(hit?.["external-id-value"]);
      if (doi && !have.has(doi)) found.push({ doi, title: w.title?.title?.value ?? doi });
    }
    setOrc(found);
    setMsg(found.length ? `${found.length} paper(s) on ORCID are not in the list yet.` : "Everything on ORCID is already in the list.");
  });

  const addFromOrcid = (doi) => run(async () => {
    const t = await freshToken();
    const c = await fromCrossref(doi);
    await savePublication(t, null, toRow({ ...BLANK, ...c, doi, state: "pending" }));
    setOrc((o) => o.filter((x) => x.doi !== doi));
    await reload(); setMsg("Added as Pending. Open it, check the details, then set it to Published.");
  });

  const toggleTag = (id) => setF({ ...f, tags: f.tags.includes(id) ? f.tags.filter((x) => x !== id) : [...f.tags, id] });
  const needle = q.trim().toLowerCase();
  const rows = (list ?? []).filter((p) => !needle || `${p.title} ${p.authors} ${p.journal} ${p.year} ${p.status}`.toLowerCase().includes(needle));
  const pending = (list ?? []).filter((p) => p.state === "pending").length;

  return (
    <>
      {err && <p className="pv-err" role="alert">{err}</p>}
      {msg && <p className="nw-ok" role="status">{msg}</p>}

      {!f && (
        <section className="pv-card">
          <div className="pv-head">
            <p className="pv-lbl">Papers{list ? ` · ${list.length}` : ""}{pending ? ` · ${pending} pending` : ""}</p>
            <div className="pv-row">
              {orcid && <button className="pv-chip" onClick={checkOrcid} disabled={busy}>Check ORCID for new papers</button>}
              <button className="pv-btn pv-primary" onClick={() => { setMsg(""); setErr(""); setF({ ...BLANK }); }}>New paper</button>
            </div>
          </div>
          {orc && orc.length > 0 && (
            <ul className="nw-list">
              {orc.map((o) => (
                <li key={o.doi} style={{ gridTemplateColumns: "1fr auto" }}>
                  <span>{o.title} <span className="muted">· {o.doi}</span></span>
                  <button className="pv-chip" onClick={() => addFromOrcid(o.doi)} disabled={busy}>Add as pending</button>
                </li>
              ))}
            </ul>
          )}
          <label className="pp-fld"><span className="sr-only">Search</span><input className="pp-in" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, author, journal, year" /></label>
          {!list ? <p className="muted">Loading…</p> : (
            <ul className="nw-list">
              {rows.map((p) => (
                <li key={p.id} style={{ gridTemplateColumns: "56px 1fr auto auto" }}>
                  <time>{p.year || "-"}</time>
                  <button className="nw-title" onClick={() => { setMsg(""); setErr(""); setF({ ...BLANK, ...p, year: p.year ?? "", home_order: p.home_order ?? "", tags: p.tags ?? [] }); }}>{p.title}</button>
                  {p.status && <span className="chip-tag">{p.status}</span>}
                  {p.state !== "published" && <span className="chip-tag">{p.state === "pending" ? "Pending" : "Hidden"}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {f && (
        <section className="pv-card nw-form">
          <div className="pv-head"><p className="pv-lbl">{f.id ? "Edit paper" : "New paper"}</p><button className="pv-chip" onClick={() => { setF(null); setMsg(""); setErr(""); }}>Back to list</button></div>
          <p className="pv-small" style={{ margin: 0 }}>When an in-press paper is published: clear Status, enter the DOI, click <b>Fill from DOI</b>, check, and Save.</p>
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>DOI</span><input className="pp-in" value={f.doi} onChange={set("doi")} placeholder="10.1038/…" /></label>
            <button type="button" className="pv-chip" onClick={fill} disabled={busy}>Fill from DOI</button>
          </div>
          <label className="pp-fld nw-wide"><span>Title</span><textarea className="pp-in" rows={2} value={f.title} onChange={set("title")} /></label>
          <label className="pp-fld nw-wide"><span>Authors (e.g. Kim D, Lee J, Park S)</span><textarea className="pp-in" rows={3} value={f.authors} onChange={set("authors")} /></label>
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Journal</span><input className="pp-in" value={f.journal} onChange={set("journal")} /></label>
            <label className="pp-fld"><span>Year</span><input className="pp-in" type="number" value={f.year} onChange={set("year")} style={{ width: 100 }} /></label>
            <label className="pp-fld"><span>Type</span><select className="pp-in" value={f.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="pp-fld"><span>Status</span><input className="pp-in" list="pe-status" value={f.status} onChange={set("status")} placeholder="blank = published" style={{ width: 150 }} /><datalist id="pe-status">{STATUSES.map((s) => <option key={s} value={s} />)}</datalist></label>
          </div>
          <label className="pp-fld nw-wide"><span>Link (leave blank to use the DOI)</span><input className="pp-in" value={f.url} onChange={set("url")} placeholder="https://…" /></label>
          <div className="nw-row">
            <label className="pp-fld"><span>PI mark</span>
              <select className="pp-in" value={f.mark === null ? "auto" : f.mark === "" ? "none" : f.mark} onChange={(e) => setF({ ...f, mark: e.target.value === "auto" ? null : e.target.value === "none" ? "" : e.target.value })}>
                <option value="auto">Auto (site rules)</option><option value="none">None</option><option value="*">* corresponding</option><option value="#"># co-first</option><option value="#*">#* both</option>
              </select></label>
            <label className="pp-fld"><span>PI position</span>
              <select className="pp-in" value={f.pos ?? ""} onChange={num("pos")}><option value="">Auto</option><option value="1">1st “Kim D”</option><option value="2">2nd “Kim D”</option><option value="3">3rd “Kim D”</option></select></label>
            <label className="pp-fld"><span>Selected</span>
              <select className="pp-in" value={f.selected === null ? "auto" : f.selected ? "yes" : "no"} onChange={(e) => setF({ ...f, selected: e.target.value === "auto" ? null : e.target.value === "yes" })}>
                <option value="auto">Auto (by journal)</option><option value="yes">Always</option><option value="no">Never</option>
              </select></label>
            <label className="pp-fld"><span>Home position</span><input className="pp-in" type="number" min="1" value={f.home_order} onChange={set("home_order")} placeholder="blank = not on home" style={{ width: 150 }} /></label>
          </div>
          <div className="pp-fld nw-wide"><span>Topics (more are added automatically from title keywords)</span>
            <div className="nw-tools">{topics.map((t) => (
              <label key={t.id} className="pp-chk" title={t.en}><input type="checkbox" checked={f.tags.includes(t.id)} onChange={() => toggleTag(t.id)} /> {t.abbr}</label>
            ))}</div></div>
          <div className="nw-row">
            <label className="pp-fld nw-grow"><span>Figure path (optional, e.g. /images/pubs/xxx.webp)</span><input className="pp-in" value={f.figure} onChange={set("figure")} /></label>
            <label className="pp-fld"><span>Visibility</span>
              <select className="pp-in" value={f.state} onChange={set("state")}><option value="published">Published on the site</option><option value="pending">Pending review</option><option value="hidden">Hidden</option></select></label>
          </div>
          <div className="pv-row">
            <button className="pv-btn pv-primary" onClick={save} disabled={busy}>{busy ? "Working…" : "Save"}</button>
            {f.id && <button className="pv-chip nw-del" onClick={del} disabled={busy}>Delete</button>}
          </div>
        </section>
      )}
    </>
  );
}

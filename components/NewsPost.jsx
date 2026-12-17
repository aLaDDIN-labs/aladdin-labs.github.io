"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import MdBody from "./MdBody";
import { fetchPost, freshToken } from "../lib/supabase";

const fmt = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

// /news/post/?id=<uuid>  (a static site cannot have one page per post, so the id is read in the browser)
export default function NewsPost() {
  const [st, setSt] = useState({ s: "load" });
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    (async () => {
      try {
        const p = await fetchPost(id, await freshToken());
        if (!p) { setSt({ s: "none" }); return; }
        document.title = `${p.title} | ALADDIN Lab`;
        setSt({ s: "ok", p });
      } catch { setSt({ s: "err" }); }
    })();
  }, []);
  const p = st.p;
  return (
    <article className="container np">
      <p className="np-back"><Link href="/news/">← All news</Link></p>
      {st.s === "load" && <p className="muted">Loading…</p>}
      {st.s === "none" && <p className="muted">This post was not found. It may have been unpublished.</p>}
      {st.s === "err" && <p className="muted">The post could not be loaded. Please try again later.</p>}
      {st.s === "ok" && (
        <>
          <div className="news-meta"><time dateTime={p.post_date}>{fmt(p.post_date)}</time>{p.tag && <span className="chip-tag">{p.tag}</span>}{!p.published && <span className="chip-tag">Draft</span>}</div>
          <h1 className="np-title">{p.title}</h1>
          {p.summary && <p className="np-lede">{p.summary}</p>}
          {p.cover_url && <img className="np-cover" src={p.cover_url} alt="" />}
          <MdBody text={p.body} />
          {p.link && <p className="np-link"><a className="btn btn-ghost" href={p.link} target="_blank" rel="noreferrer noopener">Related link ↗</a></p>}
          {p.author && <p className="np-by muted">{p.author}</p>}
        </>
      )}
    </article>
  );
}

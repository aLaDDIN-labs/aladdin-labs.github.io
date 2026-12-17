"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fetchPosts } from "../lib/supabase";

const fmt = (d) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

// Items from data/news.yaml (built into the page) plus posts written on the site (Supabase), newest first.
// mode "home": compact list of the latest `limit` items. mode "page": all items grouped by year.
export default function NewsFeed({ items, mode = "page", limit }) {
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    let live = true;
    fetchPosts(mode === "home" ? limit : undefined)
      .then((r) => { if (live) setPosts(r.map((p) => ({ id: p.id, date: p.post_date, tag: p.tag, title: p.title, summary: p.summary, link: p.link, cover: p.cover_url, detail: p.has_body }))); })
      .catch(() => { /* offline or paused: the built-in items still show */ });
    return () => { live = false; };
  }, [mode, limit]);

  const all = useMemo(() => {
    const a = [...items, ...posts].sort((x, y) => String(y.date).localeCompare(String(x.date)));
    return limit ? a.slice(0, limit) : a;
  }, [items, posts, limit]);

  const title = (n) => {
    if (n.id && n.detail) return <Link href={`/news/post/?id=${n.id}`}>{n.title}</Link>;
    if (n.link) return <a href={n.link} target="_blank" rel="noreferrer">{n.title}</a>;
    return n.title;
  };

  const card = (n, i) => (
    <li key={n.id || i} className="news-card">
      <div className="news-meta">
        <time dateTime={n.date}>{mode === "home" ? n.date : fmt(n.date)}</time>
        {n.tag && <span className="chip-tag">{n.tag}</span>}
      </div>
      {mode === "home" ? <h3 className="news-title">{title(n)}</h3> : <h3 className="h3">{title(n)}</h3>}
      {mode !== "home" && n.summary && <p className="muted">{n.summary}</p>}
      {mode !== "home" && n.id && n.detail && <Link className="news-more" href={`/news/post/?id=${n.id}`}>Read more →</Link>}
    </li>
  );

  if (mode === "home") return <ul className="news-cards compact">{all.map(card)}</ul>;

  const years = [...new Set(all.map((n) => String(n.date).slice(0, 4)))];
  return (
    <>
      {years.map((y) => (
        <section key={y} className="news-year">
          <h2 className="eyebrow">{y}</h2>
          <ul className="news-cards">{all.filter((n) => String(n.date).startsWith(y)).map(card)}</ul>
        </section>
      ))}
      {all.length === 0 && <p className="muted">No news yet.</p>}
    </>
  );
}

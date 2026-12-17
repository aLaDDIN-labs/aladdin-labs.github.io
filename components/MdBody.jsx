// Small, safe Markdown renderer for news posts (React elements only, nothing is injected as HTML).
// Supports: # / ## / ### headings, paragraphs, **bold**, *italic*, `code`, [text](url), ![alt](url),
// - bullet and 1. numbered lists, > quotes, --- rules and ``` code blocks.
import { Fragment } from "react";

const okUrl = (u) => /^(https?:\/\/|mailto:|\/|#)/i.test(u);
const okImg = (u) => /^https?:\/\//i.test(u);

function inline(text, key) {
  const out = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|`([^`]+)`|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[2] != null) out.push(<strong key={k}>{inline(m[2], k)}</strong>);
    else if (m[3] != null) out.push(<em key={k}>{inline(m[3], k)}</em>);
    else if (m[4] != null) out.push(<code key={k}>{m[4]}</code>);
    else if (m[6] != null) out.push(okImg(m[6]) ? <img key={k} src={m[6]} alt={m[5]} loading="lazy" /> : m[0]);
    else if (m[8] != null) {
      out.push(okUrl(m[8]) ? <a key={k} href={m[8]} target={m[8].startsWith("http") ? "_blank" : undefined} rel="noreferrer noopener">{inline(m[7], k)}</a> : m[0]);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const lines = (t, key) => t.split("\n").map((ln, i, a) => <Fragment key={`${key}-${i}`}>{inline(ln, `${key}-${i}`)}{i < a.length - 1 && <br />}</Fragment>);

export default function MdBody({ text }) {
  const src = String(text || "").replace(/\r\n?/g, "\n");
  const blocks = [];
  const raw = src.split("\n");
  let i = 0;
  while (i < raw.length) {
    const ln = raw[i];
    if (!ln.trim()) { i++; continue; }
    if (/^```/.test(ln)) {
      const code = []; i++;
      while (i < raw.length && !/^```/.test(raw[i])) code.push(raw[i++]);
      i++;
      blocks.push(<pre key={blocks.length}><code>{code.join("\n")}</code></pre>);
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(ln);
    if (h) { const Tag = `h${h[1].length + 1}`; blocks.push(<Tag key={blocks.length}>{inline(h[2], `h${blocks.length}`)}</Tag>); i++; continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(ln)) { blocks.push(<hr key={blocks.length} />); i++; continue; }
    if (/^>\s?/.test(ln)) {
      const q = [];
      while (i < raw.length && /^>\s?/.test(raw[i])) q.push(raw[i++].replace(/^>\s?/, ""));
      blocks.push(<blockquote key={blocks.length}>{lines(q.join("\n"), `q${blocks.length}`)}</blockquote>);
      continue;
    }
    if (/^\s*[-*]\s+/.test(ln) || /^\s*\d+[.)]\s+/.test(ln)) {
      const ordered = /^\s*\d+[.)]\s+/.test(ln), items = [];
      while (i < raw.length && (ordered ? /^\s*\d+[.)]\s+/.test(raw[i]) : /^\s*[-*]\s+/.test(raw[i]))) items.push(raw[i++].replace(ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/, ""));
      const L = ordered ? "ol" : "ul";
      blocks.push(<L key={blocks.length}>{items.map((t, j) => <li key={j}>{inline(t, `l${blocks.length}-${j}`)}</li>)}</L>);
      continue;
    }
    const para = [];
    while (i < raw.length && raw[i].trim() && !/^(```|#{1,3}\s|>\s?|\s*[-*]\s+|\s*\d+[.)]\s+|-{3,}\s*$)/.test(raw[i])) para.push(raw[i++]);
    if (!para.length) { para.push(raw[i++]); }
    const only = /^!\[[^\]]*\]\([^)\s]+\)$/.test(para.join("\n").trim());
    blocks.push(only ? <figure key={blocks.length}>{inline(para.join("").trim(), `f${blocks.length}`)}</figure> : <p key={blocks.length}>{lines(para.join("\n"), `p${blocks.length}`)}</p>);
  }
  return <div className="md-body">{blocks}</div>;
}

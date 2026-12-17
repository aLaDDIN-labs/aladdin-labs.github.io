import { SITE_URL } from "../lib/seo";

export const dynamic = "force-static";

const PAGES = ["", "research", "philosophy", "team", "publications", "tools", "news", "outreach", "join", "contact"];

export default function sitemap() {
  const now = new Date();
  return PAGES.map((p) => ({
    url: `${SITE_URL}/${p ? `${p}/` : ""}`,
    lastModified: now,
    changeFrequency: p === "news" || p === "publications" ? "weekly" : "monthly",
    priority: p === "" ? 1 : 0.7,
  }));
}

import PageBanner from "../../components/PageBanner";
import NewsFeed from "../../components/NewsFeed";
import Link from "next/link";
import { getNews } from "../../lib/data";

export const metadata = { title: "News" };

export default function News() {
  const items = getNews().map((n) => ({
    date: String(n.date), tag: n.tag || "", title: n.title?.en ?? n.title ?? "", summary: n.summary?.en ?? n.summary ?? "", link: n.link || "",
  }));
  return (
    <>
      <PageBanner src="/images/banners/news.webp" alt="Illustration of lab news and media" eyebrow="News" light="The latest from" wordmark focus="-50%" />
      <div className="container news-page">
        <NewsFeed items={items} mode="page" />
        <p className="news-admin"><Link href="/news/write/">Lab members: write a post</Link></p>
      </div>
    </>
  );
}

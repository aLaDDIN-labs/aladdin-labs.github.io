import PageBanner from "../../components/PageBanner";
import NewsFeed from "../../components/NewsFeed";
import Link from "next/link";
import { getNews } from "../../lib/data";

export const metadata = { title: "News", description: "News from the ALADDIN Lab: papers, awards, talks and lab updates." };

export default function News() {
  const items = getNews().map((n) => ({
    date: String(n.date), tag: n.tag || "", title: n.title?.en ?? n.title ?? "", summary: n.summary?.en ?? n.summary ?? "", link: n.link || "",
  }));
  return (
    <>
      <PageBanner src="/images/banners/news.webp" alt="Illustration of lab news and media" eyebrow="News" light="The latest from" wordmark focus="-50%" />
      <div className="container news-page">
        <p className="admin-top"><Link href="/news/write/">Lab members: write a post</Link></p>
        <NewsFeed items={items} mode="page" />
      </div>
    </>
  );
}

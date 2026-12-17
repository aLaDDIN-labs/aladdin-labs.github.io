import NewsWriter from "../../../components/NewsWriter";

export const metadata = { title: "Write a news post", robots: { index: false, follow: false } };

export default function Page() {
  return <NewsWriter />;
}

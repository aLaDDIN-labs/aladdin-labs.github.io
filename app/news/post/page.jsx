import NewsPost from "../../../components/NewsPost";

export const metadata = { title: "News", robots: { index: false, follow: true } };

export default function Page() {
  return <NewsPost />;
}

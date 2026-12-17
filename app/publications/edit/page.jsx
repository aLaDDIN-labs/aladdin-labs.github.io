import PubEditor from "../../../components/PubEditor";
import { getSite } from "../../../lib/data";

export const metadata = { title: "Edit publications", robots: { index: false, follow: false } };

export default function Page() {
  const site = getSite();
  return <PubEditor topics={site.topics.map((t) => ({ id: t.id, abbr: t.abbr, en: t.en }))} orcid={site.contact?.orcid ?? ""} />;
}

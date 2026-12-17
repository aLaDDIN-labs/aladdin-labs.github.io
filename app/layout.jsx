import "./globals.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import SmoothScroll from "../components/SmoothScroll";
import { getSite } from "../lib/data";
import { SITE_URL, SEO_DESCRIPTION, SEO_KEYWORDS } from "../lib/seo";

const site = getSite();

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${site.name} | Structural Biology-based Drug Discovery · 알라딘 연구실`, template: `%s · ${site.name}` },
  description: SEO_DESCRIPTION,
  keywords: SEO_KEYWORDS,
  authors: [{ name: "Doyoun Kim (김도연)" }],
  alternates: { canonical: "./" },
  openGraph: { title: `${site.name} | 알라딘 연구실`, description: SEO_DESCRIPTION, type: "website", siteName: site.name, locale: "en_US", alternateLocale: ["ko_KR"] },
  twitter: { card: "summary_large_image" },
};

// Structured data: tells search engines who the lab and the PI are, including the Korean names.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ResearchOrganization",
      "@id": `${SITE_URL}/#lab`,
      name: site.name,
      alternateName: ["알라딘 연구실", "aLaDDIN", "A Lab for Drug Discovery in Neurological Disorders", "신경질환 신약개발 연구실"],
      url: `${SITE_URL}/`,
      description: SEO_DESCRIPTION,
      parentOrganization: { "@type": "Organization", name: "Korea Research Institute of Chemical Technology (KRICT)", alternateName: "한국화학연구원" },
      knowsAbout: ["structural biology", "구조생물학", "drug discovery", "신약개발", "molecular glue", "분자접착제", "targeted protein degradation", "GPCR", "neurological disorders"],
      ...(site.contact?.orcid ? { sameAs: [`https://orcid.org/${site.contact.orcid}`] } : {}),
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#pi`,
      name: "Doyoun Kim",
      alternateName: ["김도연", "Kim D", "김도연 박사"],
      jobTitle: "Principal Investigator",
      worksFor: { "@id": `${SITE_URL}/#lab` },
      affiliation: [
        { "@type": "Organization", name: "Korea Research Institute of Chemical Technology (KRICT)", alternateName: "한국화학연구원" },
        { "@type": "CollegeOrUniversity", name: "University of Science and Technology (UST)", alternateName: "과학기술연합대학원대학교" },
        { "@type": "CollegeOrUniversity", name: "Sungkyunkwan University School of Pharmacy", alternateName: "성균관대학교 약학대학" },
      ],
      knowsAbout: ["structural biology", "구조생물학", "drug discovery", "신약개발", "molecular glue", "분자접착제"],
      ...(site.contact?.orcid ? { sameAs: [`https://orcid.org/${site.contact.orcid}`] } : {}),
      url: `${SITE_URL}/team/`,
    },
  ],
};

export const viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600;700&display=swap"
        />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SmoothScroll />
        <Header name={site.name} />
        <main id="main">{children}</main>
        <Footer site={site} />
      </body>
    </html>
  );
}

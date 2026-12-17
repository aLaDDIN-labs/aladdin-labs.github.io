// Public address of the site (used for the sitemap, canonical links and structured data).
// Change it here if the site moves to its own domain, or set NEXT_PUBLIC_SITE_URL at build time.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://aladdin-labs.github.io").replace(/\/$/, "");

export const SEO_DESCRIPTION =
  "ALADDIN Lab (알라딘 연구실) at KRICT, led by Doyoun Kim (김도연). Structural biology-based drug discovery (구조생물학 기반 신약개발), molecular glue (분자접착제) degraders and GPCR therapeutics for neurological disorders.";

export const SEO_KEYWORDS = [
  "ALADDIN Lab", "알라딘 연구실", "aLaDDIN", "알라딘",
  "Doyoun Kim", "김도연", "김도연 박사", "한국화학연구원", "KRICT",
  "structural biology", "구조생물학", "drug discovery", "신약개발", "구조 기반 신약개발",
  "molecular glue", "Molecular Glue", "분자접착제", "targeted protein degradation", "표적단백질분해",
  "GPCR", "neurological disorders", "신경질환",
];

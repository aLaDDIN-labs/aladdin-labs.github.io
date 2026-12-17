// Pure helpers (no fs): turn one stored publication record into what the page shows.
// Used at build time (lib/data.js) and in the browser (live refresh from the database).

export function pubConfig(site, selJournals) {
  return {
    topics: (site.topics ?? []).map((t) => ({ id: t.id, keywords: t.keywords })),
    marks: site.author_marks ?? [],
    pi: site.pi_name ?? "Kim D",
    selJournals: selJournals ?? [],
  };
}

export const normDoi = (doi) => (doi || "").toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim();

export function makeDeriver(cfg) {
  const rules = cfg.topics.map((t) => ({ id: t.id, re: new RegExp(t.keywords, "i") }));
  const markRules = cfg.marks.map((r) => ({
    journal: r.journal ? new RegExp(r.journal, "i") : null,
    title: r.title ? new RegExp(r.title, "i") : null,
    year: r.year ? Number(r.year) : null,
    mark: r.mark,
    pos: r.pos,
  }));
  const selRules = cfg.selJournals.map((r) => new RegExp(r, "i"));
  const piRe = new RegExp(`^(?:${cfg.pi})$`, "i");

  return (p) => {
    const doi = normDoi(p.doi);
    const journal = (p.journal ?? "").trim();
    const text = `${p.title} ${p.journal}`;
    const topics = new Set(p.tags ?? []);
    for (const r of rules) if (r.re.test(text)) topics.add(r.id);
    const rule = markRules.find((r) =>
      (!r.journal || r.journal.test(journal)) &&
      (!r.title || r.title.test(p.title ?? "")) &&
      (!r.year || r.year === Number(p.year)));
    const mark = p.mark ?? rule?.mark ?? "";
    const piPos = Number(p.pos ?? rule?.pos ?? 1) || 1;
    const names = String(p.authors ?? "").split(",").map((a) => a.trim().replace(/[*#]+$/, ""));
    let hit = 0, piIdx = -1;
    names.forEach((n, i) => { if (piIdx < 0 && piRe.test(n) && ++hit === piPos) piIdx = i; });
    const corr = mark.includes("*"), cofirst = mark.includes("#");
    const role = corr ? "corresponding" : cofirst ? "co-first" : piIdx === 0 ? "first" : "co-author";
    const selected = p.selected ?? selRules.some((r) => r.test(journal));
    return {
      role,
      lead: role !== "co-author",
      mark,
      piPos,
      title: p.title,
      authors: p.authors ?? "",
      journal: p.journal ?? "",
      year: Number(p.year) || 0,
      type: p.type ?? "journal",
      status: p.status ?? "",
      doi,
      url: p.url || (doi ? `https://doi.org/${doi}` : ""),
      figure: p.figure ?? "",
      selected: selected === true,
      topics: [...topics],
      homeOrder: Number(p.home_order) || 0,
    };
  };
}

export function derivePubs(records, cfg) {
  const d = makeDeriver(cfg);
  const out = records.filter((r) => (r.state ?? "published") === "published").map(d);
  out.sort((a, b) => b.year - a.year || a.title.localeCompare(b.title));
  return out;
}

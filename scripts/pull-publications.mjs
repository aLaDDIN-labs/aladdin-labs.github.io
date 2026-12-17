// Pulls published papers and patents from Supabase into data/publications-db.json and data/patents-db.json
// (snapshots used when the site is built). Runs automatically before `npm run build`.
// If the database cannot be reached, the existing snapshots are kept and the build goes on.
// An empty patents table is accepted (all patents removed); an empty papers table is treated as an error.
import fs from "node:fs";
import path from "node:path";

const URL = "https://rmjlsjqctogrdnnmyini.supabase.co";
const KEY = "sb_publishable_dVwij-CjDqySdL9hBKuXRA_wPtiO-Gy"; // public key; access is limited by RLS
const JOBS = [
  { table: "publications", file: "publications-db.json", order: "year.desc,title.asc", allowEmpty: false,
    cols: "title,authors,journal,year,type,status,doi,url,mark,pos,tags,selected,home_order,figure,state" },
  { table: "patents", file: "patents-db.json", order: "year.desc,title.asc", allowEmpty: true,
    cols: "title,inventors,country,number,application,registration,status,year,url,state" },
];

for (const j of JOBS) {
  try {
    const r = await fetch(`${URL}/rest/v1/${j.table}?select=${j.cols}&state=eq.published&order=${j.order}`, {
      headers: { apikey: KEY },
      signal: AbortSignal.timeout(20000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const rows = await r.json();
    if (!Array.isArray(rows) || (!j.allowEmpty && rows.length === 0)) throw new Error("no rows returned");
    fs.writeFileSync(path.join(process.cwd(), "data", j.file), JSON.stringify(rows, null, 1) + "\n");
    console.log(`${j.table}: ${rows.length} records pulled from the database`);
  } catch (e) {
    console.warn(`${j.table}: database not reachable (${e.message}); keeping data/${j.file}`);
  }
}

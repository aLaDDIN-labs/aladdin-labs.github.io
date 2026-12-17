// Pulls published papers from the Supabase `publications` table into data/publications-db.json
// (a snapshot used when the site is built). Runs automatically before `npm run build`.
// If the database cannot be reached or returns nothing, the existing snapshot is kept and the build goes on.
import fs from "node:fs";
import path from "node:path";

const URL = "https://rmjlsjqctogrdnnmyini.supabase.co";
const KEY = "sb_publishable_dVwij-CjDqySdL9hBKuXRA_wPtiO-Gy"; // public key; access is limited by RLS
const COLS = "title,authors,journal,year,type,status,doi,url,mark,pos,tags,selected,home_order,figure,state";
const out = path.join(process.cwd(), "data", "publications-db.json");

try {
  const r = await fetch(`${URL}/rest/v1/publications?select=${COLS}&state=eq.published&order=year.desc,title.asc`, {
    headers: { apikey: KEY },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("no rows returned");
  fs.writeFileSync(out, JSON.stringify(rows, null, 1) + "\n");
  console.log(`publications: ${rows.length} records pulled from the database`);
} catch (e) {
  console.warn(`publications: database not reachable (${e.message}); keeping data/publications-db.json`);
}

"use client";
import { useEffect, useState } from "react";
import { freshToken, isAdmin, loadSession, sendLink, sessionFromHash, signOut, verifyCode } from "../lib/supabase";

// Sign-in (email code, same accounts as the lab hub) + lab-admin check.
// children: ({ email }) => node, rendered only for a signed-in lab admin.
export default function AdminGate({ children }) {
  const [sess, setSess] = useState(null);
  const [ok, setOk] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [cred, setCred] = useState({ email: "", code: "" });

  const check = async () => {
    const t = await freshToken();
    if (!t) { setSess(null); return; }
    setOk(await isAdmin(t));
  };
  useEffect(() => {
    (async () => {
      try {
        const s = (await sessionFromHash()) || loadSession();
        if (s) { setSess({ email: s.email }); await check(); }
      } catch (e) { setErr(String(e.message || e)); }
    })();
  }, []);

  const sendCode = async (e) => {
    e?.preventDefault(); setErr(""); setMsg("");
    if (!cred.email.trim()) { setErr("Enter your email first."); return; }
    setBusy(true);
    try { await sendLink(cred.email.trim()); setSent(true); setMsg("A code was sent to your email. Enter it below."); }
    catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };
  const login = async (e) => {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    try { const s = await verifyCode(cred.email.trim(), cred.code.trim()); setSess({ email: s.email || cred.email.trim() }); await check(); }
    catch (x) { setErr(String(x.message || x)); }
    setBusy(false);
  };
  const out = () => { signOut(); setSess(null); setOk(null); setSent(false); setCred({ email: cred.email, code: "" }); };

  return (
    <>
      {!sess && (
        <form className="pv-card nw-login" onSubmit={sent ? login : sendCode}>
          <p className="pv-lbl">Lab sign-in</p>
          <p className="pv-small" style={{ margin: 0 }}>Use the same email as the lab hub. A sign-in code is sent to it. Only lab admins can edit.</p>
          <label className="pp-fld"><span>Email</span><input className="pp-in" type="email" autoComplete="email" value={cred.email} onChange={(e) => setCred({ ...cred, email: e.target.value })} required /></label>
          {sent && <label className="pp-fld"><span>Code from the email</span><input className="pp-in" inputMode="numeric" autoComplete="one-time-code" value={cred.code} onChange={(e) => setCred({ ...cred, code: e.target.value })} autoFocus /></label>}
          <div className="pv-row">
            {sent
              ? <><button className="pv-btn pv-primary" type="submit" disabled={busy || !cred.code.trim()}>{busy ? "Checking…" : "Sign in"}</button>
                  <button className="pv-chip" type="button" onClick={sendCode} disabled={busy}>Send a new code</button></>
              : <button className="pv-btn pv-primary" type="submit" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>}
          </div>
        </form>
      )}
      {err && <p className="pv-err" role="alert">{err}</p>}
      {msg && !sess && <p className="nw-ok" role="status">{msg}</p>}
      {sess && <p className="pv-small nw-who">Signed in as {sess.email} · <button className="nw-linkbtn" onClick={out}>Sign out</button></p>}
      {sess && ok === false && <p className="pv-err" role="alert">This account is not a lab admin, so it cannot edit. Ask the PI to set your role to admin in the hub.</p>}
      {sess && ok && children({ email: sess.email })}
    </>
  );
}

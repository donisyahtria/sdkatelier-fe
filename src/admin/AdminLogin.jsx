import { useState } from "react";

export default function AdminLogin({ auth }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [retrying, setRetrying] = useState(false);
  const checking = auth.status === "checking";
  const unavailable = auth.status === "error";
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try { await auth.login(email.trim(), password); }
    catch (failure) { setError(failure.message); }
    finally { setPassword(""); }
  };
  return (
    <main className="admin-login">
      <a href="/" className="admin-login-brand">SDK<span>Atelier</span></a>
      <section>
        <span className="admin-kicker">STUDIO MANAGER</span>
        <h1>Selamat datang<br />di ruang kerja Anda.</h1>
        <p>Masuk untuk mengelola proyek dan cerita studio.</p>
        {checking ? (
          <p className="admin-session-status" role="status">Memeriksa sesi Anda…</p>
        ) : unavailable ? (
          <div className="admin-session-status">
            <p role="alert">{auth.message}</p>
            <button className="admin-button" disabled={retrying} onClick={async () => {
              setRetrying(true);
              try { await auth.check(); } finally { setRetrying(false); }
            }}>{retrying ? "Memeriksa…" : "Coba lagi"}</button>
          </div>
        ) : (
          <form className="admin-login-form" onSubmit={submit} aria-busy={auth.busy}>
            {(error || auth.message) && <p className="admin-login-error" role="alert">{error || auth.message}</p>}
            <label className="editor-field" htmlFor="admin-email">
              <span>Email</span>
              <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254}
                value={email} onChange={(event) => setEmail(event.target.value)} disabled={auth.busy} />
            </label>
            <div className="editor-field">
              <label htmlFor="admin-password">Password</label>
              <div className="admin-password-input">
                <input id="admin-password" name="password" type={showPassword ? "text" : "password"}
                  autoComplete="current-password" required maxLength={128} value={password}
                  onChange={(event) => setPassword(event.target.value)} disabled={auth.busy} />
                <button type="button" aria-controls="admin-password" aria-pressed={showPassword}
                  disabled={auth.busy} onClick={() => setShowPassword((value) => !value)}>
                  {showPassword ? "Sembunyikan" : "Lihat"}
                </button>
              </div>
            </div>
            <button type="submit" className="admin-button primary" disabled={auth.busy}>
              {auth.busy ? "Memproses…" : "Masuk"}<span aria-hidden="true">→</span>
            </button>
          </form>
        )}
        <a href="/">← Lihat website</a>
      </section>
      <span className="admin-login-footer">SDK ATELIER · SPACES WITH SOUL.</span>
    </main>
  );
}

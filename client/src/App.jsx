import React, { useEffect, useState } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return body;
}

function Icon({ name, size = 20 }) {
  const paths = {
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v3" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    logout: <><path d="M10 17l5-5-5-5" /><path d="M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  };
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

function AuthForm({ mode, onModeChange, onAuthenticated }) {
  const isRegister = mode === "register";
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { user } = await request(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      onAuthenticated(user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function update(field) {
    return (event) => setValues((current) => ({ ...current, [field]: event.target.value }));
  }

  return (
    <section className="auth-card" aria-labelledby="form-title">
      <div className="card-icon"><Icon name={isRegister ? "user" : "lock"} size={22} /></div>
      <div className="card-heading">
        <p className="eyebrow">{isRegister ? "GET STARTED" : "WELCOME BACK"}</p>
        <h2 id="form-title">{isRegister ? "Create your account" : "Sign in to your account"}</h2>
        <p className="muted">{isRegister ? "A more secure space starts here." : "Your workspace is just a step away."}</p>
      </div>
      <form onSubmit={handleSubmit} className="auth-form">
        {isRegister && (
          <label className="field">
            <span>Full name</span>
            <div className="input-wrap"><Icon name="user" size={18} /><input autoComplete="name" value={values.name} onChange={update("name")} placeholder="Alex Morgan" minLength="2" maxLength="80" required /></div>
          </label>
        )}
        <label className="field">
          <span>Email address</span>
          <div className="input-wrap"><Icon name="mail" size={18} /><input type="email" autoComplete="email" value={values.email} onChange={update("email")} placeholder="you@example.com" maxLength="254" required /></div>
        </label>
        <label className="field">
          <span>Password</span>
          <div className="input-wrap"><Icon name="lock" size={18} /><input type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={values.password} onChange={update("password")} placeholder="At least 8 characters" minLength="8" maxLength="72" required /></div>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          {!busy && <Icon name="arrow" size={18} />}
        </button>
      </form>
      <p className="switch-mode">
        {isRegister ? "Already have an account?" : "New to Northstar?"}{" "}
        <button type="button" onClick={() => { setError(""); onModeChange(isRegister ? "login" : "register"); }}>
          {isRegister ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}

function Dashboard({ user, onLogout, onOpenAdmin }) {
  const joined = new Intl.DateTimeFormat(undefined, { month: "long", day: "numeric", year: "numeric" }).format(new Date(user.createdAt));
  return (
    <section className="dashboard-card">
      <div className="welcome-row">
        <div>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h2>Welcome, {user.name.split(" ")[0]}.</h2>
          <p className="muted">You’re signed in and all set.</p>
        </div>
        <div className="avatar" aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</div>
      </div>
      <div className="account-details">
        <div className="detail-row"><span className="detail-icon"><Icon name="user" size={18} /></span><div><span className="detail-label">Full name</span><strong>{user.name}</strong></div></div>
        <div className="detail-row"><span className="detail-icon"><Icon name="mail" size={18} /></span><div><span className="detail-label">Email address</span><strong>{user.email}</strong></div></div>
        <div className="detail-row"><span className="detail-icon"><Icon name="shield" size={18} /></span><div><span className="detail-label">Access level</span><strong className="role-text">{user.role}</strong></div></div>
        <div className="detail-row"><span className="detail-icon"><Icon name="lock" size={18} /></span><div><span className="detail-label">Member since</span><strong>{joined}</strong></div></div>
      </div>
      {user.role === "admin" && <button className="secondary-button admin-entry-button" type="button" onClick={onOpenAdmin}>Open admin panel</button>}
      <button className="secondary-button" type="button" onClick={onLogout}><Icon name="logout" size={18} /> Log out</button>
    </section>
  );
}

function AdminPanel({ onBack }) {
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [pages, setPages] = useState(0);
  const [roles, setRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const params = new URLSearchParams({ page: String(page) });
    if (activeSearch) params.set("q", activeSearch);

    request(`/api/admin/users?${params}`)
      .then((result) => {
        if (!active) return;
        setUsers(result.users);
        setPages(result.pages);
        setRoles({});
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [activeSearch, page]);

  function submitSearch(event) {
    event.preventDefault();
    setNotice("");
    setPage(1);
    setActiveSearch(search.trim());
  }

  async function saveRole(user) {
    const role = roles[user.id] ?? user.role;
    if (role === user.role) return;

    setSavingId(user.id);
    setError("");
    setNotice("");
    try {
      const { user: updatedUser } = await request(`/api/admin/users/${user.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      });
      setUsers((current) => current.map((item) => item.id === updatedUser.id ? updatedUser : item));
      setNotice(`Updated ${updatedUser.name}'s role.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId("");
    }
  }

  return (
    <section className="admin-panel-card">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h2>User management</h2>
          <p className="muted">Search accounts and manage access roles.</p>
        </div>
        <button className="secondary-button admin-back-button" type="button" onClick={onBack}>Back to account</button>
      </div>
      <form className="admin-search-form" onSubmit={submitSearch}>
        <label className="field" htmlFor="user-search">
          <span>Search by name or email</span>
          <input id="user-search" className="admin-search-input" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} />
        </label>
        <button className="primary-button admin-search-button" type="submit">Search</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      {loading ? (
        <div className="loading-card admin-loading" role="status">Loading users<span className="loader" /></div>
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th><th>Action</th></tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(user.createdAt))}</td>
                    <td>
                      <select
                        className="role-select"
                        aria-label={`Role for ${user.name}`}
                        value={roles[user.id] ?? user.role}
                        onChange={(event) => setRoles((current) => ({ ...current, [user.id]: event.target.value }))}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td><button className="role-save-button" type="button" disabled={Boolean(savingId) || (roles[user.id] ?? user.role) === user.role} onClick={() => saveRole(user)}>{savingId === user.id ? "Saving…" : "Save"}</button></td>
                  </tr>
                ))}
                {users.length === 0 && <tr><td className="admin-empty" colSpan="5">No users found.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="admin-pagination">
            <span>{users.length} shown · {pages} page{pages === 1 ? "" : "s"}</span>
            <div>
              <button className="secondary-button" type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
              <span>Page {page} of {Math.max(pages, 1)}</span>
              <button className="secondary-button" type="button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    request("/api/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error) => {
        setUser(null);
        if (error.status !== 401) setSessionError(error.message);
      })
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    setNotice("");
    try {
      await request("/api/auth/logout", { method: "POST" });
      setUser(null);
      setAdminPanelOpen(false);
      setMode("login");
      setNotice("You’ve been safely logged out.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Northstar home"><span className="brand-mark">N</span><span>northstar<span className="brand-dot">.</span></span></a>
        <div className="secure-label"><Icon name="shield" size={16} /><span>Secure account access</span></div>
      </header>
      <div className="content-grid">
        <section className="intro">
          <div className="intro-badge"><span className="status-dot" /> YOUR SPACE, SECURED</div>
          <h1>A clearer way<br />to <span>move forward.</span></h1>
          <p>One secure sign-in for the things that matter. Your account, your information, always in your hands.</p>
          <div className="trust-note"><span className="trust-icon"><Icon name="lock" size={17} /></span><span>Protected with encrypted credentials<br />and secure sessions.</span></div>
          <div className="decorative-orbit orbit-one" /><div className="decorative-orbit orbit-two" />
        </section>
        <div className="form-column">
          {loading ? <div className="loading-card" role="status">Checking your session<span className="loader" /></div> : sessionError ? <div className="loading-card session-error" role="alert">{sessionError}</div> : user ? adminPanelOpen && user.role === "admin" ? <AdminPanel onBack={() => setAdminPanelOpen(false)} /> : <Dashboard user={user} onLogout={logout} onOpenAdmin={() => setAdminPanelOpen(true)} /> : <AuthForm mode={mode} onModeChange={setMode} onAuthenticated={(authenticatedUser) => { setNotice(""); setUser(authenticatedUser); setAdminPanelOpen(false); }} />}
          {notice && <p className="notice" role="status">{notice}</p>}
        </div>
      </div>
      <footer className="footer"><span>© {new Date().getFullYear()} Northstar</span><span><span className="footer-dot" /> Your data stays yours</span></footer>
    </main>
  );
}

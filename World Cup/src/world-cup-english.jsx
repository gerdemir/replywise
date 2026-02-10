/**
 * World Cup 2026 AI Fan Guide
 * ============================
 * Frontend — React (JSX)
 * Connects to: FastAPI backend (worldcup2026-backend)
 *
 * 🔧 SETUP:
 *   Local:   API_BASE_URL = "http://localhost:8000"
 *   Railway: API_BASE_URL = "https://your-app.up.railway.app"
 */

import { useState, useEffect, useCallback } from "react";

const API_BASE_URL = "http://localhost:8000";

// ── Design Tokens ─────────────────────────────────────────────────────────────
const C = {
  bg:       "#0a0e1a",
  surface:  "#131824",
  surfaceL: "#1a2234",
  primary:  "#00d9ff",
  secondary:"#7c3aed",
  accent:   "#00ff88",
  success:  "#10b981",
  warning:  "#f59e0b",
  error:    "#ef4444",
  text:     "#ffffff",
  muted:    "#94a3b8",
  border:   "#2d3748",
};

// ── API Helper ────────────────────────────────────────────────────────────────
const api = {
  token: null,
  setToken(t) { this.token = t; },

  async request(path, options = {}) {
    const headers = { "Content-Type": "application/json" };
    if (this.token) headers["Authorization"] = `Bearer ${this.token}`;
    const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      const detail = err.detail;
      const message = Array.isArray(detail)
        ? detail.map(e => e.msg || e.message || JSON.stringify(e)).join(", ")
        : (typeof detail === "string" ? detail : res.statusText);
      throw new Error(message);
    }
    return res.json();
  },

  get:   (path)        => api.request(path),
  post:  (path, body)  => api.request(path, { method: "POST",  body: JSON.stringify(body) }),
  patch: (path, body)  => api.request(path, { method: "PATCH", body: JSON.stringify(body) }),
};

// ── Reusable UI ───────────────────────────────────────────────────────────────
const Card = ({ children, style = {}, glow = false }) => (
  <div style={{
    background: C.surface, borderRadius: 16, padding: 20,
    border: `1px solid ${glow ? C.primary + "60" : C.border}`,
    boxShadow: glow ? `0 0 20px ${C.primary}20` : "none",
    ...style,
  }}>
    {children}
  </div>
);

const Tag = ({ label, color = C.primary }) => (
  <span style={{
    background: color + "20", color, border: `1px solid ${color}40`,
    borderRadius: 6, padding: "3px 10px", fontSize: 12, fontWeight: 700,
  }}>
    {label}
  </span>
);

const Spinner = () => (
  <div style={{
    width: 32, height: 32,
    border: `3px solid ${C.border}`,
    borderTop: `3px solid ${C.primary}`,
    borderRadius: "50%",
    animation: "spin 0.7s linear infinite",
    margin: "0 auto",
  }} />
);

const ProbBar = ({ home, draw, away, homeLabel, awayLabel }) => (
  <div>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
      <span style={{ fontSize: 11, color: "#60a5fa", fontWeight: 700 }}>{homeLabel} {home}%</span>
      <span style={{ fontSize: 11, color: C.muted,   fontWeight: 600 }}>DRAW {draw}%</span>
      <span style={{ fontSize: 11, color: C.accent,  fontWeight: 700 }}>{awayLabel} {away}%</span>
    </div>
    <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", gap: 2 }}>
      <div style={{ flex: home, background: "linear-gradient(90deg,#3b82f6,#60a5fa)" }} />
      <div style={{ flex: draw, background: "#4b5563" }} />
      <div style={{ flex: away, background: `linear-gradient(90deg,${C.accent},#34d399)` }} />
    </div>
  </div>
);

// ── AUTH SCREEN ───────────────────────────────────────────────────────────────
const AuthScreen = ({ onLogin }) => {
  const [mode, setMode]   = useState("login");
  const [form, setForm]   = useState({ username: "", email: "", password: "", favorite_team: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError(""); setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/register";
      const payload  = mode === "login"
        ? { email: form.email, password: form.password }
        : { username: form.username, email: form.email, password: form.password, favorite_team: form.favorite_team || null };

      const data = await api.post(endpoint, payload);
      api.setToken(data.access_token);
      localStorage.setItem("wc26_token",   data.access_token);
      localStorage.setItem("wc26_refresh", data.refresh_token);
      const user = await api.get("/auth/me");
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (placeholder, key, type = "text") => (
    <input
      type={type} placeholder={placeholder} value={form[key]}
      onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
      onKeyDown={e => e.key === "Enter" && handleSubmit()}
      style={{
        width: "100%", padding: "13px 16px", borderRadius: 10,
        border: `1px solid ${C.border}`, background: C.surfaceL,
        color: C.text, fontSize: 14, outline: "none", boxSizing: "border-box",
      }}
    />
  );

  return (
    <div style={{
      minHeight: "100vh", background: C.bg,
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }}>
      <Card style={{ width: "100%", maxWidth: 420 }} glow>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>⚽</div>
          <div style={{
            fontSize: 24, fontWeight: 800,
            background: `linear-gradient(135deg, ${C.primary}, ${C.accent})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            World Cup 2026
          </div>
          <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>AI Fan Guide</div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", background: C.surfaceL, borderRadius: 10, padding: 4, marginBottom: 24 }}>
          {[["login", "🔑 Sign In"], ["register", "🆕 Create Account"]].map(([m, label]) => (
            <button key={m} onClick={() => setMode(m)} style={{
              flex: 1, padding: "10px 0", borderRadius: 8, border: "none", cursor: "pointer",
              background: mode === m ? `linear-gradient(135deg,${C.primary},${C.secondary})` : "transparent",
              color: C.text, fontWeight: 700, fontSize: 13, transition: "all 0.2s",
            }}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {mode === "register" && field("Username (letters, numbers, _ only)", "username")}
          {field("Email address", "email", "email")}
          {field("Password (min. 8 characters)", "password", "password")}
          {mode === "register" && field("Favourite team (optional)", "favorite_team")}

          {error && (
            <div style={{
              background: C.error + "20", border: `1px solid ${C.error}40`,
              borderRadius: 8, padding: "10px 14px", color: C.error, fontSize: 13,
            }}>
              ⚠️ {error}
            </div>
          )}

          <button onClick={handleSubmit} disabled={loading} style={{
            padding: "14px 0", borderRadius: 10, border: "none",
            cursor: loading ? "not-allowed" : "pointer",
            background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
            color: C.text, fontWeight: 800, fontSize: 15, marginTop: 4,
            opacity: loading ? 0.7 : 1, transition: "all 0.2s",
          }}>
            {loading ? "Connecting..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </div>

        <a href={`${API_BASE_URL}/auth/google`} style={{
          display: "block", textAlign: "center", marginTop: 16, padding: "12px 0",
          borderRadius: 10, border: `1px solid ${C.border}`, color: C.muted,
          fontSize: 13, textDecoration: "none", fontWeight: 600,
        }}>
          🔗 Continue with Google
        </a>
      </Card>
    </div>
  );
};

// ── MATCH CARD ────────────────────────────────────────────────────────────────
const MatchCard = ({ match }) => {
  const [expanded, setExpanded]   = useState(false);
  const [analysis, setAnalysis]   = useState(match.ai_prediction || null);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [outcome, setOutcome]     = useState("home_win");
  const [hs, setHs]               = useState(1);
  const [as_, setAs]              = useState(0);

  const loadAnalysis = async () => {
    if (analysis) return;
    setLoading(true);
    try {
      const d = await api.get(`/predictions/matches/${match.id || match._id}`);
      setAnalysis(d.ai_prediction);
    } finally { setLoading(false); }
  };

  const submitPrediction = async () => {
    const matchId = match.id || match._id;
    if (!matchId) return alert("Match ID not found");
    setLoading(true);
    try {
      await api.post("/predictions/my-predictions", {
        match_id: matchId,
        predicted_outcome: outcome,
        predicted_home_score: parseInt(hs),
        predicted_away_score: parseInt(as_),
      });
      setSubmitted(true);
    } catch (e) { alert("Error: " + e.message); }
    finally { setLoading(false); }
  };

  const kickoff = match.kickoff ? new Date(match.kickoff) : null;
  const ai = analysis;

  return (
    <Card style={{ marginBottom: 12, cursor: "pointer", transition: "all 0.2s" }}
      onClick={() => { setExpanded(!expanded); loadAnalysis(); }}
    >
      {/* Group badge */}
      {match.group && (
        <div style={{ marginBottom: 12 }}>
          <Tag label={`Group ${match.group}`} color={C.secondary} />
        </div>
      )}

      {/* Teams row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 40 }}>{match.home_flag || "🏳️"}</div>
          <div style={{ fontWeight: 700, fontSize: 15, color: C.text, marginTop: 6 }}>{match.home_team}</div>
        </div>

        <div style={{ textAlign: "center", padding: "0 8px" }}>
          {kickoff && (
            <>
              <div style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>KICK OFF</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: C.text }}>
                {kickoff.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </div>
              <div style={{ fontSize: 11, color: C.muted }}>
                {kickoff.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </div>
            </>
          )}
          <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{match.stadium}</div>
        </div>

        <div style={{ flex: 1, textAlign: "center" }}>
          <div style={{ fontSize: 40 }}>{match.away_flag || "🏳️"}</div>
          <div style={{ fontWeight: 700, fontSize: 15, color: C.text, marginTop: 6 }}>{match.away_team}</div>
        </div>
      </div>

      {/* Probability bar */}
      {ai ? (
        <ProbBar
          home={ai.home_win_prob} draw={ai.draw_prob} away={ai.away_win_prob}
          homeLabel={match.home_team?.slice(0, 3).toUpperCase()}
          awayLabel={match.away_team?.slice(0, 3).toUpperCase()}
        />
      ) : (
        <div style={{ textAlign: "center", color: C.muted, fontSize: 12 }}>
          Tap to load AI analysis →
        </div>
      )}

      {/* Expanded details */}
      {expanded && (
        <div style={{ marginTop: 18, paddingTop: 18, borderTop: `1px solid ${C.border}` }}
          onClick={e => e.stopPropagation()}>

          {loading ? <div style={{ padding: 16 }}><Spinner /></div> : ai && (
            <>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, marginBottom: 8, letterSpacing: 0.5 }}>
                  🧠 AI INSIGHTS
                </div>
                <div style={{ background: C.surfaceL, borderRadius: 10, padding: 14, fontSize: 13, color: C.text, lineHeight: 1.7 }}>
                  {ai.key_factors?.map((f, i) => <div key={i}>• {f}</div>)}
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
                <div style={{ flex: 1, background: C.surfaceL, borderRadius: 10, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>PREDICTED SCORE</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: C.primary, marginTop: 4 }}>
                    {ai.predicted_home_score?.toFixed(1)} — {ai.predicted_away_score?.toFixed(1)}
                  </div>
                </div>
                <div style={{ flex: 1, background: C.surfaceL, borderRadius: 10, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>AI CONFIDENCE</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: C.accent, marginTop: 4 }}>
                    {ai.confidence?.toFixed(0)}%
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Prediction form */}
          {!submitted ? (
            <div style={{ background: C.surfaceL, borderRadius: 12, padding: 14 }}>
              <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12 }}>
                🎯 SUBMIT YOUR PREDICTION
              </div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {[
                  ["home_win",  `${match.home_team?.slice(0, 3)} Win`],
                  ["draw",      "Draw"],
                  ["away_win",  `${match.away_team?.slice(0, 3)} Win`],
                ].map(([o, label]) => (
                  <button key={o} onClick={() => setOutcome(o)} style={{
                    flex: 1, padding: "9px 4px", borderRadius: 8, border: "none", cursor: "pointer",
                    background: outcome === o ? C.primary : C.surface,
                    color: outcome === o ? "#000" : C.muted,
                    fontWeight: 700, fontSize: 11, transition: "all 0.2s",
                  }}>
                    {label}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
                <input type="number" min={0} max={20} value={hs} onChange={e => setHs(e.target.value)}
                  style={{ width: "40%", padding: 10, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontSize: 22, fontWeight: 800, textAlign: "center" }}
                />
                <span style={{ color: C.muted, fontSize: 20, fontWeight: 800 }}>—</span>
                <input type="number" min={0} max={20} value={as_} onChange={e => setAs(e.target.value)}
                  style={{ width: "40%", padding: 10, borderRadius: 8, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontSize: 22, fontWeight: 800, textAlign: "center" }}
                />
              </div>
              <button onClick={submitPrediction} disabled={loading} style={{
                width: "100%", padding: 13, borderRadius: 10, border: "none", cursor: "pointer",
                background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
                color: C.text, fontWeight: 800, fontSize: 14, opacity: loading ? 0.6 : 1,
              }}>
                {loading ? "Saving..." : "Submit Prediction (+10 pts)"}
              </button>
            </div>
          ) : (
            <div style={{
              background: C.success + "20", border: `1px solid ${C.success}40`,
              borderRadius: 10, padding: 14, textAlign: "center", color: C.success, fontWeight: 700,
            }}>
              ✅ Prediction saved! Points will be awarded after the match.
            </div>
          )}
        </div>
      )}
    </Card>
  );
};

// ── HOME TAB ──────────────────────────────────────────────────────────────────
const HomeTab = ({ user }) => {
  const [matches, setMatches]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [simResult, setSimResult]   = useState(null);
  const [simLoading, setSimLoading] = useState(false);

  useEffect(() => {
    api.get("/predictions/matches?limit=3")
      .then(d => setMatches(d.matches || []))
      .catch(() => setMatches([]))
      .finally(() => setLoading(false));
  }, []);

  const runSim = async () => {
    setSimLoading(true);
    try {
      const r = await api.post("/predictions/simulate", { simulations: 10000, include_upsets: true });
      setSimResult(r);
    } catch (e) { alert("Simulation error: " + e.message); }
    finally { setSimLoading(false); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* Welcome */}
      <Card glow>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: C.muted, fontSize: 13, marginBottom: 4 }}>Welcome back,</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: C.text }}>{user.username}</div>
            {user.favorite_team && (
              <div style={{ color: C.primary, fontSize: 13, marginTop: 4 }}>❤️ {user.favorite_team}</div>
            )}
          </div>
          <div style={{
            width: 56, height: 56, borderRadius: 14, fontSize: 28,
            background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>⚽</div>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
          {[
            { label: "POINTS",      value: user.points || 0,            color: C.primary },
            { label: "PREDICTIONS", value: user.total_predictions || 0, color: C.accent },
            { label: "RANK",        value: user.rank ? `#${user.rank}` : "—", color: C.warning },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, background: C.surfaceL, borderRadius: 10, padding: "12px 0", textAlign: "center" }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 10, color: C.muted, fontWeight: 700, letterSpacing: 1 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Upcoming matches */}
      <div>
        <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12, letterSpacing: 1 }}>
          📅 UPCOMING MATCHES
        </div>
        {loading
          ? <div style={{ padding: 20, textAlign: "center" }}><Spinner /></div>
          : matches.length === 0
            ? <Card><div style={{ color: C.muted, textAlign: "center", fontSize: 13 }}>
                No matches yet — run the seed script first!
              </div></Card>
            : matches.map((m, i) => <MatchCard key={i} match={m} />)
        }
      </div>

      {/* Tournament Simulator */}
      <Card glow style={{ cursor: "pointer" }} onClick={!simLoading ? runSim : undefined}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{
            width: 52, height: 52, borderRadius: 13, flexShrink: 0, fontSize: 26,
            background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>🎮</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: C.text }}>Tournament Simulator</div>
            <div style={{ color: C.muted, fontSize: 12 }}>
              {simLoading ? "Running 10,000 Monte Carlo simulations..." : "Run 10,000+ AI simulations"}
            </div>
          </div>
          {simLoading ? <Spinner /> : <span style={{ color: C.muted, fontSize: 22 }}>→</span>}
        </div>

        {simResult && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12 }}>
              🏆 CHAMPIONSHIP PROBABILITY — {simResult.simulations_run?.toLocaleString()} simulations
            </div>
            {simResult.team_results?.slice(0, 6).map((t, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 10, marginBottom: 8,
                padding: "8px 10px", background: C.surfaceL, borderRadius: 8,
              }}>
                <div style={{ fontSize: 20 }}>{t.flag}</div>
                <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: C.text }}>{t.team}</div>
                <div style={{ width: "40%", height: 4, background: C.border, borderRadius: 2 }}>
                  <div style={{
                    width: `${Math.min(100, t.champion_prob * 5)}%`, height: "100%",
                    background: `linear-gradient(90deg,${C.primary},${C.accent})`, borderRadius: 2,
                  }} />
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: C.primary, minWidth: 50, textAlign: "right" }}>
                  {t.champion_prob}%
                </div>
              </div>
            ))}
            {simResult.most_likely_final && (
              <div style={{
                marginTop: 12, padding: "10px 14px",
                background: C.primary + "15", border: `1px solid ${C.primary}30`,
                borderRadius: 8, fontSize: 13, color: C.text, fontWeight: 600, textAlign: "center",
              }}>
                🎯 Most likely final: <strong>{simResult.most_likely_final.home}</strong> vs <strong>{simResult.most_likely_final.away}</strong>
                {" — "}Predicted champion: <strong style={{ color: C.accent }}>{simResult.most_likely_final.predicted_champion}</strong>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Badges */}
      {user.badges?.length > 0 && (
        <Card>
          <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12, letterSpacing: 1 }}>
            🎖️ YOUR BADGES
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {user.badges.map((b, i) => <Tag key={i} label={b} />)}
          </div>
        </Card>
      )}
    </div>
  );
};

// ── PREDICT TAB ───────────────────────────────────────────────────────────────
const PredictTab = () => {
  const [teams, setTeams]           = useState([]);
  const [home, setHome]             = useState("Brazil");
  const [away, setAway]             = useState("Argentina");
  const [result, setResult]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [matches, setMatches]       = useState([]);
  const [matchLoading, setMatchLoading] = useState(true);

  useEffect(() => {
    api.get("/predictions/teams").then(d => setTeams(d.teams || []));
    api.get("/predictions/matches?limit=30")
      .then(d => setMatches(d.matches || []))
      .finally(() => setMatchLoading(false));
  }, []);

  const predict = async () => {
    setLoading(true); setResult(null);
    try {
      const d = await api.get(`/predictions/quick-predict?home=${encodeURIComponent(home)}&away=${encodeURIComponent(away)}`);
      setResult(d);
    } catch (e) { alert(e.message); }
    finally { setLoading(false); }
  };

  const teamNames = teams.map(t => t.name);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      <Card glow>
        <div style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 16 }}>⚡ INSTANT AI PREDICTION</div>
        <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
          <select value={home} onChange={e => setHome(e.target.value)} style={{
            flex: 1, padding: "12px 10px", borderRadius: 10, border: `1px solid ${C.border}`,
            background: C.surfaceL, color: C.text, fontSize: 14, cursor: "pointer",
          }}>
            {teamNames.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <span style={{ color: C.muted, fontWeight: 800, fontSize: 18, padding: "12px 4px" }}>vs</span>
          <select value={away} onChange={e => setAway(e.target.value)} style={{
            flex: 1, padding: "12px 10px", borderRadius: 10, border: `1px solid ${C.border}`,
            background: C.surfaceL, color: C.text, fontSize: 14, cursor: "pointer",
          }}>
            {teamNames.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <button onClick={predict} disabled={loading || home === away} style={{
          width: "100%", padding: 14, borderRadius: 10, border: "none",
          cursor: loading || home === away ? "not-allowed" : "pointer",
          background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
          color: C.text, fontWeight: 800, fontSize: 15,
          opacity: loading || home === away ? 0.6 : 1,
        }}>
          {loading ? "AI Analysing..." : "🧠 Analyse Match"}
        </button>

        {result && (
          <div style={{ marginTop: 20 }}>
            <ProbBar
              home={result.prediction?.home_win_prob} draw={result.prediction?.draw_prob} away={result.prediction?.away_win_prob}
              homeLabel={home.slice(0, 3).toUpperCase()} awayLabel={away.slice(0, 3).toUpperCase()}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              {[
                { label: `${home} Elo`, value: result.home_team?.elo, color: C.primary },
                { label: "Confidence",  value: `${result.prediction?.confidence?.toFixed(0)}%`, color: C.accent },
                { label: `${away} Elo`, value: result.away_team?.elo, color: C.warning },
              ].map(s => (
                <div key={s.label} style={{ flex: 1, background: C.surfaceL, borderRadius: 10, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>{s.label.toUpperCase()}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: s.color, marginTop: 4 }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12, background: C.surfaceL, borderRadius: 10, padding: 12, fontSize: 13, color: C.text, lineHeight: 1.6 }}>
              {result.prediction?.key_factors?.map((f, i) => <div key={i}>• {f}</div>)}
            </div>
          </div>
        )}
      </Card>

      <div>
        <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12, letterSpacing: 1 }}>
          📋 ALL SCHEDULED MATCHES
        </div>
        {matchLoading
          ? <div style={{ padding: 20, textAlign: "center" }}><Spinner /></div>
          : matches.length === 0
            ? <Card><div style={{ color: C.muted, textAlign: "center", fontSize: 13 }}>
                No matches found. Run <code style={{ color: C.primary }}>python seed_matches.py</code> in your backend folder.
              </div></Card>
            : matches.map((m, i) => <MatchCard key={i} match={m} />)
        }
      </div>
    </div>
  );
};

// ── CITIES TAB ────────────────────────────────────────────────────────────────
const CitiesTab = () => {
  const [cities, setCities]     = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail]     = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    api.get("/cities/").then(d => setCities(d.cities || [])).finally(() => setLoading(false));
  }, []);

  const loadDetail = async (cityName) => {
    if (selected === cityName) { setSelected(null); setDetail(null); return; }
    setSelected(cityName);
    const d = await api.get(`/cities/${encodeURIComponent(cityName)}`);
    setDetail(d);
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><Spinner /></div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: C.text }}>🌎 Host Cities Guide</div>

      {cities.map((c, i) => (
        <Card key={i} style={{ cursor: "pointer" }} onClick={() => loadDetail(c.city)} glow={selected === c.city}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.text }}>{c.flag} {c.city}</div>
              <div style={{ color: C.muted, fontSize: 13, marginTop: 4 }}>{c.stadium_name}</div>
            </div>
            <Tag label={`${c.total_matches} Matches`} color={C.primary} />
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            {[
              { label: "CAPACITY", value: c.capacity?.toLocaleString(), color: C.text },
              { label: "SAFETY",   value: c.safety_level === "high" ? "✅ High" : "⚠️ Medium", color: c.safety_level === "high" ? C.success : C.warning },
              { label: "WEATHER",  value: c.weather?.temperature_celsius ? `${c.weather.temperature_celsius}°C` : "—", color: C.text },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, background: C.surfaceL, borderRadius: 8, padding: 10, textAlign: "center" }}>
                <div style={{ fontSize: 10, color: C.muted, fontWeight: 700 }}>{s.label}</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: s.color, marginTop: 4 }}>{s.value}</div>
              </div>
            ))}
          </div>

          {selected === c.city && detail && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.border}` }}
              onClick={e => e.stopPropagation()}>

              {detail.ai_travel_tip && (
                <div style={{ background: C.primary + "15", borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 13, color: C.text, lineHeight: 1.6 }}>
                  🤖 <strong>AI Travel Tip:</strong> {detail.ai_travel_tip}
                </div>
              )}

              {detail.transport_options?.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, marginBottom: 8 }}>🚇 TRANSPORT OPTIONS</div>
                  {detail.transport_options.map((t, ti) => (
                    <div key={ti} style={{ background: C.surfaceL, borderRadius: 8, padding: 10, marginBottom: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: C.text }}>{t.name}</div>
                      <div style={{ color: C.muted, fontSize: 12 }}>{t.description}</div>
                      <div style={{ color: C.accent, fontSize: 12, marginTop: 4 }}>
                        💰 {t.cost_estimate} {t.journey_time_mins && `· ⏱ ${t.journey_time_mins} min`}
                      </div>
                      {t.tip && <div style={{ color: C.warning, fontSize: 11, marginTop: 3 }}>💡 {t.tip}</div>}
                    </div>
                  ))}
                </div>
              )}

              {detail.fan_zones?.length > 0 && (
                <div>
                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, marginBottom: 8 }}>🎉 FAN ZONES</div>
                  {detail.fan_zones.map((fz, fi) => (
                    <div key={fi} style={{ background: C.surfaceL, borderRadius: 8, padding: 10 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: C.primary }}>{fz.name}</div>
                      <div style={{ color: C.muted, fontSize: 12 }}>{fz.address}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                        {fz.features?.map((f, ffi) => <Tag key={ffi} label={f} color={C.accent} />)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {detail.safety_tips?.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 700, marginBottom: 8 }}>🔒 SAFETY TIPS</div>
                  {detail.safety_tips.map((tip, ti) => (
                    <div key={ti} style={{ fontSize: 12, color: C.text, padding: "4px 0" }}>• {tip}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};

// ── LEADERBOARD TAB ───────────────────────────────────────────────────────────
const LeaderboardTab = ({ user }) => {
  const [board, setBoard]           = useState([]);
  const [myRank, setMyRank]         = useState(null);
  const [loading, setLoading]       = useState(true);
  const [leagueName, setLeagueName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [leagues, setLeagues]       = useState([]);

  useEffect(() => {
    Promise.all([
      api.get("/social/leaderboard?limit=20"),
      api.get("/social/leaderboard/my-rank"),
      api.get("/social/leagues/my-leagues"),
    ]).then(([lb, rank, lgs]) => {
      setBoard(lb.entries || []);
      setMyRank(rank);
      setLeagues(lgs.leagues || []);
    }).finally(() => setLoading(false));
  }, []);

  const createLeague = async () => {
    if (!leagueName.trim()) return;
    const r = await api.post("/social/leagues", { name: leagueName });
    alert(`✅ League created! Share your invite code: ${r.invite_code}`);
    setLeagueName("");
    api.get("/social/leagues/my-leagues").then(lgs => setLeagues(lgs.leagues || []));
  };

  const joinLeague = async () => {
    if (!inviteCode.trim()) return;
    await api.post("/social/leagues/join", { invite_code: inviteCode });
    alert("✅ Joined league successfully!");
    setInviteCode("");
    api.get("/social/leagues/my-leagues").then(lgs => setLeagues(lgs.leagues || []));
  };

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><Spinner /></div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {myRank && (
        <Card glow>
          <div style={{ fontSize: 12, color: C.muted, fontWeight: 700, marginBottom: 12, letterSpacing: 1 }}>
            📊 YOUR STATS
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            {[
              { label: "RANK",        value: myRank.rank ? `#${myRank.rank}` : "—", color: C.primary },
              { label: "POINTS",      value: myRank.points,                          color: C.accent },
              { label: "ACCURACY",    value: `${myRank.accuracy?.toFixed(0) || 0}%`, color: C.warning },
            ].map(s => (
              <div key={s.label} style={{ flex: 1, background: C.surfaceL, borderRadius: 10, padding: 12, textAlign: "center" }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 9, color: C.muted, fontWeight: 700, letterSpacing: 1 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <div style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 14 }}>🌍 Global Leaderboard</div>
        {board.map((e, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "12px 10px", marginBottom: 6, borderRadius: 10,
            background: e.user_id === user?.id ? C.primary + "15" : C.surfaceL,
            border: e.user_id === user?.id ? `1px solid ${C.primary}40` : "none",
          }}>
            <div style={{ fontSize: 20, minWidth: 28, textAlign: "center" }}>
              {i === 0 ? "👑" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${e.rank}`}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: C.text }}>
                {e.username} {e.user_id === user?.id && <span style={{ color: C.primary }}>(You)</span>}
              </div>
              <div style={{ fontSize: 11, color: C.muted }}>{e.predictions} predictions</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: C.primary }}>{e.points}</div>
              <div style={{ fontSize: 11, color: C.accent }}>{e.accuracy?.toFixed(0)}% acc</div>
            </div>
          </div>
        ))}
        {board.length === 0 && (
          <div style={{ color: C.muted, textAlign: "center", fontSize: 13 }}>
            No entries yet — make some predictions to appear here!
          </div>
        )}
      </Card>

      <Card>
        <div style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 14 }}>🏆 Private Leagues</div>

        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <input value={leagueName} onChange={e => setLeagueName(e.target.value)}
            placeholder="New league name..."
            onKeyDown={e => e.key === "Enter" && createLeague()}
            style={{ flex: 1, padding: "11px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surfaceL, color: C.text, fontSize: 13 }}
          />
          <button onClick={createLeague} style={{
            padding: "11px 18px", borderRadius: 10, border: "none", cursor: "pointer",
            background: `linear-gradient(135deg,${C.primary},${C.secondary})`,
            color: C.text, fontWeight: 700, fontSize: 13,
          }}>Create</button>
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <input value={inviteCode} onChange={e => setInviteCode(e.target.value)}
            placeholder="Join with invite code..."
            onKeyDown={e => e.key === "Enter" && joinLeague()}
            style={{ flex: 1, padding: "11px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surfaceL, color: C.text, fontSize: 13 }}
          />
          <button onClick={joinLeague} style={{
            padding: "11px 18px", borderRadius: 10, border: `1px solid ${C.accent}40`, cursor: "pointer",
            background: C.accent + "20", color: C.accent, fontWeight: 700, fontSize: 13,
          }}>Join</button>
        </div>

        {leagues.length === 0
          ? <div style={{ color: C.muted, fontSize: 13 }}>You haven't joined any leagues yet.</div>
          : leagues.map((l, i) => (
            <div key={i} style={{ background: C.surfaceL, borderRadius: 10, padding: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 700, color: C.text }}>{l.name}</div>
              <div style={{ fontSize: 12, color: C.muted, marginTop: 4 }}>
                {l.members} members {l.is_admin && "· You are admin"}
                {l.invite_code && <span style={{ color: C.primary }}> · Code: <strong>{l.invite_code}</strong></span>}
              </div>
            </div>
          ))
        }
      </Card>
    </div>
  );
};

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser]             = useState(null);
  const [tab, setTab]               = useState("home");
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("wc26_token");
    if (token) {
      api.setToken(token);
      api.get("/auth/me")
        .then(u => setUser(u))
        .catch(() => localStorage.removeItem("wc26_token"))
        .finally(() => setCheckingAuth(false));
    } else {
      setCheckingAuth(false);
    }
  }, []);

  const handleLogin  = useCallback((u) => setUser(u), []);
  const handleLogout = () => {
    api.setToken(null);
    localStorage.removeItem("wc26_token");
    localStorage.removeItem("wc26_refresh");
    setUser(null);
  };

  if (checkingAuth) return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 52, marginBottom: 20 }}>⚽</div>
        <Spinner />
      </div>
    </div>
  );

  if (!user) return <AuthScreen onLogin={handleLogin} />;

  const TABS = [
    { id: "home",        icon: "🏠", label: "Home" },
    { id: "predict",     icon: "🎯", label: "Predict" },
    { id: "cities",      icon: "🗺️", label: "Cities" },
    { id: "leaderboard", icon: "🏆", label: "Rankings" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` }}>

      {/* Top Header */}
      <div style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div>
          <div style={{
            fontSize: 16, fontWeight: 800,
            background: `linear-gradient(135deg,${C.primary},${C.accent})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          }}>
            World Cup 2026 ⚽
          </div>
          <div style={{ fontSize: 11, color: C.muted }}>AI Fan Guide</div>
        </div>
        <button onClick={handleLogout} style={{
          padding: "7px 14px", borderRadius: 8, border: `1px solid ${C.border}`,
          background: "transparent", color: C.muted, fontSize: 12, cursor: "pointer",
        }}>
          Sign Out
        </button>
      </div>

      {/* Page Content */}
      <div style={{ padding: "20px 16px 100px", maxWidth: 600, margin: "0 auto" }}>
        {tab === "home"        && <HomeTab user={user} />}
        {tab === "predict"     && <PredictTab />}
        {tab === "cities"      && <CitiesTab />}
        {tab === "leaderboard" && <LeaderboardTab user={user} />}
      </div>

      {/* Bottom Navigation */}
      <div style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        background: C.surface, borderTop: `1px solid ${C.border}`,
        display: "flex", padding: "10px 8px 20px", zIndex: 100,
      }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            flex: 1, background: "transparent", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "6px 0",
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20, transition: "all 0.2s",
              background: tab === t.id ? `linear-gradient(135deg,${C.primary},${C.secondary})` : "transparent",
              boxShadow: tab === t.id ? `0 4px 12px ${C.primary}40` : "none",
            }}>
              {t.icon}
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, color: tab === t.id ? C.primary : C.muted }}>
              {t.label}
            </div>
          </button>
        ))}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        select option { background: #1a2234; }
        input:focus { border-color: ${C.primary} !important; }
      `}</style>
    </div>
  );
}

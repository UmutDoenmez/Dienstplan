import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "./api";

export default function App() {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    apiFetch("/auth/me").then((r) => r.user && setUser(r.user));
  }, []);

  async function login() {
    const r = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    if (r.ok) {
      setUser(r.user);
      await refresh();
    }
  }

  async function logout() {
    await apiFetch("/auth/logout", { method: "POST" });
    setUser(null);
    setSlots([]);
  }

  async function refresh() {
    const r = await apiFetch("/slots");
    setSlots(r.slots || []);
  }

  useEffect(() => {
    if (user) refresh();
  }, [user]);

  const slotById = useMemo(() => {
    const m = new Map();
    for (const s of slots) m.set(Number(s.id), s);
    return m;
  }, [slots]);

  async function join(slotId) {
    await apiFetch(`/slots/${slotId}/join`, { method: "POST" });
    await refresh();
  }

  async function leave(slotId) {
    await apiFetch(`/slots/${slotId}/leave`, { method: "POST" });
    await refresh();
  }

  if (!user) {
    return (
      <div style={{ padding: 40, maxWidth: 360 }}>
        <h2>Login</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button onClick={login}>Login</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Dienstplan</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div>Role: {user.role}</div>
          <button onClick={logout}>Logout</button>
        </div>
      </div>

      <div
        style={{
          marginTop: 16,
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 12,
        }}
      >
        {slots.map((s) => {
          const members = Array.isArray(s.members) ? s.members : [];
          const meInSlot = members.some((m) => Number(m.user_id) === Number(user.userId));

          return (
            <div
              key={s.id}
              style={{
                border: "1px solid #333",
                borderRadius: 12,
                padding: 12,
                background: "#111827",
                color: "white",
                minHeight: 120,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div style={{ fontWeight: 700 }}>{s.name}</div>
                <div style={{ opacity: 0.8 }}>
                  {members.length}/{s.capacity}
                </div>
              </div>

              <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {members.length === 0 ? (
                  <span style={{ opacity: 0.6 }}>Leer</span>
                ) : (
                  members.map((m) => (
                    <span
                      key={m.user_id}
                      style={{
                        padding: "4px 8px",
                        borderRadius: 999,
                        background: "#374151",
                        fontSize: 12,
                      }}
                    >
                      {m.username}
                    </span>
                  ))
                )}
              </div>

              <div style={{ marginTop: 12 }}>
                {!meInSlot ? (
                  <button onClick={() => join(s.id)}>+ Dienst betreten</button>
                ) : (
                  <button onClick={() => leave(s.id)}>Dienst verlassen</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

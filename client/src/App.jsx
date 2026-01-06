import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "./api";

export default function App() {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [slots, setSlots] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    apiFetch("/auth/me").then((r) => {
      if (r.user) setUser(r.user);
    });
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
    setLogs([]);
  }

  async function refresh() {
    const s = await apiFetch("/slots");
    setSlots(s.slots || []);

    const l = await apiFetch("/logs?limit=20");
    setLogs(l.logs || []);
  }

  useEffect(() => {
    if (user) refresh();
  }, [user]);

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
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2>Dienstplan</h2>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div>Role: {user.role}</div>
          <button onClick={logout}>Logout</button>
        </div>
      </div>

      {/* Main layout */}
      <div
        style={{
          marginTop: 16,
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: 16,
        }}
      >
        {/* Slots */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 12,
          }}
        >
          {slots.map((s) => {
            const members = (Array.isArray(s.members) ? s.members : []).filter(
              (m) => m && m.user_id !== null
            );
            const meInSlot = members.some(
              (m) => Number(m.user_id) === Number(user.userId)
            );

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
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{s.name}</div>
                  <div style={{ opacity: 0.8 }}>
                    {members.length}/{s.capacity}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 10,
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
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
                    <button onClick={() => join(s.id)}>
                      + Dienst betreten
                    </button>
                  ) : (
                    <button onClick={() => leave(s.id)}>
                      Dienst verlassen
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Log */}
  <div
    style={{
      border: "1px solid #333",
      borderRadius: 12,
      background: "#0b1220",
      color: "white",
      maxHeight: "70vh",
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
    }}
  >
    {/* Sticky Header */}
    <div
      style={{
        fontWeight: 700,
        padding: 12,
        position: "sticky",
        top: 0,
        zIndex: 10,
        background: "#0b1220",
        borderBottom: "1px solid #223",
      }}
    >
      Aktivitäts Log
    </div>

    {/* ⬇️ DAS ist der Wrapper ⬇️ */}
    <div
      style={{
        padding: 12,
        overflowY: "auto",
        display: "grid",
        gap: 8,
      }}
    >
      {logs.length === 0 ? (
        <div style={{ opacity: 0.7 }}>Keine Einträge</div>
      ) : (
        logs.map((x) => (
          <div
            key={x.id}
            style={{
              border: "1px solid #223",
              borderRadius: 10,
              padding: 8,
              background: "#0f172a",
              fontSize: 12,
            }}
          >
            <div style={{ opacity: 0.85 }}>
              {x.actor_username || "System"}: {x.action}
            </div>
            <div style={{ opacity: 0.65 }}>
              {x.slot_name ? `Slot: ${x.slot_name} ` : ""}
              {x.target_username ? `Ziel: ${x.target_username}` : ""}
            </div>
            <div style={{ opacity: 0.55 }}>
              {new Date(x.created_at).toLocaleString()}
            </div>
          </div>
        ))
      )}
    </div>
  </div>

      </div>
    </div>
  );
}

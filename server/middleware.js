export function requireAuth(req, res, next) {
  const raw = req.cookies?.session;
  if (!raw) return res.status(401).json({ error: "unauthorized" });

  try {
    const s = JSON.parse(raw);
    if (!s?.userId) return res.status(401).json({ error: "unauthorized" });
    req.session = s;
    next();
  } catch {
    return res.status(401).json({ error: "unauthorized" });
  }
}

export function requireRole(roles) {
  return (req, res, next) => {
    const role = req.session?.role;
    if (!role) return res.status(401).json({ error: "unauthorized" });
    if (!roles.includes(role)) return res.status(403).json({ error: "forbidden" });
    next();
  };
}

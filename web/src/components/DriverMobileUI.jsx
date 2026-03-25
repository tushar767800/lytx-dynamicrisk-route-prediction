import { useState } from "react";
import { C, statusLabel } from "../constants/theme";
import TileMap from "./TileMap";

export default function DriverMobileUI({ driver, driverId, sentAlerts, onClose, onAck }) {
  const [mobileView, setMobileView] = useState("alerts");
  const [acked, setAcked] = useState({});
  const pos = driver.path[driver.currentPos];
  const now = new Date();
  const timeStr = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
  const unread = sentAlerts.filter(a => !acked[a.id]).length;

  function handleAck(alertId) {
    setAcked(p => ({ ...p, [alertId]: new Date().toISOString() }));
    onAck(driverId, alertId);
  }

  return (
    <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 400, background: C.dBg, zIndex: 1000, display: "flex", flexDirection: "column", boxShadow: "-8px 0 40px rgba(0,0,0,0.6)", borderLeft: `1px solid ${C.dBorder}`, fontFamily: "'Segoe UI',system-ui,sans-serif", animation: "slideIn 0.3s ease" }}>
      <style>{`@keyframes slideIn{from{transform:translateX(100%)}to{transform:translateX(0)}}`}</style>

      {/* Phone status bar */}
      <div style={{ padding: "10px 20px 6px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{timeStr}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 10, color: "rgba(255,255,255,0.5)" }}>Driver App Preview</span>
          <div onClick={onClose} style={{ cursor: "pointer", width: 28, height: 28, borderRadius: "50%", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </div>
        </div>
      </div>

      {/* Driver header */}
      <div style={{ padding: "6px 16px 10px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
        <div style={{ width: 38, height: 38, borderRadius: "50%", background: "linear-gradient(135deg,#1565c0,#4c84ff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#fff", flexShrink: 0 }}>{driver.initials}</div>
        <div><div style={{ fontWeight: 700, fontSize: 14, color: "#fff" }}>{driver.name}</div><div style={{ fontSize: 11.5, color: C.dMuted, marginTop: 1 }}>{driverId} · {driver.vehicle}</div></div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.dGreen }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: C.dGreen, animation: "blink 1.4s infinite" }} />Live
          <style>{`@keyframes blink{0%,100%{opacity:1}50%{opacity:.25}}`}</style>
        </div>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflow: "auto" }}>
        {mobileView === "alerts" && (
          <div>
            <div style={{ padding: "14px 16px", display: "flex", alignItems: "center", gap: 10, borderBottom: `1px solid ${C.dBorder}` }}>
              <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.dAccent} strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>Risk Alerts</span>
              {unread > 0 && <span style={{ background: C.red, color: "#fff", borderRadius: 10, padding: "2px 8px", fontSize: 12, fontWeight: 700 }}>{unread}</span>}
            </div>
            <div style={{ padding: 12 }}>
              {sentAlerts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "50px 20px", color: C.dMuted }}>
                  <div style={{ fontSize: 48, marginBottom: 12, opacity: 0.4 }}>🔔</div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.6 }}>No alerts yet.<br /><span style={{ fontSize: 12, opacity: 0.6 }}>Your fleet manager will send risk alerts here.</span></div>
                </div>
              ) : (
                sentAlerts.map(a => {
                  const isAcked = acked[a.id];
                  const sevCls = a.severity === "high" || a.severity === "critical" ? "rgba(244,67,54,0.15)" : a.severity === "medium" ? "rgba(255,152,0,0.15)" : "rgba(76,132,255,0.12)";
                  const sevPill = a.severity === "high" || a.severity === "critical" ? { bg: "rgba(244,67,54,0.18)", color: "#f77" } : a.severity === "medium" ? { bg: "rgba(255,152,0,0.18)", color: "#ffb74d" } : { bg: "rgba(76,132,255,0.15)", color: C.dAccent };
                  return (
                    <div key={a.id} style={{ background: C.dCard, borderRadius: 12, padding: 14, marginBottom: 10, border: `1px solid ${C.dBorder}`, borderLeft: isAcked ? `3px solid ${C.dGreen}` : `3px solid ${C.red}`, opacity: isAcked ? 0.85 : 1 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 9 }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: sevCls, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{a.icon}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff", lineHeight: 1.3, marginBottom: 1 }}>{a.title}</div>
                          <div style={{ fontSize: 11, color: C.dMuted }}>Just now · 📍 {a.location}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: 12.5, color: C.dMuted, lineHeight: 1.52, marginBottom: 11 }}>{a.desc}</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: "uppercase", background: sevPill.bg, color: sevPill.color }}>{a.severity}</span>
                        {isAcked ? (
                          <span style={{ marginLeft: "auto", color: C.dGreen, fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                            <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            Acknowledged {new Date(isAcked).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        ) : (
                          <button onClick={() => handleAck(a.id)} style={{ marginLeft: "auto", background: C.dGreen, color: "#fff", border: "none", borderRadius: 20, padding: "7px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                            Acknowledge
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {mobileView === "map" && (
          <div style={{ position: "relative", flex: 1, height: "100%" }}>
            <TileMap center={{ lat: pos.lat, lng: pos.lng }} zoom={11} width={400} height={460} dark>
              {({ w2s }) => (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                    <polyline points={driver.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={C.dAccent} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
                  </svg>
                  {(() => { const sp = w2s(pos.lat, pos.lng); return <div style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)" }}><div style={{ width: 20, height: 20, borderRadius: "50%", background: C.dAccent, border: "3px solid rgba(76,132,255,0.2)", boxShadow: "0 0 20px rgba(76,132,255,0.4)" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: `2px dashed ${C.dAccent}44`, position: "absolute", top: -13, left: -13 }} /></div></div>; })()}
                </div>
              )}
            </TileMap>
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: C.dCore, borderTop: "1px solid rgba(255,255,255,0.08)", padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(0,184,132,0.15)", border: `2px solid ${C.dGreen}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width={16} height={16} viewBox="0 0 24 24" fill={C.dGreen}><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>
              </div>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff" }}>{driverId}</div><div style={{ fontSize: 11.5, color: C.dMuted, marginTop: 2 }}>{driver.from} → {driver.to}</div></div>
              <div style={{ textAlign: "right" }}><div style={{ fontSize: 22, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{driver.speed}</div><div style={{ fontSize: 10, color: C.dMuted }}>mph</div></div>
            </div>
          </div>
        )}

        {mobileView === "account" && (
          <div style={{ padding: 16 }}>
            <div style={{ textAlign: "center", padding: "20px 0 24px" }}>
              <div style={{ width: 72, height: 72, borderRadius: "50%", background: "linear-gradient(135deg,#1565c0,#4c84ff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 auto 10px" }}>{driver.initials}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#fff" }}>{driver.name}</div>
              <div style={{ fontSize: 12.5, color: C.dMuted, marginTop: 3 }}>{driverId} · Fleet Driver</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 16 }}>
              {[{ v: sentAlerts.length, l: "Total Alerts", c: C.dAccent }, { v: Object.keys(acked).length, l: "Acknowledged", c: C.dGreen }, { v: driver.speed, l: "mph", c: C.amber }].map(s => (
                <div key={s.l} style={{ background: C.dCard, borderRadius: 8, padding: 10, textAlign: "center", border: `1px solid ${C.dBorder}` }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.c, lineHeight: 1 }}>{s.v}</div>
                  <div style={{ fontSize: 10.5, color: C.dMuted, marginTop: 3 }}>{s.l}</div>
                </div>
              ))}
            </div>
            {[["🚗", "Current Route", `${driver.from} → ${driver.to}`], ["📍", "Status", `${statusLabel(driver.status)} · ${driver.speed} mph`], ["🔔", "Notifications", "Enabled"]].map(([ico, label, sub]) => (
              <div key={label} style={{ background: C.dCard, borderRadius: 10, border: `1px solid ${C.dBorder}`, padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, marginBottom: 8, cursor: "pointer" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(76,132,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{ico}</div>
                <div><div style={{ fontSize: 13.5, color: "#fff" }}>{label}</div><div style={{ fontSize: 11.5, color: C.dMuted, marginTop: 1 }}>{sub}</div></div>
                <span style={{ marginLeft: "auto", color: C.dMuted, fontSize: 18 }}>›</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ background: C.dBg, borderTop: `1px solid ${C.dBorder}`, display: "flex", padding: "8px 0 18px", flexShrink: 0 }}>
        {[["map", "Map", "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"], ["alerts", "Alerts", "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"], ["account", "Account", "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"]].map(([key, label, d]) => (
          <button key={key} onClick={() => setMobileView(key)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", padding: "4px 0", background: "none", border: "none", position: "relative" }}>
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={mobileView === key ? C.dAccent : C.dMuted} strokeWidth="2"><path d={d} /></svg>
            <span style={{ fontSize: 11, color: mobileView === key ? C.dAccent : C.dMuted }}>{label}</span>
            {key === "alerts" && unread > 0 && <span style={{ position: "absolute", top: 0, right: "calc(50% - 22px)", background: C.red, color: "#fff", borderRadius: 8, padding: "1px 5px", fontSize: 9, fontWeight: 700 }}>{unread}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useState } from "react";
import { C, sevColor, riskColor } from "../constants/theme";

export default function BroadcastModal({ onClose, drivers, onSend }) {
  const [msg, setMsg] = useState("");
  const [phase, setPhase] = useState("compose");
  const [sel, setSel] = useState(Object.keys(drivers));
  const [sevFilter, setSevFilter] = useState("all");
  const [alertSel, setAlertSel] = useState(() => {
    const init = {};
    Object.entries(drivers).forEach(([id, d]) => {
      init[id] = {};
      d.alerts.forEach(a => { init[id][a.id] = true; });
    });
    return init;
  });
  const [expandedDriver, setExpandedDriver] = useState(null);

  const toggleDriver = id => setSel(p => p.includes(id) ? p.filter(d => d !== id) : [...p, id]);
  const toggleAlert = (driverId, alertId) => setAlertSel(p => ({ ...p, [driverId]: { ...p[driverId], [alertId]: !p[driverId]?.[alertId] } }));
  const selectAllAlerts = (driverId) => setAlertSel(p => { const next = { ...p, [driverId]: {} }; drivers[driverId].alerts.forEach(a => { next[driverId][a.id] = true; }); return next; });
  const deselectAllAlerts = (driverId) => setAlertSel(p => ({ ...p, [driverId]: {} }));

  const filterBySev = (sev) => {
    setSevFilter(sev);
    const next = {};
    Object.entries(drivers).forEach(([id, d]) => {
      next[id] = {};
      d.alerts.forEach(a => {
        next[id][a.id] = sev === "all" ? true : a.severity === sev;
      });
    });
    setAlertSel(next);
    const driverIds = Object.entries(next).filter(([, alerts]) => Object.values(alerts).some(v => v)).map(([id]) => id);
    setSel(driverIds);
  };

  const totalSelectedAlerts = sel.reduce((acc, id) => acc + (drivers[id]?.alerts.filter(a => alertSel[id]?.[a.id]).length || 0), 0);

  function handleSend() {
    setPhase("sending");
    const selectedAlertMap = {};
    sel.forEach(id => {
      const picked = drivers[id].alerts.filter(a => alertSel[id]?.[a.id]);
      if (picked.length > 0) selectedAlertMap[id] = picked;
    });
    setTimeout(() => { setPhase("sent"); onSend(selectedAlertMap); }, 1500);
  }

  const sevColors = { all: C.blue, critical: C.red, high: C.orange, medium: C.amber, low: C.green };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 998, backdropFilter: "blur(4px)" }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 20, padding: 0, width: 620, maxHeight: "90vh", overflow: "hidden", boxShadow: "0 24px 80px rgba(0,0,0,0.5)", display: "flex", flexDirection: "column" }}>
        {phase === "sending" && (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 16, animation: "pulse 1s infinite" }}>📡</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Sending {totalSelectedAlerts} alert{totalSelectedAlerts !== 1 ? "s" : ""} to {sel.length} driver{sel.length !== 1 ? "s" : ""}...</div>
            <div style={{ fontSize: 12, color: C.textMuted, marginTop: 8 }}>Generating voice briefs and dispatching</div>
          </div>
        )}
        {phase === "sent" && (
          <div style={{ textAlign: "center", padding: "48px 20px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: C.green }}>Alerts Broadcast Successfully</div>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 8 }}>{totalSelectedAlerts} alerts sent to {sel.length} driver{sel.length !== 1 ? "s" : ""}</div>
            <div style={{ fontSize: 11, color: C.textDim, marginTop: 12 }}>Driver mobile view will open to show received alerts →</div>
            <button onClick={onClose} style={{ marginTop: 20, padding: "10px 32px", borderRadius: 10, border: "none", background: C.blue, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>View Driver App →</button>
          </div>
        )}
        {phase === "compose" && <>
          {/* Header */}
          <div style={{ padding: "24px 28px 0" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: C.blueBg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📡</div>
              <div style={{ flex: 1 }}><div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>Broadcast Alerts to Drivers</div><div style={{ fontSize: 11, color: C.textMuted }}>Select drivers and choose which alerts to send based on risk</div></div>
              <div onClick={onClose} style={{ cursor: "pointer", width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.textMuted} strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </div>
            </div>

            {/* Severity filter bar */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, marginBottom: 8, letterSpacing: 1.5, textTransform: "uppercase" }}>Filter by Risk Level</div>
              <div style={{ display: "flex", gap: 6 }}>
                {[["all", "All Alerts"], ["critical", "Critical"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]].map(([key, label]) => {
                  const isActive = sevFilter === key;
                  const col = sevColors[key];
                  const count = key === "all"
                    ? Object.values(drivers).reduce((a, d) => a + d.alerts.length, 0)
                    : Object.values(drivers).reduce((a, d) => a + d.alerts.filter(al => al.severity === key).length, 0);
                  return (
                    <div key={key} onClick={() => filterBySev(key)} style={{
                      padding: "6px 14px", borderRadius: 20, cursor: "pointer", fontSize: 11, fontWeight: 700,
                      background: isActive ? `${col}18` : "transparent",
                      border: `1px solid ${isActive ? col : C.border}`,
                      color: isActive ? col : C.textMuted,
                      userSelect: "none", display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s"
                    }}>
                      {key !== "all" && <span style={{ width: 7, height: 7, borderRadius: "50%", background: col }} />}
                      {label}
                      <span style={{ fontSize: 9, opacity: 0.7 }}>({count})</span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ height: 1, background: C.border }} />
          </div>

          {/* Scrollable driver + alert list */}
          <div style={{ flex: 1, overflow: "auto", padding: "12px 28px" }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, marginBottom: 10, letterSpacing: 1.5, textTransform: "uppercase" }}>Drivers & Alerts ({totalSelectedAlerts} selected)</div>

            {Object.entries(drivers).filter(([, d]) => d.alerts.length > 0).sort(([, a], [, b]) => b.riskScore - a.riskScore).map(([id, d]) => {
              const isDriverOn = sel.includes(id);
              const selectedCount = d.alerts.filter(a => alertSel[id]?.[a.id]).length;
              const isExpanded = expandedDriver === id;
              const dCol = riskColor(d.riskScore);

              return (
                <div key={id} style={{ background: isDriverOn ? C.surfaceAlt : C.bg, border: `1px solid ${isDriverOn ? C.border : C.borderLight}`, borderRadius: 12, marginBottom: 8, overflow: "hidden", transition: "all 0.15s" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
                    onClick={() => setExpandedDriver(isExpanded ? null : id)}>
                    <div onClick={e => { e.stopPropagation(); toggleDriver(id); }} style={{
                      width: 20, height: 20, borderRadius: 4, border: `2px solid ${isDriverOn ? C.blue : C.border}`,
                      background: isDriverOn ? C.blue : "transparent", display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", flexShrink: 0, transition: "all 0.15s"
                    }}>
                      {isDriverOn && <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                    </div>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: `${dCol}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, border: `1.5px solid ${dCol}`, flexShrink: 0 }}>🚛</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{d.name}</div>
                      <div style={{ fontSize: 10, color: C.textMuted }}>{id} · {d.from} → {d.to}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 10, color: C.textMuted }}>{selectedCount}/{d.alerts.length} alerts</span>
                      <div style={{ fontSize: 16, fontWeight: 800, color: dCol }}>{d.riskScore}</div>
                      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.textMuted} strokeWidth="2" style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}><path d="M6 9l6 6 6-6"/></svg>
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 14px 12px" }}>
                      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                        <span onClick={() => selectAllAlerts(id)} style={{ fontSize: 10, color: C.blue, cursor: "pointer", fontWeight: 600 }}>Select All</span>
                        <span style={{ color: C.textDim }}>·</span>
                        <span onClick={() => deselectAllAlerts(id)} style={{ fontSize: 10, color: C.textMuted, cursor: "pointer", fontWeight: 600 }}>Deselect All</span>
                      </div>

                      {d.alerts.sort((a, b) => ({ critical: 0, high: 1, medium: 2, low: 3 }[a.severity] - { critical: 0, high: 1, medium: 2, low: 3 }[b.severity])).map(a => {
                        const isOn = alertSel[id]?.[a.id];
                        const ac = sevColor(a.severity);
                        return (
                          <div key={a.id} onClick={() => toggleAlert(id, a.id)} style={{
                            display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 10px", marginBottom: 4,
                            borderRadius: 8, cursor: "pointer", border: `1px solid ${isOn ? ac + "30" : "transparent"}`,
                            background: isOn ? `${ac}08` : "transparent", transition: "all 0.12s"
                          }}>
                            <div style={{
                              width: 18, height: 18, borderRadius: 4, border: `2px solid ${isOn ? ac : C.border}`,
                              background: isOn ? ac : "transparent", display: "flex", alignItems: "center", justifyContent: "center",
                              flexShrink: 0, marginTop: 1, transition: "all 0.15s"
                            }}>
                              {isOn && <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                            </div>
                            <span style={{ fontSize: 16, flexShrink: 0 }}>{a.icon}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                                <span style={{ fontSize: 12, fontWeight: 700, color: isOn ? C.text : C.textDim }}>{a.title}</span>
                                <span style={{ fontSize: 8, fontWeight: 800, color: ac, background: `${ac}15`, padding: "2px 8px", borderRadius: 10, textTransform: "uppercase", letterSpacing: 0.3 }}>{a.severity}</span>
                              </div>
                              <div style={{ fontSize: 10, color: C.textMuted, lineHeight: 1.4 }}>{a.desc.slice(0, 100)}{a.desc.length > 100 ? "..." : ""}</div>
                              <div style={{ fontSize: 9, color: C.textDim, marginTop: 3 }}>📍 {a.location}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {Object.entries(drivers).filter(([, d]) => d.alerts.length === 0).map(([id, d]) => (
              <div key={id} style={{ background: C.bg, border: `1px solid ${C.borderLight}`, borderRadius: 12, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 10, opacity: 0.5 }}>
                <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${C.border}`, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: C.textDim }}>{d.name}</span>
                <span style={{ fontSize: 10, color: C.textDim, marginLeft: "auto" }}>No alerts</span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{ borderTop: `1px solid ${C.border}`, padding: "16px 28px 24px" }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, marginBottom: 8, letterSpacing: 1.5, textTransform: "uppercase" }}>Additional Message (optional)</div>
            <textarea value={msg} onChange={e => setMsg(e.target.value)} placeholder="Leave blank for AI-generated brief per driver..."
              style={{ width: "100%", minHeight: 60, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12, color: C.text, fontSize: 12, resize: "vertical", outline: "none", fontFamily: "inherit", lineHeight: 1.5 }} />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
              <div style={{ fontSize: 11, color: C.textMuted }}>
                <span style={{ fontWeight: 700, color: C.text }}>{totalSelectedAlerts}</span> alerts to <span style={{ fontWeight: 700, color: C.text }}>{sel.filter(id => drivers[id]?.alerts.filter(a => alertSel[id]?.[a.id]).length > 0).length}</span> drivers
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={onClose} style={{ padding: "10px 24px", borderRadius: 10, border: `1px solid ${C.border}`, background: "transparent", color: C.textMuted, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                <button onClick={handleSend} disabled={totalSelectedAlerts === 0} style={{ padding: "10px 28px", borderRadius: 10, border: "none", background: totalSelectedAlerts > 0 ? `linear-gradient(135deg, ${C.blue}, ${C.blueDark})` : C.border, color: "#fff", fontSize: 12, fontWeight: 700, cursor: totalSelectedAlerts > 0 ? "pointer" : "not-allowed", display: "flex", alignItems: "center", gap: 8, boxShadow: totalSelectedAlerts > 0 ? `0 4px 16px ${C.blue}30` : "none" }}>
                  <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg> Send {totalSelectedAlerts} Alert{totalSelectedAlerts !== 1 ? "s" : ""}
                </button>
              </div>
            </div>
          </div>
        </>}
      </div>
    </div>
  );
}

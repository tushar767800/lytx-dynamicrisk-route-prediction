import { useState, useEffect } from "react";
import { C, sevColor, riskColor } from "../constants/theme";
import { RISK_ZONES } from "../data/riskZones";
import TileMap from "./TileMap";
import VoiceBrief from "./VoiceBrief";

export default function DriverDetail({ driver, driverId, onBack, onAck, ackAnim, hasMobileOpen, onSendToDriver }) {
  const [detailAlertSel, setDetailAlertSel] = useState({});

  useEffect(() => {
    const init = {};
    driver.alerts.forEach(a => { init[a.id] = true; });
    setDetailAlertSel(init);
  }, [driverId]);

  const d = driver;
  const lats = d.path.map(p => p.lat), lngs = d.path.map(p => p.lng);
  const rc = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
  const rz = span > 6 ? 6 : span > 3 ? 7 : span > 1.5 ? 8 : 9;
  const rcol = riskColor(d.riskScore);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, color: C.text, fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
      {/* Header */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        <div onClick={onBack} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: C.blue, fontSize: 12, fontWeight: 600, padding: "6px 14px", borderRadius: 8, background: C.blueBg, border: `1px solid ${C.blueDark}33` }}>
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg> Fleet
        </div>
        <div style={{ width: 1, height: 28, background: C.border }} />
        <div style={{ flex: 1 }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 16, fontWeight: 700 }}>{d.name}</span><span style={{ fontSize: 11, color: C.textMuted, background: C.bg, padding: "2px 8px", borderRadius: 4 }}>{driverId}</span></div><div style={{ fontSize: 11, color: C.textMuted, marginTop: 3 }}>{d.from} → {d.to} • ETA {d.eta}</div></div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ textAlign: "center" }}><div style={{ fontSize: 28, fontWeight: 800, color: rcol, lineHeight: 1 }}>{d.riskScore}</div><div style={{ fontSize: 8, color: C.textDim, letterSpacing: 1.5, marginTop: 2 }}>RISK</div></div>
          <div style={{ padding: "8px 16px", borderRadius: 10, fontSize: 11, fontWeight: 700, background: d.ack ? C.greenBg : C.redBg, color: d.ack ? C.green : C.red }}>{d.ack ? "✓ ACK" : "⏳ PENDING"}</div>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Map + Voice Brief column */}
        <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column", overflow: "auto" }}>
          <TileMap center={rc} zoom={rz} width={hasMobileOpen ? 580 : 780} height={370}>
            {({ w2s, zoom }) => (
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                {RISK_ZONES.map(z => { const sp = w2s(z.lat, z.lng); const r = Math.max(20, zoom * 5); const zc = z.severity === "critical" ? C.red : z.severity === "high" ? C.orange : C.amber; if (sp.x < -100 || sp.x > 900 || sp.y < -100 || sp.y > 500) return null; return <div key={z.id} style={{ position: "absolute", left: sp.x - r, top: sp.y - r, width: r * 2, height: r * 2 }}><div style={{ width: "100%", height: "100%", borderRadius: "50%", background: `${zc}20`, border: `2px dashed ${zc}60`, animation: "pulse 3s infinite" }} /><div style={{ position: "absolute", top: -20, left: "50%", transform: "translateX(-50%)", fontSize: 10, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${zc}cc`, padding: "2px 8px", borderRadius: 4, textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}>{z.label}</div></div>; })}
                <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                  <polyline points={d.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points={d.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="#8ab4f8" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} strokeDasharray={d.status === "pre_trip" ? "8 5" : "none"} />
                  <polyline points={d.path.slice(0, d.currentPos + 1).map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={rcol} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {d.alerts.map(a => { const pt = d.path[a.atPoint]; if (!pt) return null; const sp = w2s(pt.lat, pt.lng); const ac = sevColor(a.severity); return <div key={a.id} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)", zIndex: 10 }}><div style={{ width: 40, height: 40, borderRadius: "50%", background: `${ac}30`, display: "flex", alignItems: "center", justifyContent: "center", border: `2.5px solid ${ac}`, boxShadow: `0 0 16px ${ac}40`, animation: "pulse 2s infinite" }}><span style={{ fontSize: 18 }}>{a.icon}</span></div><div style={{ position: "absolute", top: 44, left: "50%", transform: "translateX(-50%)", fontSize: 10, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${ac}dd`, padding: "3px 10px", borderRadius: 6 }}>{a.title}</div></div>; })}
                {d.path.map((pt, i) => { const sp = w2s(pt.lat, pt.lng); const isC = i === d.currentPos; return <div key={i} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)", zIndex: isC ? 20 : 5 }}>{isC ? <div><svg width={40} height={52} viewBox="0 0 40 52" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.4))" }}><path d="M20 0C8.95 0 0 8.95 0 20c0 15 20 32 20 32s20-17 20-32C40 8.95 31.05 0 20 0z" fill={rcol}/><circle cx="20" cy="18" r="10" fill="white"/></svg><div style={{ position: "absolute", top: 8, left: 10, width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>🚛</div><div style={{ position: "absolute", top: 54, left: "50%", transform: "translateX(-50%)", background: "white", padding: "2px 8px", borderRadius: 4, boxShadow: "0 2px 6px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}><div style={{ fontSize: 9, fontWeight: 700, color: "#333" }}>{pt.label}</div></div></div> : (i === 0 || i === d.path.length - 1) ? <div><div style={{ width: 14, height: 14, borderRadius: i === 0 ? "50%" : 3, background: i === 0 ? C.green : C.red, border: "3px solid #fff", boxShadow: "0 2px 6px rgba(0,0,0,0.4)" }} /><div style={{ position: "absolute", top: 18, left: "50%", transform: "translateX(-50%)", background: "rgba(255,255,255,0.92)", padding: "2px 8px", borderRadius: 4, whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }}><span style={{ fontSize: 9, fontWeight: 700, color: "#333" }}>{pt.label}</span></div></div> : <div style={{ width: 10, height: 10, borderRadius: "50%", background: i < d.currentPos ? rcol : "#aaa", border: "2px solid #fff" }} />}</div>; })}
                <div style={{ position: "absolute", bottom: 12, left: 12, background: "rgba(255,255,255,0.95)", borderRadius: 10, padding: "10px 14px", boxShadow: "0 2px 12px rgba(0,0,0,0.2)", pointerEvents: "auto", zIndex: 40 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#333", marginBottom: 6 }}>ROAD CONDITIONS</div>
                  {[["Clear", C.green], ["Storm/Fog", C.orange], ["Hazard", C.amber], ["Severe", C.red]].map(([l, c]) => <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}><div style={{ width: 18, height: 4, borderRadius: 2, background: c }} /><span style={{ fontSize: 9, color: "#555" }}>{l}</span></div>)}
                </div>
              </div>
            )}
          </TileMap>
          <div style={{ marginTop: 12 }}><VoiceBrief text={d.voiceBrief} driverName={d.name} /></div>
          {!d.ack && <button onClick={() => onAck(driverId)} style={{ width: "100%", marginTop: 12, padding: 14, borderRadius: 12, border: "none", cursor: "pointer", background: ackAnim === driverId ? C.green : `linear-gradient(135deg, ${C.green}, ${C.greenDark})`, color: "#fff", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            {ackAnim === driverId ? "✓ Acknowledged" : <><svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg> Simulate Acknowledgement</>}
          </button>}
        </div>

        {/* Risk factors sidebar */}
        <div style={{ width: hasMobileOpen ? 240 : 360, background: C.surface, borderLeft: `1px solid ${C.border}`, overflow: "auto", padding: 16, flexShrink: 0, transition: "width 0.3s" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Risk Factors</div>
            {d.alerts.length > 0 && <div style={{ fontSize: 10, color: C.blue, cursor: "pointer", fontWeight: 600 }} onClick={() => {
              const allOn = d.alerts.every(a => detailAlertSel[a.id]);
              const next = {};
              d.alerts.forEach(a => { next[a.id] = !allOn; });
              setDetailAlertSel(next);
            }}>{d.alerts.every(a => detailAlertSel[a.id]) ? "Deselect All" : "Select All"}</div>}
          </div>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 12 }}>Select alerts to send to driver ({d.alerts.filter(a => detailAlertSel[a.id]).length}/{d.alerts.length})</div>
          {d.alerts.length === 0 ? <div style={{ textAlign: "center", padding: "40px 10px" }}><div style={{ fontSize: 36 }}>✅</div><div style={{ fontSize: 14, fontWeight: 700, color: C.green, marginTop: 8 }}>All Clear</div></div>
          : [...d.alerts].sort((a, b) => ({ critical: 0, high: 1, medium: 2, low: 3 }[a.severity] - { critical: 0, high: 1, medium: 2, low: 3 }[b.severity])).map(a => {
            const isOn = detailAlertSel[a.id];
            const ac = sevColor(a.severity);
            return (
              <div key={a.id} onClick={() => setDetailAlertSel(p => ({ ...p, [a.id]: !p[a.id] }))} style={{
                background: isOn ? `${ac}08` : C.bg, border: `1px solid ${isOn ? ac + "30" : C.border}`,
                borderLeft: `3px solid ${isOn ? ac : C.border}`, borderRadius: 10, padding: "10px 12px", marginBottom: 8,
                cursor: "pointer", transition: "all 0.12s"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <div style={{
                    width: 18, height: 18, borderRadius: 4, border: `2px solid ${isOn ? ac : C.border}`,
                    background: isOn ? ac : "transparent", display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0, transition: "all 0.15s"
                  }}>
                    {isOn && <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                  </div>
                  <span style={{ fontSize: 16 }}>{a.icon}</span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isOn ? C.text : C.textDim, flex: 1 }}>{a.title}</span>
                  <span style={{ fontSize: 8, fontWeight: 800, color: ac, textTransform: "uppercase" }}>{a.severity}</span>
                </div>
                <div style={{ fontSize: 10, color: C.textMuted, lineHeight: 1.5, marginLeft: 26 }}>{a.desc}</div>
                <div style={{ fontSize: 9, color: C.textDim, marginTop: 3, marginLeft: 26 }}>📍 {a.location}</div>
              </div>
            );
          })}
          {d.alerts.length > 0 && <div style={{ marginTop: 12, borderTop: `1px solid ${C.border}`, paddingTop: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: C.textDim, marginBottom: 8, letterSpacing: 1, textTransform: "uppercase" }}>Actions</div>
            <button onClick={() => onSendToDriver(driverId, d.alerts.filter(a => detailAlertSel[a.id]).map(a => a.id))}
              disabled={d.alerts.filter(a => detailAlertSel[a.id]).length === 0}
              style={{
                width: "100%", padding: 11, borderRadius: 10, border: "none",
                background: d.alerts.filter(a => detailAlertSel[a.id]).length > 0 ? `linear-gradient(135deg, ${C.blue}, ${C.blueDark})` : C.border,
                color: "#fff", fontSize: 12, fontWeight: 700,
                cursor: d.alerts.filter(a => detailAlertSel[a.id]).length > 0 ? "pointer" : "not-allowed",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: 8,
                boxShadow: d.alerts.filter(a => detailAlertSel[a.id]).length > 0 ? `0 4px 12px ${C.blue}25` : "none"
              }}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
              Send {d.alerts.filter(a => detailAlertSel[a.id]).length} Alert{d.alerts.filter(a => detailAlertSel[a.id]).length !== 1 ? "s" : ""} → Driver App
            </button>
          </div>}
        </div>
      </div>
    </div>
  );
}

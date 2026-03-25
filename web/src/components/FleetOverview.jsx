import { useState, useEffect, useRef } from "react";
import { C, riskColor, sevColor } from "../constants/theme";
import { RISK_ZONES } from "../data/riskZones";
import TileMap from "./TileMap";

export default function FleetOverview({ drivers, time, onSelectDriver, onOpenBroadcast }) {
  const total = Object.keys(drivers).length;

  const mapContainerRef = useRef(null);
  const [mapSize, setMapSize] = useState({ width: 900, height: 600 });
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setMapSize({ width: Math.floor(width), height: Math.floor(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const critical = Object.values(drivers).filter(d => d.riskScore >= 80).length;
  const pending = Object.values(drivers).filter(d => !d.ack && d.alerts.length > 0).length;
  const avg = Math.round(Object.values(drivers).reduce((a, d) => a + d.riskScore, 0) / total);
  const alertCount = Object.values(drivers).reduce((a, d) => a + d.alerts.length, 0);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, color: C.text, fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}} *{scrollbar-width:thin;scrollbar-color:${C.border} transparent;}`}</style>
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: `linear-gradient(135deg, ${C.blue}, ${C.blueDark})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>◆</div>
          <div><div style={{ fontSize: 17, fontWeight: 800 }}>LY<span style={{ color: C.blue }}>TX</span></div><div style={{ fontSize: 9, color: C.textDim }}>Dynamic Risk Predictive Coach Assist</div></div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 11, color: C.textDim, fontVariantNumeric: "tabular-nums" }}>{time.toLocaleTimeString("en-US", { hour12: true, hour: "numeric", minute: "2-digit", second: "2-digit" })} CST</span>
          <button onClick={onOpenBroadcast} style={{ padding: "8px 20px", borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${C.blue}, ${C.blueDark})`, color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: `0 2px 16px ${C.blue}35` }}>
            <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg> Broadcast
          </button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 1, background: C.border, flexShrink: 0 }}>
        {[{ l: "FLEET", v: total, c: C.text, i: "🚛" }, { l: "CRITICAL", v: critical, c: C.red, i: "🔴" }, { l: "PENDING", v: pending, c: C.amber, i: "⏳" }, { l: "AVG RISK", v: avg, c: riskColor(avg), i: "📊" }, { l: "ALERTS", v: alertCount, c: C.orange, i: "⚠️" }].map(s => (
          <div key={s.l} style={{ flex: 1, background: C.surface, padding: "10px 16px", textAlign: "center" }}>
            <div style={{ fontSize: 8, color: C.textDim, letterSpacing: 1.5, marginBottom: 4 }}>{s.i} {s.l}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: s.c, lineHeight: 1 }}>{s.v}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Driver sidebar */}
        <div style={{ width: 340, borderRight: `1px solid ${C.border}`, overflow: "auto", background: C.surface, flexShrink: 0 }}>
          <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}><span style={{ fontSize: 11, fontWeight: 700 }}>DRIVERS</span><span style={{ fontSize: 10, color: C.textMuted }}>{total} active</span></div>
          {Object.entries(drivers).sort(([, a], [, b]) => b.riskScore - a.riskScore).map(([id, d]) => {
            const col = riskColor(d.riskScore);
            return (
              <div key={id} onClick={() => onSelectDriver(id)} style={{ padding: "14px 16px", cursor: "pointer", borderBottom: `1px solid ${C.borderLight}` }}
                onMouseEnter={e => e.currentTarget.style.background = C.surfaceAlt} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ position: "relative" }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: `${col}12`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, border: `2px solid ${col}` }}>🚛</div>
                    {d.ack && <div style={{ position: "absolute", bottom: -2, right: -2, width: 16, height: 16, borderRadius: "50%", background: C.green, display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${C.surface}` }}><svg width={8} height={8} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg></div>}
                    {!d.ack && d.alerts.length > 0 && <div style={{ position: "absolute", bottom: -2, right: -2, width: 16, height: 16, borderRadius: "50%", background: C.red, display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${C.surface}`, animation: "pulse 1.5s infinite" }}><span style={{ fontSize: 8, color: "#fff", fontWeight: 800 }}>{d.alerts.length}</span></div>}
                  </div>
                  <div style={{ flex: 1 }}><span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{d.name}</span><div style={{ fontSize: 10, color: C.textMuted, marginTop: 2 }}>{id}</div><div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>{d.from} → {d.to}</div></div>
                  <div style={{ textAlign: "right" }}><div style={{ fontSize: 22, fontWeight: 800, color: col, lineHeight: 1 }}>{d.riskScore}</div><div style={{ fontSize: 8, color: C.textDim, marginTop: 2, letterSpacing: 1 }}>RISK</div></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Map */}
        <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div><div style={{ fontSize: 14, fontWeight: 700 }}>Fleet Overview — Texas & Oklahoma</div><div style={{ fontSize: 10, color: C.textMuted }}>Click driver pins to view route details</div></div>
            <div style={{ display: "flex", gap: 14, fontSize: 10 }}>{[["Critical", C.red], ["High", C.orange], ["Moderate", C.amber], ["Low", C.green]].map(([l, c]) => <span key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: c }} /><span style={{ color: C.textMuted }}>{l}</span></span>)}</div>
          </div>
          <div ref={mapContainerRef} style={{ flex: 1, overflow: "hidden" }}>
            <TileMap center={{ lat: 31.0, lng: -99.5 }} zoom={6} width={mapSize.width} height={mapSize.height}>
              {({ w2s, zoom }) => (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {RISK_ZONES.map(z => { const sp = w2s(z.lat, z.lng); const r = Math.max(16, zoom * 4); const zc = z.severity === "critical" ? C.red : z.severity === "high" ? C.orange : C.amber; if (sp.x < -80 || sp.x > mapSize.width + 80 || sp.y < -80 || sp.y > mapSize.height + 80) return null; return <div key={z.id} style={{ position: "absolute", left: sp.x - r, top: sp.y - r, width: r * 2, height: r * 2 }}><div style={{ width: "100%", height: "100%", borderRadius: "50%", background: `${zc}15`, border: `1.5px dashed ${zc}40`, animation: "pulse 3s infinite" }} /><div style={{ position: "absolute", top: -16, left: "50%", transform: "translateX(-50%)", fontSize: 9, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${zc}cc`, padding: "2px 6px", borderRadius: 3, textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}>{z.label}</div></div>; })}
                  <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                    {Object.entries(drivers).map(([id, drv]) => { const col = riskColor(drv.riskScore); return <g key={id}><polyline points={drv.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /><polyline points={drv.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" opacity={0.6} strokeDasharray={drv.status === "pre_trip" ? "6 4" : "none"} /><polyline points={drv.path.slice(0, drv.currentPos + 1).map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" /></g>; })}
                  </svg>
                  {Object.entries(drivers).map(([id, drv]) => { const pos = drv.path[drv.currentPos]; const sp = w2s(pos.lat, pos.lng); const col = riskColor(drv.riskScore); if (sp.x < -40 || sp.x > mapSize.width + 40 || sp.y < -40 || sp.y > mapSize.height + 40) return null; return <div key={id} onClick={() => onSelectDriver(id)} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-100%)", pointerEvents: "auto", cursor: "pointer", zIndex: 15 }}><svg width={36} height={46} viewBox="0 0 40 52" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.4))" }}><path d="M20 0C8.95 0 0 8.95 0 20c0 15 20 32 20 32s20-17 20-32C40 8.95 31.05 0 20 0z" fill={col}/><circle cx="20" cy="18" r="10" fill="white"/></svg><div style={{ position: "absolute", top: 6, left: 8, width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>🚛</div>{drv.ack && <div style={{ position: "absolute", top: -4, right: -4, width: 16, height: 16, borderRadius: "50%", background: C.green, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={8} height={8} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg></div>}{!drv.ack && drv.alerts.length > 0 && <div style={{ position: "absolute", top: -4, right: -4, width: 16, height: 16, borderRadius: "50%", background: C.red, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", animation: "pulse 1s infinite" }}><span style={{ fontSize: 8, color: "#fff", fontWeight: 800 }}>{drv.alerts.length}</span></div>}<div style={{ position: "absolute", top: 46, left: "50%", transform: "translateX(-50%)", background: "white", padding: "3px 8px", borderRadius: 4, whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}><div style={{ fontSize: 9, fontWeight: 700, color: "#333", textAlign: "center" }}>{id}</div><div style={{ fontSize: 7, color: "#888", textAlign: "center" }}>{drv.name.split(" ")[0]}</div></div></div>; })}
                </div>
              )}
            </TileMap>
          </div>
        </div>

        {/* Alerts sidebar */}
        <div style={{ width: 300, borderLeft: `1px solid ${C.border}`, overflow: "auto", background: C.surface, padding: 16, flexShrink: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>LIVE ALERTS</div>
          <div style={{ fontSize: 10, color: C.textMuted, marginBottom: 14 }}>Click to view driver</div>
          {Object.entries(drivers).flatMap(([id, d]) => d.alerts.map(a => ({ ...a, driverId: id, driverName: d.name }))).sort((a, b) => ({ critical: 0, high: 1, medium: 2, low: 3 }[a.severity] - { critical: 0, high: 1, medium: 2, low: 3 }[b.severity])).map(a => (
            <div key={a.id} onClick={() => onSelectDriver(a.driverId)} style={{ cursor: "pointer", marginBottom: 6 }}>
              <div style={{ background: C.bg, border: `1px solid ${C.borderLight}`, borderLeft: `3px solid ${sevColor(a.severity)}`, borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}><span style={{ fontSize: 14 }}>{a.icon}</span><span style={{ fontSize: 11, fontWeight: 700, color: C.text, flex: 1 }}>{a.title}</span><span style={{ fontSize: 8, fontWeight: 800, color: sevColor(a.severity), textTransform: "uppercase" }}>{a.severity}</span></div>
                <div style={{ fontSize: 9, color: C.textDim, marginLeft: 20 }}>{a.driverName}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

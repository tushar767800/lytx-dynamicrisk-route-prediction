import { useState, useEffect, useRef } from "react";
import { C, sevColor, riskColor } from "../constants/theme";
import { RISK_ZONES } from "../data/riskZones";
import { API_BASE } from "../constants/api";
import TileMap from "./TileMap";
import VoiceBrief from "./VoiceBrief";

// ── inline audio player for the brief response ────────────────────────────────
function BriefAudioPlayer({ url, durationSec }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = new Audio(url);
    audioRef.current = audio;
    audio.ontimeupdate = () =>
      setProgress(((audio.currentTime / audio.duration) * 100) || 0);
    audio.onended = () => { setPlaying(false); setProgress(0); };
    return () => { audio.pause(); audio.src = ""; };
  }, [url]);

  function toggle() {
    const a = audioRef.current;
    if (playing) { a.pause(); setPlaying(false); }
    else { a.play().catch(() => {}); setPlaying(true); }
  }

  const elapsed = durationSec ? (progress / 100 * durationSec).toFixed(1) : "–";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(76,163,255,0.06)", border: `1px solid ${C.blueDark}33`, borderRadius: 10, padding: "10px 12px" }}>
      <button
        onClick={toggle}
        style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${C.blue}, ${C.blueDark})`, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: playing ? `0 0 14px ${C.blue}50` : "none" }}
      >
        {playing
          ? <svg width={12} height={12} viewBox="0 0 24 24" fill="#fff"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
          : <svg width={12} height={12} viewBox="0 0 24 24" fill="#fff"><polygon points="6,3 20,12 6,21"/></svg>
        }
      </button>
      <div style={{ flex: 1 }}>
        <div style={{ height: 4, background: C.border, borderRadius: 2, overflow: "hidden" }}>
          <div style={{ width: `${progress}%`, height: "100%", background: `linear-gradient(90deg, ${C.blue}, ${C.teal})`, borderRadius: 2, transition: "width 0.2s linear" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ fontSize: 9, color: C.textDim }}>{elapsed}s</span>
          <span style={{ fontSize: 9, color: C.textDim }}>{durationSec ? `${durationSec}s` : ""}</span>
        </div>
      </div>
      <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>
      </svg>
    </div>
  );
}

// ── risk level pill colors ────────────────────────────────────────────────────
const RL_COLORS = {
  HIGH:     { bg: "rgba(239,68,68,0.15)",    color: "#f87171", border: "rgba(239,68,68,0.3)" },
  MEDIUM:   { bg: "rgba(245,158,11,0.15)",   color: "#fbbf24", border: "rgba(245,158,11,0.3)" },
  LOW:      { bg: "rgba(52,211,153,0.15)",   color: "#34d399", border: "rgba(52,211,153,0.3)" },
  CRITICAL: { bg: "rgba(239,68,68,0.2)",     color: "#ef4444", border: "rgba(239,68,68,0.4)" },
};
function rlStyle(level = "MEDIUM") {
  return RL_COLORS[level.toUpperCase()] ?? RL_COLORS.MEDIUM;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function DriverDetail({ driver, driverId, onBack, onAck, ackAnim, hasMobileOpen, onSendToDriver }) {
  const [detailAlertSel, setDetailAlertSel] = useState({});

  // intelligence brief states
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefData,    setBriefData]    = useState(null);   // API response
  const [briefError,   setBriefError]   = useState(null);
  const [notifSent,    setNotifSent]    = useState(false);

  const d = driver;

  useEffect(() => {
    const init = {};
    d.alerts.forEach(a => { init[a.id] = true; });
    setDetailAlertSel(init);
    // reset brief when driver changes
    setBriefData(null); setBriefError(null); setNotifSent(false);
  }, [driverId]);

  const lats = d.path.map(p => p.lat), lngs = d.path.map(p => p.lng);
  const rc   = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
  const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
  const rz   = span > 6 ? 6 : span > 3 ? 7 : span > 1.5 ? 8 : 9;
  const rcol = riskColor(d.riskScore);

  const selectedAlerts = d.alerts.filter(a => detailAlertSel[a.id]);

  // ── responsive map size ─────────────────────────────────────────────────────
  const mapContainerRef = useRef(null);
  const [mapSize, setMapSize] = useState({ width: 800, height: 600 });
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

  // ── generate brief ──────────────────────────────────────────────────────────
  async function handleGenerateBrief() {
    if (selectedAlerts.length === 0) return;
    setBriefLoading(true);
    setBriefData(null);
    setBriefError(null);
    setNotifSent(false);
    const context = selectedAlerts.map(a => a.desc).join(" ");
    try {
      const res = await fetch(`${API_BASE}/intelligence/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context, driverName: d.name.split(" ")[0] }),
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      setBriefData(await res.json());
    } catch (err) {
      setBriefError(err.message || "Request failed");
    } finally {
      setBriefLoading(false);
    }
  }

  // ── send alerts + audioUrl to driver app ───────────────────────────────────
  function handleSendToApp() {
    onSendToDriver(driverId, selectedAlerts.map(a => a.id), briefData?.audioUrl ?? null);
  }

  // ── fire browser notification, then open driver app (audio plays there) ────
  async function handleSendWithAudio() {
    if (typeof Notification !== "undefined") {
      const fire = () =>
        new Notification(`Risk Alert — ${d.name}`, {
          body: briefData?.summary ?? "New risk alert from fleet manager.",
          icon: "/favicon.ico",
          tag: `alert-${driverId}`,
        });
      if (Notification.permission === "granted") {
        fire();
      } else if (Notification.permission !== "denied") {
        const perm = await Notification.requestPermission();
        if (perm === "granted") fire();
      }
    }
    // Audio plays inside the driver app on arrival, not here
    handleSendToApp();
    setNotifSent(true);
  }

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, color: C.text, fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* ── Header ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        <div onClick={onBack} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: C.blue, fontSize: 12, fontWeight: 600, padding: "6px 14px", borderRadius: 8, background: C.blueBg, border: `1px solid ${C.blueDark}33` }}>
          <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg> Fleet
        </div>
        <div style={{ width: 1, height: 28, background: C.border }} />
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>{d.name}</span>
            <span style={{ fontSize: 11, color: C.textMuted, background: C.bg, padding: "2px 8px", borderRadius: 4 }}>{driverId}</span>
          </div>
          <div style={{ fontSize: 11, color: C.textMuted, marginTop: 3 }}>{d.from} → {d.to} • ETA {d.eta}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: rcol, lineHeight: 1 }}>{d.riskScore}</div>
            <div style={{ fontSize: 8, color: C.textDim, letterSpacing: 1.5, marginTop: 2 }}>RISK</div>
          </div>
          <div style={{ padding: "8px 16px", borderRadius: 10, fontSize: 11, fontWeight: 700, background: d.ack ? C.greenBg : C.redBg, color: d.ack ? C.green : C.red }}>
            {d.ack ? "✓ ACK" : "⏳ PENDING"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

        {/* ── Map column — fills all remaining space ── */}
        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div ref={mapContainerRef} style={{ flex: 1, position: "relative", overflow: "hidden" }}>
          <TileMap center={rc} zoom={rz} width={mapSize.width} height={mapSize.height}>
            {({ w2s, zoom }) => (
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                {RISK_ZONES.map(z => {
                  const sp = w2s(z.lat, z.lng);
                  const r = Math.max(20, zoom * 5);
                  const zc = z.severity === "critical" ? C.red : z.severity === "high" ? C.orange : C.amber;
                  if (sp.x < -100 || sp.x > mapSize.width + 100 || sp.y < -100 || sp.y > mapSize.height + 100) return null;
                  return (
                    <div key={z.id} style={{ position: "absolute", left: sp.x - r, top: sp.y - r, width: r * 2, height: r * 2 }}>
                      <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: `${zc}20`, border: `2px dashed ${zc}60`, animation: "pulse 3s infinite" }} />
                      <div style={{ position: "absolute", top: -20, left: "50%", transform: "translateX(-50%)", fontSize: 10, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${zc}cc`, padding: "2px 8px", borderRadius: 4, textShadow: "0 1px 3px rgba(0,0,0,0.5)" }}>{z.label}</div>
                    </div>
                  );
                })}
                <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                  <polyline points={d.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points={d.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="#8ab4f8" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} strokeDasharray={d.status === "pre_trip" ? "8 5" : "none"} />
                  <polyline points={d.path.slice(0, d.currentPos + 1).map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={rcol} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {d.alerts.map(a => {
                  const pt = d.path[a.atPoint];
                  if (!pt) return null;
                  const sp = w2s(pt.lat, pt.lng);
                  const ac = sevColor(a.severity);
                  return (
                    <div key={a.id} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)", zIndex: 10 }}>
                      <div style={{ width: 40, height: 40, borderRadius: "50%", background: `${ac}30`, display: "flex", alignItems: "center", justifyContent: "center", border: `2.5px solid ${ac}`, boxShadow: `0 0 16px ${ac}40`, animation: "pulse 2s infinite" }}><span style={{ fontSize: 18 }}>{a.icon}</span></div>
                      <div style={{ position: "absolute", top: 44, left: "50%", transform: "translateX(-50%)", fontSize: 10, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${ac}dd`, padding: "3px 10px", borderRadius: 6 }}>{a.title}</div>
                    </div>
                  );
                })}
                {d.path.map((pt, i) => {
                  const sp = w2s(pt.lat, pt.lng);
                  const isC = i === d.currentPos;
                  return (
                    <div key={i} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)", zIndex: isC ? 20 : 5 }}>
                      {isC ? (
                        <div>
                          <svg width={40} height={52} viewBox="0 0 40 52" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.4))" }}><path d="M20 0C8.95 0 0 8.95 0 20c0 15 20 32 20 32s20-17 20-32C40 8.95 31.05 0 20 0z" fill={rcol}/><circle cx="20" cy="18" r="10" fill="white"/></svg>
                          <div style={{ position: "absolute", top: 8, left: 10, width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>🚛</div>
                          <div style={{ position: "absolute", top: 54, left: "50%", transform: "translateX(-50%)", background: "white", padding: "2px 8px", borderRadius: 4, boxShadow: "0 2px 6px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}><div style={{ fontSize: 9, fontWeight: 700, color: "#333" }}>{pt.label}</div></div>
                        </div>
                      ) : (i === 0 || i === d.path.length - 1) ? (
                        <div>
                          <div style={{ width: 14, height: 14, borderRadius: i === 0 ? "50%" : 3, background: i === 0 ? C.green : C.red, border: "3px solid #fff", boxShadow: "0 2px 6px rgba(0,0,0,0.4)" }} />
                          <div style={{ position: "absolute", top: 18, left: "50%", transform: "translateX(-50%)", background: "rgba(255,255,255,0.92)", padding: "2px 8px", borderRadius: 4, whiteSpace: "nowrap", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }}><span style={{ fontSize: 9, fontWeight: 700, color: "#333" }}>{pt.label}</span></div>
                        </div>
                      ) : (
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: i < d.currentPos ? rcol : "#aaa", border: "2px solid #fff" }} />
                      )}
                    </div>
                  );
                })}
                <div style={{ position: "absolute", bottom: 12, left: 12, background: "rgba(255,255,255,0.95)", borderRadius: 10, padding: "10px 14px", boxShadow: "0 2px 12px rgba(0,0,0,0.2)", pointerEvents: "auto", zIndex: 40 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#333", marginBottom: 6 }}>ROAD CONDITIONS</div>
                  {[["Clear", C.green], ["Storm/Fog", C.orange], ["Hazard", C.amber], ["Severe", C.red]].map(([l, c]) => (
                    <div key={l} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}><div style={{ width: 18, height: 4, borderRadius: 2, background: c }} /><span style={{ fontSize: 9, color: "#555" }}>{l}</span></div>
                  ))}
                </div>
              </div>
            )}
          </TileMap>
          </div>
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <div style={{ width: hasMobileOpen ? 260 : 380, background: C.surface, borderLeft: `1px solid ${C.border}`, display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0, transition: "width 0.3s" }}>

          {/* scrollable top section */}
          <div style={{ flex: 1, overflow: "auto", padding: 16 }}>

            {/* ── Risk factor selection ── */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Risk Factors</div>
              {d.alerts.length > 0 && (
                <div
                  style={{ fontSize: 10, color: C.blue, cursor: "pointer", fontWeight: 600 }}
                  onClick={() => {
                    const allOn = d.alerts.every(a => detailAlertSel[a.id]);
                    const next = {};
                    d.alerts.forEach(a => { next[a.id] = !allOn; });
                    setDetailAlertSel(next);
                  }}
                >{d.alerts.every(a => detailAlertSel[a.id]) ? "Deselect All" : "Select All"}</div>
              )}
            </div>
            <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 12 }}>
              Select alerts to include in the brief ({selectedAlerts.length}/{d.alerts.length})
            </div>

            {d.alerts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 10px" }}>
                <div style={{ fontSize: 36 }}>✅</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.green, marginTop: 8 }}>All Clear</div>
              </div>
            ) : (
              [...d.alerts]
                .sort((a, b) => ({ critical: 0, high: 1, medium: 2, low: 3 }[a.severity] - { critical: 0, high: 1, medium: 2, low: 3 }[b.severity]))
                .map(a => {
                  const isOn = detailAlertSel[a.id];
                  const ac = sevColor(a.severity);
                  return (
                    <div
                      key={a.id}
                      onClick={() => { setDetailAlertSel(p => ({ ...p, [a.id]: !p[a.id] })); setBriefData(null); setNotifSent(false); }}
                      style={{ background: isOn ? `${ac}08` : C.bg, border: `1px solid ${isOn ? ac + "30" : C.border}`, borderLeft: `3px solid ${isOn ? ac : C.border}`, borderRadius: 10, padding: "10px 12px", marginBottom: 8, cursor: "pointer", transition: "all 0.12s" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                        <div style={{ width: 18, height: 18, borderRadius: 4, border: `2px solid ${isOn ? ac : C.border}`, background: isOn ? ac : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s" }}>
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
                })
            )}

            {/* ── Generate Brief button ── */}
            {d.alerts.length > 0 && (
              <button
                onClick={handleGenerateBrief}
                disabled={briefLoading || selectedAlerts.length === 0}
                style={{
                  width: "100%", padding: "11px 0", borderRadius: 10, border: `1px solid ${C.blueDark}44`,
                  background: selectedAlerts.length > 0 && !briefLoading ? "linear-gradient(135deg, rgba(77,163,255,0.15), rgba(77,163,255,0.06))" : "transparent",
                  color: selectedAlerts.length > 0 ? C.blue : C.textDim,
                  fontSize: 12, fontWeight: 700, cursor: selectedAlerts.length > 0 && !briefLoading ? "pointer" : "not-allowed",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  marginBottom: 14, transition: "all 0.15s",
                }}
              >
                {briefLoading ? (
                  <>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "spin 1s linear infinite" }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                    Generating…
                  </>
                ) : (
                  <>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                    Generate Intelligence Brief
                  </>
                )}
              </button>
            )}

            {/* ── Brief error ── */}
            {briefError && (
              <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 10, padding: "10px 12px", marginBottom: 14, fontSize: 11, color: C.red }}>
                ⚠ {briefError}
              </div>
            )}

            {/* ── Brief result ── */}
            {briefData && (
              <div style={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden", marginBottom: 14 }}>

                {/* Result header */}
                <div style={{ padding: "12px 14px 10px", borderBottom: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.3L12 17l-6.2 4.2 2.4-7.3L2 9.4h7.6z"/></svg>
                    <span style={{ fontSize: 11, fontWeight: 700, color: C.text }}>Intelligence Brief</span>
                    {/* risk level pill */}
                    {(() => {
                      const s = rlStyle(briefData.riskLevel);
                      return (
                        <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5, background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 20, padding: "2px 10px" }}>
                          {briefData.riskLevel}
                        </span>
                      );
                    })()}
                  </div>
                  <p style={{ fontSize: 12, color: C.textMuted, lineHeight: 1.6, margin: 0 }}>{briefData.summary}</p>
                </div>

                {/* Risks list */}
                {briefData.risks?.length > 0 && (
                  <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, letterSpacing: 1.3, textTransform: "uppercase", marginBottom: 8 }}>Identified Risks</div>
                    {briefData.risks.map((r, i) => {
                      const ac = sevColor(r.severity ?? "medium");
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: ac, flexShrink: 0, marginTop: 5 }} />
                          <div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: C.text, textTransform: "capitalize" }}>{r.type}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: ac, textTransform: "uppercase", marginLeft: 6, background: `${ac}15`, padding: "1px 6px", borderRadius: 8 }}>{r.severity}</span>
                            <div style={{ fontSize: 10, color: C.textMuted, marginTop: 2, lineHeight: 1.4 }}>{r.description}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Audio player */}
                {briefData.audioUrl && (
                  <div style={{ padding: "10px 14px" }}>
                    <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, letterSpacing: 1.3, textTransform: "uppercase", marginBottom: 8 }}>Voice Alert</div>
                    <BriefAudioPlayer url={briefData.audioUrl} durationSec={briefData.audioDurationSec} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── ACTIONS footer (sticky at bottom) ── */}
          {d.alerts.length > 0 && (
            <div style={{ padding: "12px 16px 16px", borderTop: `1px solid ${C.border}`, flexShrink: 0 }}>
              <div style={{ fontSize: 9, fontWeight: 700, color: C.textDim, marginBottom: 10, letterSpacing: 1.3, textTransform: "uppercase" }}>Actions</div>

              {/* Send with Audio Notification */}
              <button
                onClick={handleSendWithAudio}
                disabled={!briefData || selectedAlerts.length === 0}
                title={!briefData ? "Generate a brief first to enable audio notification" : undefined}
                style={{
                  width: "100%", padding: "11px 0", borderRadius: 10, border: `1px solid ${briefData ? C.dGreen + "44" : C.border}`,
                  background: briefData && selectedAlerts.length > 0
                    ? notifSent
                      ? "rgba(0,184,132,0.15)"
                      : "linear-gradient(135deg, rgba(0,184,132,0.2), rgba(0,184,132,0.08))"
                    : "transparent",
                  color: briefData ? (notifSent ? C.dGreen : C.dGreen) : C.textDim,
                  fontSize: 12, fontWeight: 700,
                  cursor: briefData && selectedAlerts.length > 0 ? "pointer" : "not-allowed",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  opacity: briefData ? 1 : 0.45, transition: "all 0.2s",
                }}
              >
                {notifSent ? (
                  <>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                    Notification Sent
                  </>
                ) : (
                  <>
                    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                    <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>
                    </svg>
                    Send Notification
                  </>
                )}
              </button>

              {!briefData && selectedAlerts.length > 0 && (
                <div style={{ fontSize: 10, color: C.textDim, textAlign: "center", marginTop: 6 }}>
                  Generate a brief above to enable audio notification
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

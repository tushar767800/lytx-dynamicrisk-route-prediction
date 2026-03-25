import { useState, useEffect, useRef } from "react";
import { C, statusLabel } from "../constants/theme";
import TileMap from "./TileMap";

export default function DriverMobileUI({ driver, driverId, sentAlerts, audioUrl, onClose, onAck }) {
  const [mobileView, setMobileView] = useState("alerts");
  const [acked, setAcked] = useState({});

  // ── voice brief audio ───────────────────────────────────────────────────────
  const audioRef = useRef(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioEnded, setAudioEnded] = useState(false);

  useEffect(() => {
    if (!audioUrl) return;
    const a = new Audio(audioUrl);
    audioRef.current = a;
    a.onloadedmetadata = () => setAudioDuration(a.duration);
    a.ontimeupdate = () => setAudioProgress((a.currentTime / a.duration) * 100 || 0);
    a.onended = () => { setAudioPlaying(false); setAudioProgress(0); setAudioEnded(true); };
    const timer = setTimeout(() => {
      a.play().then(() => setAudioPlaying(true)).catch(() => {});
    }, 2000);
    return () => { clearTimeout(timer); a.pause(); a.src = ""; };
  }, [audioUrl]);

  // acknowledge all unacked alerts once audio finishes
  useEffect(() => {
    if (!audioEnded) return;
    sentAlerts.forEach(a => {
      if (!acked[a.id]) handleAck(a.id);
    });
    setAudioEnded(false);
  }, [audioEnded]);

  function toggleAudio() {
    const a = audioRef.current;
    if (!a) return;
    if (audioPlaying) { a.pause(); setAudioPlaying(false); }
    else { a.play().then(() => setAudioPlaying(true)).catch(() => {}); }
  }
  const pos = driver.path[driver.currentPos];
  const now = new Date();
  const timeStr = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}`;
  const unread = sentAlerts.filter(a => !acked[a.id]).length;

  function handleAck(alertId) {
    setAcked(p => ({ ...p, [alertId]: new Date().toISOString() }));
    onAck(driverId, alertId);
  }

  return (
    <>
      <style>{`
        @keyframes fadeIn   { from { opacity: 0 } to { opacity: 1 } }
        @keyframes phoneIn  { from { opacity: 0; transform: translateY(32px) scale(0.96) } to { opacity: 1; transform: translateY(0) scale(1) } }
        @keyframes blink    { 0%,100% { opacity: 1 } 50% { opacity: .25 } }
        .driver-scroll::-webkit-scrollbar { width: 0 }
      `}</style>

      {/* ── Backdrop ── */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, zIndex: 1000,
          background: "rgba(4,10,18,0.85)",
          backdropFilter: "blur(24px) saturate(0.4)",
          display: "flex", alignItems: "center", justifyContent: "center",
          animation: "fadeIn 0.25s ease",
        }}
      >
        {/* ── Phone shell ── */}
        <div
          onClick={e => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Driver mobile app"
          style={{
            width: 393,
            height: "min(852px, 92vh)",
            borderRadius: 52,
            background: "#18181b",
            padding: "10px 10px 6px",
            boxShadow: `
              0 0 0 1px #3a3a3c,
              0 0 0 2px #1c1c1e,
              inset 0 1px 0 rgba(255,255,255,0.08),
              0 40px 120px rgba(0,0,0,0.9),
              0 8px 24px rgba(0,0,0,0.6)
            `,
            display: "flex", flexDirection: "column",
            animation: "phoneIn 0.3s cubic-bezier(0.34,1.56,0.64,1)",
            position: "relative",
          }}
        >
          {/* Volume buttons (decorative) */}
          <div style={{ position: "absolute", left: -3, top: 120, width: 3, height: 32, background: "#3a3a3c", borderRadius: "2px 0 0 2px" }} />
          <div style={{ position: "absolute", left: -3, top: 164, width: 3, height: 32, background: "#3a3a3c", borderRadius: "2px 0 0 2px" }} />
          <div style={{ position: "absolute", left: -3, top: 208, width: 3, height: 32, background: "#3a3a3c", borderRadius: "2px 0 0 2px" }} />
          {/* Power button (decorative) */}
          <div style={{ position: "absolute", right: -3, top: 160, width: 3, height: 64, background: "#3a3a3c", borderRadius: "0 2px 2px 0" }} />

          {/* ── Screen ── */}
          <div style={{
            flex: 1,
            borderRadius: 44,
            background: C.dBg,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            position: "relative",
          }}>

            {/* Dynamic island */}
            <div style={{
              position: "absolute", top: 12, left: "50%", transform: "translateX(-50%)",
              width: 126, height: 34,
              background: "#000",
              borderRadius: 20,
              zIndex: 10,
              display: "flex", alignItems: "center", justifyContent: "flex-end",
              paddingRight: 10, gap: 6,
            }}>
              {/* live indicator inside island */}
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.dGreen, animation: "blink 1.4s infinite" }} />
              <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#1a1a1a", border: "2px solid #333" }} />
            </div>

            {/* Status bar */}
            <div style={{ padding: "16px 24px 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, paddingTop: 18 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", letterSpacing: "-0.3px" }}>{timeStr}</div>
              <div style={{ width: 126 }} />{/* spacer for island */}
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                {/* Signal bars */}
                <svg width={17} height={12} viewBox="0 0 17 12" fill="rgba(255,255,255,0.85)">
                  <rect x="0" y="8" width="3" height="4" rx="0.5"/>
                  <rect x="4.5" y="5" width="3" height="7" rx="0.5"/>
                  <rect x="9" y="2" width="3" height="10" rx="0.5"/>
                  <rect x="13.5" y="0" width="3" height="12" rx="0.5"/>
                </svg>
                {/* WiFi */}
                <svg width={16} height={12} viewBox="0 0 24 18" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M1 6.5C5.5 2 18.5 2 23 6.5"/><path d="M4.5 10C7.5 7 16.5 7 19.5 10"/><path d="M8.5 13.5C10 12 14 12 15.5 13.5"/><circle cx="12" cy="17" r="1.5" fill="rgba(255,255,255,0.85)" stroke="none"/>
                </svg>
                {/* Battery */}
                <svg width={25} height={12} viewBox="0 0 25 12" fill="none">
                  <rect x="0.5" y="0.5" width="21" height="11" rx="3.5" stroke="rgba(255,255,255,0.5)" strokeWidth="1"/>
                  <rect x="2" y="2" width="16" height="8" rx="2" fill="rgba(255,255,255,0.85)"/>
                  <path d="M23 4v4c.8-.4 1.3-1.1 1.3-2s-.5-1.6-1.3-2z" fill="rgba(255,255,255,0.4)"/>
                </svg>
              </div>
            </div>

            {/* Driver header */}
            <div style={{ padding: "12px 20px 14px", display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${C.dBorder}`, flexShrink: 0 }}>
              <div style={{ width: 42, height: 42, borderRadius: "50%", background: "linear-gradient(135deg,#1565c0,#4c84ff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: "#fff", flexShrink: 0, boxShadow: "0 2px 8px rgba(76,132,255,0.4)" }}>{driver.initials}</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: "#fff", letterSpacing: "-0.2px" }}>{driver.name}</div>
                <div style={{ fontSize: 12, color: C.dMuted, marginTop: 2 }}>{driverId} · {driver.vehicle}</div>
              </div>
              <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 600, color: C.dGreen }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: C.dGreen, animation: "blink 1.4s infinite" }} />
                Live
              </div>
              <button
                onClick={onClose}
                aria-label="Close"
                style={{ marginLeft: 6, width: 30, height: 30, borderRadius: "50%", background: "rgba(255,255,255,0.08)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 }}
              >
                <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>

            {/* ── Map view — lives at screen flex level so it fills exactly the remaining space ── */}
            {mobileView === "map" && (
              <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
                <TileMap center={{ lat: pos.lat, lng: pos.lng }} zoom={11} width={373} height={800} dark>
                  {({ w2s }) => (
                    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                        <polyline points={driver.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={C.dAccent} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
                      </svg>
                      {(() => { const sp = w2s(pos.lat, pos.lng); return <div style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)" }}><div style={{ width: 20, height: 20, borderRadius: "50%", background: C.dAccent, border: "3px solid rgba(76,132,255,0.2)", boxShadow: "0 0 20px rgba(76,132,255,0.4)" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: `2px dashed ${C.dAccent}44`, position: "absolute", top: -13, left: -13 }} /></div></div>; })()}
                    </div>
                  )}
                </TileMap>
                {/* Route + speed gradient overlay at bottom */}
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, rgba(15,30,45,0.96))", padding: "48px 20px 18px", display: "flex", alignItems: "flex-end", pointerEvents: "none" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff" }}>{driverId}</div>
                    <div style={{ fontSize: 12, color: C.dMuted, marginTop: 2 }}>{driver.from} → {driver.to}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 34, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{driver.speed}</div>
                    <div style={{ fontSize: 10, color: C.dMuted }}>mph</div>
                  </div>
                </div>
              </div>
            )}

            {/* Content area — scrollable, only for Alerts + Account */}
            {mobileView !== "map" && (
            <div className="driver-scroll" style={{ flex: 1, overflowY: "auto" }}>

              {/* ── Alerts view ── */}
              {mobileView === "alerts" && (
                <div>
                  <div style={{ padding: "14px 20px", display: "flex", alignItems: "center", gap: 10, borderBottom: `1px solid ${C.dBorder}` }}>
                    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.dAccent} strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                    <span style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>Risk Alerts</span>
                    {unread > 0 && <span style={{ background: C.red, color: "#fff", borderRadius: 10, padding: "2px 9px", fontSize: 12, fontWeight: 700 }}>{unread}</span>}
                  </div>

                  {/* ── Voice brief player — shown when audio is attached ── */}
                  {audioUrl && (
                    <div style={{ margin: "12px 14px 0", background: "linear-gradient(135deg,rgba(76,132,255,0.12),rgba(76,132,255,0.04))", border: `1px solid ${C.dAccent}30`, borderRadius: 14, padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <button
                          onClick={toggleAudio}
                          style={{ width: 38, height: 38, borderRadius: "50%", background: audioPlaying ? C.dAccent : `linear-gradient(135deg,${C.dAccent},#1a5fd4)`, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: audioPlaying ? `0 0 16px ${C.dAccent}60` : "none", transition: "box-shadow 0.2s" }}
                        >
                          {audioPlaying
                            ? <svg width={13} height={13} viewBox="0 0 24 24" fill="#fff"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
                            : <svg width={13} height={13} viewBox="0 0 24 24" fill="#fff"><polygon points="6,3 20,12 6,21"/></svg>
                          }
                        </button>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 2 }}>Voice Brief</div>
                          <div style={{ fontSize: 10, color: C.dMuted }}>
                            {audioPlaying ? "Playing…" : audioProgress > 0 ? "Paused" : "From fleet manager"}
                            {audioDuration > 0 && ` · ${audioDuration.toFixed(0)}s`}
                          </div>
                        </div>
                        <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={C.dAccent} strokeWidth="2">
                          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>
                        </svg>
                      </div>
                      {/* progress bar */}
                      <div style={{ height: 3, background: `${C.dAccent}25`, borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: `${audioProgress}%`, height: "100%", background: `linear-gradient(90deg,${C.dAccent},#7eb8ff)`, borderRadius: 2, transition: "width 0.25s linear" }} />
                      </div>
                    </div>
                  )}

                  <div style={{ padding: "12px 14px" }}>
                    {sentAlerts.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "48px 20px", color: C.dMuted }}>
                        <div style={{ fontSize: 48, marginBottom: 14, opacity: 0.35 }}>🔔</div>
                        <div style={{ fontSize: 14, lineHeight: 1.6 }}>No alerts yet.</div>
                        <div style={{ fontSize: 12, opacity: 0.55, marginTop: 4 }}>Your fleet manager will send risk alerts here.</div>
                      </div>
                    ) : sentAlerts.map(a => {
                      const isAcked = acked[a.id];
                      const sevCls = a.severity === "high" || a.severity === "critical" ? "rgba(244,67,54,0.15)" : a.severity === "medium" ? "rgba(255,152,0,0.15)" : "rgba(76,132,255,0.12)";
                      const sevPill = a.severity === "high" || a.severity === "critical" ? { bg: "rgba(244,67,54,0.18)", color: "#f77" } : a.severity === "medium" ? { bg: "rgba(255,152,0,0.18)", color: "#ffb74d" } : { bg: "rgba(76,132,255,0.15)", color: C.dAccent };
                      return (
                        <div key={a.id} style={{ background: C.dCard, borderRadius: 14, padding: 14, marginBottom: 10, border: `1px solid ${C.dBorder}`, borderLeft: isAcked ? `3px solid ${C.dGreen}` : `3px solid ${C.red}`, opacity: isAcked ? 0.8 : 1 }}>
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 9 }}>
                            <div style={{ width: 40, height: 40, borderRadius: 10, background: sevCls, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{a.icon}</div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff", lineHeight: 1.3, marginBottom: 1 }}>{a.title}</div>
                              <div style={{ fontSize: 11, color: C.dMuted }}>Just now · 📍 {a.location}</div>
                            </div>
                          </div>
                          <div style={{ fontSize: 12.5, color: C.dMuted, lineHeight: 1.55, marginBottom: 11 }}>{a.desc}</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, textTransform: "uppercase", background: sevPill.bg, color: sevPill.color }}>{a.severity}</span>
                            {isAcked ? (
                              <span style={{ marginLeft: "auto", color: C.dGreen, fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                                <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                                Acknowledged {new Date(isAcked).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            ) : (
                              <button onClick={() => handleAck(a.id)} style={{ marginLeft: "auto", background: C.dGreen, color: "#fff", border: "none", borderRadius: 20, padding: "8px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, minHeight: 36 }}>
                                <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                                Acknowledge
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Map view ── */}
              {mobileView === "map" && (
                <div style={{ position: "relative", height: "100%" }}>
                  <TileMap center={{ lat: pos.lat, lng: pos.lng }} zoom={11} width={393} height={520} dark>
                    {({ w2s }) => (
                      <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                        <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                          <polyline points={driver.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={C.dAccent} strokeWidth={3} strokeLinecap="round" opacity={0.5} />
                        </svg>
                        {(() => { const sp = w2s(pos.lat, pos.lng); return <div style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-50%)" }}><div style={{ width: 20, height: 20, borderRadius: "50%", background: C.dAccent, border: "3px solid rgba(76,132,255,0.2)", boxShadow: "0 0 20px rgba(76,132,255,0.4)" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: `2px dashed ${C.dAccent}44`, position: "absolute", top: -13, left: -13 }} /></div></div>; })()}
                      </div>
                    )}
                  </TileMap>
                  <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent,rgba(15,30,45,0.97))", padding: "40px 20px 16px", display: "flex", alignItems: "flex-end" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: "#fff" }}>{driverId}</div>
                      <div style={{ fontSize: 12, color: C.dMuted, marginTop: 2 }}>{driver.from} → {driver.to}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 32, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{driver.speed}</div>
                      <div style={{ fontSize: 10, color: C.dMuted }}>mph</div>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Account view ── */}
              {mobileView === "account" && (
                <div style={{ padding: "4px 16px 16px" }}>
                  <div style={{ textAlign: "center", padding: "24px 0 24px" }}>
                    <div style={{ width: 80, height: 80, borderRadius: "50%", background: "linear-gradient(135deg,#1565c0,#4c84ff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700, color: "#fff", margin: "0 auto 12px", boxShadow: "0 4px 20px rgba(76,132,255,0.4)" }}>{driver.initials}</div>
                    <div style={{ fontSize: 19, fontWeight: 700, color: "#fff", letterSpacing: "-0.3px" }}>{driver.name}</div>
                    <div style={{ fontSize: 12.5, color: C.dMuted, marginTop: 4 }}>{driverId} · Fleet Driver</div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
                    {[{ v: sentAlerts.length, l: "Total Alerts", c: C.dAccent }, { v: Object.keys(acked).length, l: "Acknowledged", c: C.dGreen }, { v: driver.speed, l: "mph", c: C.amber }].map(s => (
                      <div key={s.l} style={{ background: C.dCard, borderRadius: 12, padding: 12, textAlign: "center", border: `1px solid ${C.dBorder}` }}>
                        <div style={{ fontSize: 22, fontWeight: 700, color: s.c, lineHeight: 1 }}>{s.v}</div>
                        <div style={{ fontSize: 11, color: C.dMuted, marginTop: 4 }}>{s.l}</div>
                      </div>
                    ))}
                  </div>
                  {[["🚗", "Current Route", `${driver.from} → ${driver.to}`], ["📍", "Status", `${statusLabel(driver.status)} · ${driver.speed} mph`], ["🔔", "Notifications", "Enabled"]].map(([ico, label, sub]) => (
                    <div key={label} style={{ background: C.dCard, borderRadius: 12, border: `1px solid ${C.dBorder}`, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, marginBottom: 10, cursor: "pointer", minHeight: 56 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(76,132,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{ico}</div>
                      <div>
                        <div style={{ fontSize: 14, color: "#fff", fontWeight: 500 }}>{label}</div>
                        <div style={{ fontSize: 12, color: C.dMuted, marginTop: 2 }}>{sub}</div>
                      </div>
                      <span style={{ marginLeft: "auto", color: C.dMuted, fontSize: 20 }}>›</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* ── Bottom nav ── */}
            <div style={{ background: C.dBg, borderTop: `1px solid ${C.dBorder}`, display: "flex", paddingTop: 8, paddingBottom: 4, flexShrink: 0 }}>
              {[
                { key: "map",     label: "Map",     d: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" },
                { key: "alerts",  label: "Alerts",  d: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" },
                { key: "account", label: "Account", d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" },
              ].map(({ key, label, d }) => (
                <button key={key} onClick={() => setMobileView(key)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", padding: "6px 0", background: "none", border: "none", position: "relative", minHeight: 52 }}>
                  <svg width={23} height={23} viewBox="0 0 24 24" fill="none" stroke={mobileView === key ? C.dAccent : C.dMuted} strokeWidth="2"><path d={d} /></svg>
                  <span style={{ fontSize: 11, color: mobileView === key ? C.dAccent : C.dMuted, fontWeight: mobileView === key ? 600 : 400 }}>{label}</span>
                  {key === "alerts" && unread > 0 && <span style={{ position: "absolute", top: 3, right: "calc(50% - 24px)", background: C.red, color: "#fff", borderRadius: 8, padding: "1px 5px", fontSize: 9, fontWeight: 700 }}>{unread}</span>}
                </button>
              ))}
            </div>

            {/* Home indicator bar */}
            <div style={{ display: "flex", justifyContent: "center", paddingBottom: 8, paddingTop: 4, flexShrink: 0 }}>
              <div style={{ width: 134, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.25)" }} />
            </div>

          </div>{/* /screen */}
        </div>{/* /phone shell */}
      </div>{/* /backdrop */}
    </>
  );
}

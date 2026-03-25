import { useState, useEffect, useRef, useCallback, useMemo } from "react";

// ─── THEME ───────────────────────────────────────────────────────────────────
const C = {
  bg: "#0f1923", surface: "#162030", surfaceAlt: "#1a2740",
  border: "#243044", borderLight: "#1e2c42",
  text: "#e8edf4", textMuted: "#8899b0", textDim: "#4a5e78",
  blue: "#4da3ff", blueDark: "#1a6dd4", blueBg: "rgba(77,163,255,0.1)",
  green: "#34d399", greenDark: "#059669", greenBg: "rgba(52,211,153,0.08)",
  red: "#ef4444", redBg: "rgba(239,68,68,0.08)",
  amber: "#f59e0b", amberBg: "rgba(245,158,11,0.08)",
  orange: "#f97316", teal: "#2dd4bf",
  // Driver mobile theme
  dBg: "#0f1e2d", dSurface: "#162638", dCard: "#1b2f44", dBorder: "#1e3a55",
  dAccent: "#4c84ff", dGreen: "#00b884", dMuted: "#6e8fa8", dCore: "#1b2431",
};

const sevColor = s => s === "critical" ? C.red : s === "high" ? C.orange : s === "medium" ? C.amber : C.green;
const riskColor = score => score >= 80 ? C.red : score >= 50 ? C.amber : C.green;
const statusLabel = s => s === "in_transit" ? "In Transit" : s === "pre_trip" ? "Pre-Trip" : s;
const statusColor = s => s === "in_transit" ? C.blue : s === "pre_trip" ? C.amber : C.textMuted;

// ─── US DATA ─────────────────────────────────────────────────────────────────
const ROUTES = {
  "DRV-201": {
    name: "Jake Morrison", vehicle: "TX-4821-CDL", phone: "+1 (214) 555-0147", initials: "JM",
    from: "Dallas Hub", to: "Houston Depot", eta: "3h 45m",
    status: "in_transit", riskScore: 82, ack: false, speed: 62,
    path: [
      { lat: 32.7767, lng: -96.7970, label: "Dallas" },
      { lat: 32.4487, lng: -96.8503, label: "Waxahachie" },
      { lat: 31.7619, lng: -96.3700, label: "Corsicana" },
      { lat: 31.0982, lng: -96.1114, label: "Bryan" },
      { lat: 30.6280, lng: -96.3344, label: "College Station" },
      { lat: 30.2672, lng: -95.7588, label: "Conroe" },
      { lat: 29.7604, lng: -95.3698, label: "Houston" },
    ],
    currentPos: 3,
    alerts: [
      { id: "a1", type: "weather", severity: "high", title: "Severe Thunderstorm Warning", desc: "NWS Alert: Severe thunderstorms with 60mph gusts and large hail expected along I-45 corridor between Bryan and Conroe. Flash flood watch in effect until 8PM CST.", location: "I-45 Bryan to Conroe", atPoint: 4, icon: "⛈️" },
      { id: "a2", type: "road", severity: "medium", title: "Construction Zone — Lane Closure", desc: "I-45 southbound reduced to 1 lane near Huntsville exit. Expect 25-40 min delay. Speed limit reduced to 45mph.", location: "Huntsville I-45", atPoint: 5, icon: "🚧" },
      { id: "a3", type: "fatigue", severity: "low", title: "HOS Compliance Alert", desc: "Driver approaching 8-hour driving window. Mandatory 30-min break required before entering Houston metro.", location: "Conroe Travel Center", atPoint: 5, icon: "⏱️" },
    ],
    voiceBrief: "Jake, heads up: NWS severe thunderstorm warning along I-45 between Bryan and Conroe. 60mph gusts, large hail, flash flood watch until 8 PM. Construction lane closure near Huntsville — expect 40 min delay. You're near your HOS limit — mandatory break at Conroe Travel Center.",
  },
  "DRV-202": {
    name: "Maria Santos", vehicle: "TX-7293-CDL", phone: "+1 (713) 555-0238", initials: "MS",
    from: "Houston Depot", to: "San Antonio DC", eta: "2h 55m",
    status: "in_transit", riskScore: 45, ack: true, speed: 58,
    path: [
      { lat: 29.7604, lng: -95.3698, label: "Houston" },
      { lat: 29.5688, lng: -95.6500, label: "Sugar Land" },
      { lat: 29.4602, lng: -96.1003, label: "Columbus" },
      { lat: 29.5730, lng: -96.6500, label: "Hallettsville" },
      { lat: 29.5737, lng: -97.1503, label: "Gonzales" },
      { lat: 29.4241, lng: -98.4936, label: "San Antonio" },
    ],
    currentPos: 2, speed: 58,
    alerts: [
      { id: "b1", type: "traffic", severity: "medium", title: "Livestock on Highway", desc: "TxDOT reports loose cattle on US-90A near Hallettsville. Two right lanes blocked. Animal control en route.", location: "US-90A Hallettsville", atPoint: 3, icon: "🐄" },
    ],
    voiceBrief: "Maria, TxDOT reporting loose cattle on US-90A near Hallettsville. Two lanes blocked, animal control on the way. Slow down. Rest of your route is clear.",
  },
  "DRV-203": {
    name: "Tyler Richardson", vehicle: "TX-5510-CDL", phone: "+1 (512) 555-0391", initials: "TR",
    from: "Austin Terminal", to: "El Paso Warehouse", eta: "7h 20m",
    status: "pre_trip", riskScore: 91, ack: false, speed: 0,
    path: [
      { lat: 30.2672, lng: -97.7431, label: "Austin" },
      { lat: 30.5083, lng: -97.8206, label: "Cedar Park" },
      { lat: 30.6686, lng: -98.6826, label: "Marble Falls" },
      { lat: 30.5083, lng: -99.7700, label: "Junction" },
      { lat: 30.4515, lng: -100.4467, label: "Sonora" },
      { lat: 30.4436, lng: -101.3508, label: "Ozona" },
      { lat: 30.8800, lng: -102.8800, label: "Fort Stockton" },
      { lat: 31.7619, lng: -106.4850, label: "El Paso" },
    ],
    currentPos: 0,
    alerts: [
      { id: "c1", type: "weather", severity: "critical", title: "Dust Storm — Zero Visibility", desc: "NWS Dust Storm Warning active I-10 Fort Stockton to El Paso. Visibility ZERO. Multiple pileups. TxDOT: NO TRAVEL.", location: "I-10 Fort Stockton–El Paso", atPoint: 6, icon: "🌪️" },
      { id: "c2", type: "road", severity: "high", title: "Bridge Weight Restriction", desc: "Pecos River Bridge I-10 emergency weight restriction 40 tons. Your load 38 tons — proceed with caution.", location: "Pecos River Bridge", atPoint: 6, icon: "🌉" },
      { id: "c3", type: "weather", severity: "high", title: "Extreme Heat Advisory", desc: "Heat index 115°F across West Texas. Engine overheating risk. Coolant check mandatory.", location: "West Texas", atPoint: 5, icon: "🌡️" },
      { id: "c4", type: "fatigue", severity: "medium", title: "Long Haul — Dual Rest", desc: "7+ hour route requires two 30-min rest breaks per FMCSA.", location: "Route-wide", atPoint: 3, icon: "😴" },
    ],
    voiceBrief: "Tyler, CRITICAL: NWS dust storm warning with zero visibility on I-10 Fort Stockton to El Paso. Multiple pileups. TxDOT says no travel. We recommend postponing. Await manager confirmation.",
  },
  "DRV-204": {
    name: "Ashley Chen", vehicle: "TX-3387-CDL", phone: "+1 (469) 555-0582", initials: "AC",
    from: "Dallas Hub", to: "Oklahoma City Terminal", eta: "3h 10m",
    status: "in_transit", riskScore: 35, ack: true, speed: 71,
    path: [
      { lat: 32.7767, lng: -96.7970, label: "Dallas" },
      { lat: 33.0198, lng: -96.9987, label: "Frisco" },
      { lat: 33.4539, lng: -96.9237, label: "Sherman" },
      { lat: 33.9137, lng: -96.6200, label: "Durant" },
      { lat: 34.1954, lng: -97.1436, label: "Ardmore" },
      { lat: 34.7500, lng: -97.3300, label: "Norman" },
      { lat: 35.4676, lng: -97.5164, label: "Oklahoma City" },
    ],
    currentPos: 4,
    alerts: [],
    voiceBrief: "Ashley, all clear to Oklahoma City. No alerts. Drive safe.",
  },
  "DRV-205": {
    name: "Marcus Johnson", vehicle: "TX-8814-CDL", phone: "+1 (210) 555-0673", initials: "MJ",
    from: "San Antonio DC", to: "Laredo Border Hub", eta: "2h 30m",
    status: "in_transit", riskScore: 68, ack: false, speed: 55,
    path: [
      { lat: 29.4241, lng: -98.4936, label: "San Antonio" },
      { lat: 29.2300, lng: -98.7200, label: "Lytle" },
      { lat: 28.9487, lng: -98.9861, label: "Pearsall" },
      { lat: 28.5214, lng: -99.2342, label: "Encinal" },
      { lat: 27.5036, lng: -99.5076, label: "Laredo" },
    ],
    currentPos: 1,
    alerts: [
      { id: "e1", type: "road", severity: "high", title: "Border Checkpoint Delays", desc: "US Border Patrol checkpoint on I-35 south of Encinal — 2+ hour commercial vehicle delays.", location: "I-35 Encinal", atPoint: 3, icon: "🛂" },
      { id: "e2", type: "vehicle", severity: "medium", title: "Brake Temperature Warning", desc: "Rear axle brake temp 280°F. Allow cooling before Laredo descent.", location: "Encinal Rest Area", atPoint: 3, icon: "🔧" },
    ],
    voiceBrief: "Marcus, Border Patrol checkpoint at Encinal has 2+ hour delays — paperwork ready. Brake temps hot at 280°F, stop at Encinal to cool.",
  },
  "DRV-206": {
    name: "Emily Watson", vehicle: "TX-6641-CDL", phone: "+1 (817) 555-0829", initials: "EW",
    from: "Fort Worth Yard", to: "Lubbock Distribution", eta: "5h 15m",
    status: "pre_trip", riskScore: 74, ack: false, speed: 0,
    path: [
      { lat: 32.7555, lng: -97.3308, label: "Fort Worth" },
      { lat: 32.7570, lng: -97.7928, label: "Weatherford" },
      { lat: 32.7210, lng: -98.9800, label: "Mineral Wells" },
      { lat: 32.4487, lng: -99.7330, label: "Abilene" },
      { lat: 32.8800, lng: -100.9000, label: "Snyder" },
      { lat: 33.5779, lng: -101.8552, label: "Lubbock" },
    ],
    currentPos: 0,
    alerts: [
      { id: "f1", type: "weather", severity: "high", title: "Tornado Watch — West Texas", desc: "NWS Tornado Watch Abilene-Snyder-Lubbock triangle until 9PM CST.", location: "Abilene–Lubbock", atPoint: 3, icon: "🌪️" },
      { id: "f2", type: "road", severity: "medium", title: "Wind Advisory", desc: "Gusts to 60mph on US-84. High-profile vehicle rollover risk.", location: "US-84 Snyder–Lubbock", atPoint: 4, icon: "💨" },
      { id: "f3", type: "vehicle", severity: "low", title: "Tire Wear Alert", desc: "Left front steer tire tread at 5/32 in. Schedule replacement.", location: "Pre-trip", atPoint: 0, icon: "🛞" },
    ],
    voiceBrief: "Emily, tornado watch Abilene-Lubbock until 9 PM. Wind gusts 60mph on US-84 — rollover risk. Left front tire low. Be careful.",
  },
};

const RISK_ZONES = [
  { id: "rz1", lat: 30.55, lng: -95.95, label: "Severe Storms", severity: "high" },
  { id: "rz2", lat: 30.88, lng: -102.88, label: "Dust Storm", severity: "critical" },
  { id: "rz3", lat: 31.76, lng: -106.00, label: "Haboob", severity: "critical" },
  { id: "rz4", lat: 33.20, lng: -101.20, label: "Tornado Watch", severity: "high" },
  { id: "rz5", lat: 28.52, lng: -99.23, label: "Checkpoint", severity: "medium" },
  { id: "rz6", lat: 30.45, lng: -100.95, label: "Extreme Heat", severity: "high" },
];

// ─── TILE MAP ────────────────────────────────────────────────────────────────
function TileMap({ center, zoom, width, height, children, dark = false }) {
  const [drag, setDrag] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [cur, setCur] = useState({ ...center, z: zoom });
  useEffect(() => { setCur({ ...center, z: zoom }); setOffset({ x: 0, y: 0 }); }, [center.lat, center.lng, zoom]);

  const T = 256, scale = Math.pow(2, cur.z);
  const lngX = useCallback(lng => ((lng + 180) / 360) * scale * T, [scale]);
  const latY = useCallback(lat => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * scale * T; }, [scale]);
  const cx = lngX(cur.lng), cy = latY(cur.lat);
  const w2s = useCallback((lat, lng) => ({ x: lngX(lng) - cx + width / 2 + offset.x, y: latY(lat) - cy + height / 2 + offset.y }), [cx, cy, offset.x, offset.y, width, height, lngX, latY]);

  const tiles = useMemo(() => {
    const r = [], max = Math.pow(2, cur.z);
    for (let tx = Math.floor((cx - width / 2 - offset.x) / T) - 1; tx <= Math.ceil((cx + width / 2 - offset.x) / T) + 1; tx++)
      for (let ty = Math.floor((cy - height / 2 - offset.y) / T) - 1; ty <= Math.ceil((cy + height / 2 - offset.y) / T) + 1; ty++) {
        if (ty < 0 || ty >= max) continue;
        r.push({ tx: ((tx % max) + max) % max, ty, z: cur.z, sx: tx * T - cx + width / 2 + offset.x, sy: ty * T - cy + height / 2 + offset.y });
      }
    return r;
  }, [cx, cy, cur.z, width, height, offset.x, offset.y]);

  const tileUrl = dark
    ? (z, x, y) => `https://a.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}@2x.png`
    : (z, x, y) => `https://a.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}@2x.png`;

  const onDown = e => { e.preventDefault(); setDrag({ sx: e.clientX, sy: e.clientY, ox: offset.x, oy: offset.y }); };
  const onMove = e => { if (!drag) return; setOffset({ x: drag.ox + (e.clientX - drag.sx), y: drag.oy + (e.clientY - drag.sy) }); };
  const onUp = () => setDrag(null);
  const onWheel = e => { e.preventDefault(); setCur(c => ({ ...c, z: Math.max(4, Math.min(15, Math.round(c.z + (e.deltaY < 0 ? 1 : -1)))) })); setOffset({ x: 0, y: 0 }); };

  return (
    <div style={{ width, height, position: "relative", overflow: "hidden", borderRadius: dark ? 0 : 12, cursor: drag ? "grabbing" : "grab", background: dark ? "#0d1520" : "#e8e0d8" }}
      onMouseDown={onDown} onMouseMove={onMove} onMouseUp={onUp} onMouseLeave={onUp} onWheel={onWheel}>
      {tiles.map(t => <img key={`${t.z}-${t.tx}-${t.ty}`} src={tileUrl(t.z, t.tx, t.ty)} alt="" draggable={false} style={{ position: "absolute", left: t.sx, top: t.sy, width: T, height: T, pointerEvents: "none" }} onError={e => { e.target.style.opacity = 0; }} />)}
      {!dark && <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.12)", pointerEvents: "none" }} />}
      {children({ w2s, zoom: cur.z })}
      {!dark && <div style={{ position: "absolute", bottom: 16, right: 16, display: "flex", flexDirection: "column", gap: 1, zIndex: 50, borderRadius: 8, overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,0.3)" }}>
        {["+", "−"].map((s, i) => <button key={s} onClick={() => { setCur(c => ({ ...c, z: Math.max(4, Math.min(14, c.z + (i === 0 ? 1 : -1))) })); setOffset({ x: 0, y: 0 }); }} style={{ width: 36, height: 36, border: "none", background: "rgba(255,255,255,0.95)", color: "#333", fontSize: 20, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", borderBottom: i === 0 ? "1px solid #e0e0e0" : "none" }}>{s}</button>)}
      </div>}
    </div>
  );
}

// ─── VOICE BRIEF ─────────────────────────────────────────────────────────────
function VoiceBrief({ text, driverName }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const iv = useRef(null);
  const bars = useRef(Array.from({ length: 50 }, () => 4 + Math.random() * 16));
  function toggle() {
    if (playing) { clearInterval(iv.current); setPlaying(false); }
    else { setPlaying(true); setProgress(0); iv.current = setInterval(() => setProgress(p => { if (p >= 100) { clearInterval(iv.current); setPlaying(false); return 0; } return p + 1.5; }), 80); }
  }
  useEffect(() => () => clearInterval(iv.current), []);
  return (
    <div style={{ background: "linear-gradient(135deg, rgba(77,163,255,0.08), rgba(77,163,255,0.02))", border: `1px solid ${C.blueDark}44`, borderRadius: 12, padding: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div onClick={toggle} style={{ width: 40, height: 40, borderRadius: "50%", background: `linear-gradient(135deg, ${C.blue}, ${C.blueDark})`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, boxShadow: playing ? `0 0 20px ${C.blue}50` : `0 2px 8px rgba(0,0,0,0.3)` }}>
          {playing ? <svg width={14} height={14} viewBox="0 0 24 24" fill="#fff"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
          : <svg width={14} height={14} viewBox="0 0 24 24" fill="#fff"><polygon points="6,3 20,12 6,21"/></svg>}
        </div>
        <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Pre-Trip Voice Brief</div><div style={{ fontSize: 10, color: C.textMuted, marginTop: 2 }}>AI-generated • {driverName}</div></div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 2, height: 28, marginBottom: 8 }}>
        {bars.current.map((h, i) => <div key={i} style={{ width: 3, height: h, borderRadius: 2, flexShrink: 0, background: (i / bars.current.length) * 100 <= progress ? C.blue : "#1e3050", transition: "background 0.08s" }} />)}
      </div>
      <div style={{ height: 3, background: "#1e3050", borderRadius: 2, overflow: "hidden" }}><div style={{ width: `${progress}%`, height: "100%", background: `linear-gradient(90deg, ${C.blue}, ${C.teal})`, borderRadius: 2 }} /></div>
      <div style={{ marginTop: 12, fontSize: 11, color: C.textMuted, lineHeight: 1.7, fontStyle: "italic", padding: "10px 14px", background: "rgba(0,0,0,0.2)", borderRadius: 8, borderLeft: `3px solid ${C.blue}44` }}>"{text}"</div>
    </div>
  );
}

// ─── DRIVER MOBILE UI ────────────────────────────────────────────────────────
function DriverMobileUI({ driver, driverId, sentAlerts, onClose, onAck }) {
  const [mobileView, setMobileView] = useState("alerts"); // alerts, map, account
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
            {/* Vehicle card */}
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

// ─── BROADCAST MODAL (with per-alert selection) ──────────────────────────────
function BroadcastModal({ onClose, drivers, onSend }) {
  const [msg, setMsg] = useState("");
  const [phase, setPhase] = useState("compose");
  const [sel, setSel] = useState(Object.keys(drivers));
  const [sevFilter, setSevFilter] = useState("all"); // all, critical, high, medium, low
  // Per-alert selection: { driverId: { alertId: true/false } }
  const [alertSel, setAlertSel] = useState(() => {
    const init = {};
    Object.entries(drivers).forEach(([id, d]) => {
      init[id] = {};
      d.alerts.forEach(a => { init[id][a.id] = true; }); // all selected by default
    });
    return init;
  });
  const [expandedDriver, setExpandedDriver] = useState(null);

  const toggleDriver = id => setSel(p => p.includes(id) ? p.filter(d => d !== id) : [...p, id]);
  const toggleAlert = (driverId, alertId) => setAlertSel(p => ({ ...p, [driverId]: { ...p[driverId], [alertId]: !p[driverId]?.[alertId] } }));
  const selectAllAlerts = (driverId) => setAlertSel(p => { const next = { ...p, [driverId]: {} }; drivers[driverId].alerts.forEach(a => { next[driverId][a.id] = true; }); return next; });
  const deselectAllAlerts = (driverId) => setAlertSel(p => ({ ...p, [driverId]: {} }));

  // Filter by severity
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
    // Auto-select drivers that have matching alerts
    const driverIds = Object.entries(next).filter(([id, alerts]) => Object.values(alerts).some(v => v)).map(([id]) => id);
    setSel(driverIds);
  };

  const totalSelectedAlerts = sel.reduce((acc, id) => acc + (drivers[id]?.alerts.filter(a => alertSel[id]?.[a.id]).length || 0), 0);

  function handleSend() {
    setPhase("sending");
    // Build selected alerts per driver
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
                  {/* Driver row */}
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}
                    onClick={() => setExpandedDriver(isExpanded ? null : id)}>
                    {/* Checkbox */}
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

                  {/* Expanded alert list */}
                  {isExpanded && (
                    <div style={{ borderTop: `1px solid ${C.border}`, padding: "8px 14px 12px" }}>
                      {/* Select all / none */}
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
                            {/* Alert checkbox */}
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

            {/* Drivers with no alerts */}
            {Object.entries(drivers).filter(([, d]) => d.alerts.length === 0).map(([id, d]) => (
              <div key={id} style={{ background: C.bg, border: `1px solid ${C.borderLight}`, borderRadius: 12, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 10, opacity: 0.5 }}>
                <div style={{ width: 20, height: 20, borderRadius: 4, border: `2px solid ${C.border}`, flexShrink: 0 }} />
                <span style={{ fontSize: 13, color: C.textDim }}>{d.name}</span>
                <span style={{ fontSize: 10, color: C.textDim, marginLeft: "auto" }}>No alerts</span>
              </div>
            ))}
          </div>

          {/* Footer: Message + Send */}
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

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [drivers, setDrivers] = useState(ROUTES);
  const [selected, setSelected] = useState(null);
  const [showBC, setShowBC] = useState(false);
  const [time, setTime] = useState(new Date());
  const [ackAnim, setAckAnim] = useState(null);
  // Driver mobile view state
  const [driverMobile, setDriverMobile] = useState(null); // { driverId, sentAlerts }
  const [sentAlertLog, setSentAlertLog] = useState({}); // { driverId: [alerts] }

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);

  const total = Object.keys(drivers).length;
  const critical = Object.values(drivers).filter(d => d.riskScore >= 80).length;
  const pending = Object.values(drivers).filter(d => !d.ack && d.alerts.length > 0).length;
  const avg = Math.round(Object.values(drivers).reduce((a, d) => a + d.riskScore, 0) / total);
  const alertCount = Object.values(drivers).reduce((a, d) => a + d.alerts.length, 0);

  function handleAck(id) { setAckAnim(id); setTimeout(() => { setDrivers(p => ({ ...p, [id]: { ...p[id], ack: true } })); setAckAnim(null); }, 800); }

  function handleBroadcastSend(selectedAlertMap) {
    // selectedAlertMap: { driverId: [alert, alert, ...] }
    const log = {};
    Object.entries(selectedAlertMap).forEach(([id, alerts]) => {
      log[id] = alerts.map(a => ({ ...a, sentAt: new Date().toISOString() }));
    });
    setSentAlertLog(prev => {
      const next = { ...prev };
      Object.keys(log).forEach(id => { next[id] = [...(next[id] || []), ...log[id]]; });
      return next;
    });
  }

  const [detailAlertSel, setDetailAlertSel] = useState({});

  // Reset detail alert selection when selected driver changes
  useEffect(() => {
    if (selected && drivers[selected]) {
      const init = {};
      drivers[selected].alerts.forEach(a => { init[a.id] = true; });
      setDetailAlertSel(init);
    }
  }, [selected]);

  function handleBroadcastClose() {
    setShowBC(false);
    // If alerts were sent, open driver mobile for the first driver with alerts
    const driverWithAlerts = Object.entries(sentAlertLog).find(([id, alerts]) => alerts && alerts.length > 0);
    if (driverWithAlerts) {
      setDriverMobile({ driverId: driverWithAlerts[0] });
    }
  }

  function handleDriverAckFromMobile(driverId, alertId) {
    setDrivers(p => ({ ...p, [driverId]: { ...p[driverId], ack: true } }));
  }

  // Send from detail view — accepts selected alert IDs
  function handleSendFromDetail(driverId, selectedAlertIds) {
    const d = drivers[driverId];
    const alerts = d.alerts.filter(a => selectedAlertIds.includes(a.id)).map(a => ({ ...a, sentAt: new Date().toISOString() }));
    if (alerts.length === 0) return;
    setSentAlertLog(prev => ({ ...prev, [driverId]: [...(prev[driverId] || []), ...alerts] }));
    setDriverMobile({ driverId });
  }

  // ═════════════ DRIVER DETAIL VIEW ═════════════
  if (selected) {
    const d = drivers[selected];
    const lats = d.path.map(p => p.lat), lngs = d.path.map(p => p.lng);
    const rc = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
    const span = Math.max(Math.max(...lats) - Math.min(...lats), Math.max(...lngs) - Math.min(...lngs));
    const rz = span > 6 ? 6 : span > 3 ? 7 : span > 1.5 ? 8 : 9;
    const rcol = riskColor(d.riskScore);

    return (
      <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: C.bg, color: C.text, fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
        <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "10px 20px", display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
          <div onClick={() => setSelected(null)} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: C.blue, fontSize: 12, fontWeight: 600, padding: "6px 14px", borderRadius: 8, background: C.blueBg, border: `1px solid ${C.blueDark}33` }}>
            <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg> Fleet
          </div>
          <div style={{ width: 1, height: 28, background: C.border }} />
          <div style={{ flex: 1 }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><span style={{ fontSize: 16, fontWeight: 700 }}>{d.name}</span><span style={{ fontSize: 11, color: C.textMuted, background: C.bg, padding: "2px 8px", borderRadius: 4 }}>{selected}</span></div><div style={{ fontSize: 11, color: C.textMuted, marginTop: 3 }}>{d.from} → {d.to} • ETA {d.eta}</div></div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "center" }}><div style={{ fontSize: 28, fontWeight: 800, color: rcol, lineHeight: 1 }}>{d.riskScore}</div><div style={{ fontSize: 8, color: C.textDim, letterSpacing: 1.5, marginTop: 2 }}>RISK</div></div>
            <div style={{ padding: "8px 16px", borderRadius: 10, fontSize: 11, fontWeight: 700, background: d.ack ? C.greenBg : C.redBg, color: d.ack ? C.green : C.red }}>{d.ack ? "✓ ACK" : "⏳ PENDING"}</div>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column", overflow: "auto" }}>
            <TileMap center={rc} zoom={rz} width={driverMobile ? 580 : 780} height={370}>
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
            {!d.ack && <button onClick={() => handleAck(selected)} style={{ width: "100%", marginTop: 12, padding: 14, borderRadius: 12, border: "none", cursor: "pointer", background: ackAnim === selected ? C.green : `linear-gradient(135deg, ${C.green}, ${C.greenDark})`, color: "#fff", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {ackAnim === selected ? "✓ Acknowledged" : <><svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg> Simulate Acknowledgement</>}
            </button>}
          </div>

          <div style={{ width: driverMobile ? 240 : 360, background: C.surface, borderLeft: `1px solid ${C.border}`, overflow: "auto", padding: 16, flexShrink: 0, transition: "width 0.3s" }}>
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
                    {/* Checkbox */}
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
              <button onClick={() => handleSendFromDetail(selected, d.alerts.filter(a => detailAlertSel[a.id]).map(a => a.id))}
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

        {/* Driver Mobile Overlay */}
        {driverMobile && <DriverMobileUI driver={drivers[driverMobile.driverId]} driverId={driverMobile.driverId} sentAlerts={sentAlertLog[driverMobile.driverId] || []} onClose={() => setDriverMobile(null)} onAck={handleDriverAckFromMobile} />}
        {showBC && <BroadcastModal onClose={handleBroadcastClose} drivers={drivers} onSend={handleBroadcastSend} />}
      </div>
    );
  }

  // ═════════════ FLEET OVERVIEW ═════════════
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
          <button onClick={() => setShowBC(true)} style={{ padding: "8px 20px", borderRadius: 10, border: "none", background: `linear-gradient(135deg, ${C.blue}, ${C.blueDark})`, color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, boxShadow: `0 2px 16px ${C.blue}35` }}>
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
        <div style={{ width: 340, borderRight: `1px solid ${C.border}`, overflow: "auto", background: C.surface, flexShrink: 0 }}>
          <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}><span style={{ fontSize: 11, fontWeight: 700 }}>DRIVERS</span><span style={{ fontSize: 10, color: C.textMuted }}>{total} active</span></div>
          {Object.entries(drivers).sort(([, a], [, b]) => b.riskScore - a.riskScore).map(([id, d]) => {
            const col = riskColor(d.riskScore);
            return (
              <div key={id} onClick={() => setSelected(id)} style={{ padding: "14px 16px", cursor: "pointer", borderBottom: `1px solid ${C.borderLight}` }}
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

        <div style={{ flex: 1, padding: 12, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div><div style={{ fontSize: 14, fontWeight: 700 }}>Fleet Overview — Texas & Oklahoma</div><div style={{ fontSize: 10, color: C.textMuted }}>Click driver pins to view route details</div></div>
            <div style={{ display: "flex", gap: 14, fontSize: 10 }}>{[["Critical", C.red], ["High", C.orange], ["Moderate", C.amber], ["Low", C.green]].map(([l, c]) => <span key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: c }} /><span style={{ color: C.textMuted }}>{l}</span></span>)}</div>
          </div>
          <div style={{ flex: 1 }}>
            <TileMap center={{ lat: 31.0, lng: -99.5 }} zoom={6} width={900} height={520}>
              {({ w2s, zoom }) => (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {RISK_ZONES.map(z => { const sp = w2s(z.lat, z.lng); const r = Math.max(16, zoom * 4); const zc = z.severity === "critical" ? C.red : z.severity === "high" ? C.orange : C.amber; if (sp.x < -80 || sp.x > 980 || sp.y < -80 || sp.y > 600) return null; return <div key={z.id} style={{ position: "absolute", left: sp.x - r, top: sp.y - r, width: r * 2, height: r * 2 }}><div style={{ width: "100%", height: "100%", borderRadius: "50%", background: `${zc}15`, border: `1.5px dashed ${zc}40`, animation: "pulse 3s infinite" }} /><div style={{ position: "absolute", top: -16, left: "50%", transform: "translateX(-50%)", fontSize: 9, color: "#fff", fontWeight: 700, whiteSpace: "nowrap", background: `${zc}cc`, padding: "2px 6px", borderRadius: 3, textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}>{z.label}</div></div>; })}
                  <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
                    {Object.entries(drivers).map(([id, drv]) => { const col = riskColor(drv.riskScore); return <g key={id}><polyline points={drv.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /><polyline points={drv.path.map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" opacity={0.6} strokeDasharray={drv.status === "pre_trip" ? "6 4" : "none"} /><polyline points={drv.path.slice(0, drv.currentPos + 1).map(pt => { const s = w2s(pt.lat, pt.lng); return `${s.x},${s.y}`; }).join(" ")} fill="none" stroke={col} strokeWidth={3.5} strokeLinecap="round" /></g>; })}
                  </svg>
                  {Object.entries(drivers).map(([id, drv]) => { const pos = drv.path[drv.currentPos]; const sp = w2s(pos.lat, pos.lng); const col = riskColor(drv.riskScore); if (sp.x < -40 || sp.x > 960 || sp.y < -40 || sp.y > 560) return null; return <div key={id} onClick={() => setSelected(id)} style={{ position: "absolute", left: sp.x, top: sp.y, transform: "translate(-50%,-100%)", pointerEvents: "auto", cursor: "pointer", zIndex: 15 }}><svg width={36} height={46} viewBox="0 0 40 52" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.4))" }}><path d="M20 0C8.95 0 0 8.95 0 20c0 15 20 32 20 32s20-17 20-32C40 8.95 31.05 0 20 0z" fill={col}/><circle cx="20" cy="18" r="10" fill="white"/></svg><div style={{ position: "absolute", top: 6, left: 8, width: 20, height: 20, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11 }}>🚛</div>{drv.ack && <div style={{ position: "absolute", top: -4, right: -4, width: 16, height: 16, borderRadius: "50%", background: C.green, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center" }}><svg width={8} height={8} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg></div>}{!drv.ack && drv.alerts.length > 0 && <div style={{ position: "absolute", top: -4, right: -4, width: 16, height: 16, borderRadius: "50%", background: C.red, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", animation: "pulse 1s infinite" }}><span style={{ fontSize: 8, color: "#fff", fontWeight: 800 }}>{drv.alerts.length}</span></div>}<div style={{ position: "absolute", top: 46, left: "50%", transform: "translateX(-50%)", background: "white", padding: "3px 8px", borderRadius: 4, whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}><div style={{ fontSize: 9, fontWeight: 700, color: "#333", textAlign: "center" }}>{id}</div><div style={{ fontSize: 7, color: "#888", textAlign: "center" }}>{drv.name.split(" ")[0]}</div></div></div>; })}
                </div>
              )}
            </TileMap>
          </div>
        </div>

        <div style={{ width: 300, borderLeft: `1px solid ${C.border}`, overflow: "auto", background: C.surface, padding: 16, flexShrink: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>LIVE ALERTS</div>
          <div style={{ fontSize: 10, color: C.textMuted, marginBottom: 14 }}>Click to view driver</div>
          {Object.entries(drivers).flatMap(([id, d]) => d.alerts.map(a => ({ ...a, driverId: id, driverName: d.name }))).sort((a, b) => ({ critical: 0, high: 1, medium: 2, low: 3 }[a.severity] - { critical: 0, high: 1, medium: 2, low: 3 }[b.severity])).map(a => (
            <div key={a.id} onClick={() => setSelected(a.driverId)} style={{ cursor: "pointer", marginBottom: 6 }}>
              <div style={{ background: C.bg, border: `1px solid ${C.borderLight}`, borderLeft: `3px solid ${sevColor(a.severity)}`, borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}><span style={{ fontSize: 14 }}>{a.icon}</span><span style={{ fontSize: 11, fontWeight: 700, color: C.text, flex: 1 }}>{a.title}</span><span style={{ fontSize: 8, fontWeight: 800, color: sevColor(a.severity), textTransform: "uppercase" }}>{a.severity}</span></div>
                <div style={{ fontSize: 9, color: C.textDim, marginLeft: 20 }}>{a.driverName}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {driverMobile && <DriverMobileUI driver={drivers[driverMobile.driverId]} driverId={driverMobile.driverId} sentAlerts={sentAlertLog[driverMobile.driverId] || []} onClose={() => setDriverMobile(null)} onAck={handleDriverAckFromMobile} />}
      {showBC && <BroadcastModal onClose={handleBroadcastClose} drivers={drivers} onSend={handleBroadcastSend} />}
    </div>
  );
}

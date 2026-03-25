import { useState, useEffect, useRef } from "react";
import { C } from "../constants/theme";

export default function VoiceBrief({ text, driverName }) {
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

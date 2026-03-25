import { useState, useEffect, useCallback, useMemo } from "react";

export default function TileMap({ center, zoom, width, height, children, dark = false }) {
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

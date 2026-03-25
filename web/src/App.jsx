import { useState, useEffect } from "react";
import { ROUTES } from "./data/routes";
import FleetOverview from "./components/FleetOverview";
import DriverDetail from "./components/DriverDetail";
import DriverMobileUI from "./components/DriverMobileUI";
import BroadcastModal from "./components/BroadcastModal";

export default function App() {
  const [drivers, setDrivers] = useState(ROUTES);
  const [selected, setSelected] = useState(null);
  const [showBC, setShowBC] = useState(false);
  const [time, setTime] = useState(new Date());
  const [ackAnim, setAckAnim] = useState(null);
  const [driverMobile, setDriverMobile] = useState(null);
  const [sentAlertLog, setSentAlertLog] = useState({});

  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t); }, []);

  function handleAck(id) {
    setAckAnim(id);
    setTimeout(() => { setDrivers(p => ({ ...p, [id]: { ...p[id], ack: true } })); setAckAnim(null); }, 800);
  }

  function handleBroadcastSend(selectedAlertMap) {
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

  function handleBroadcastClose() {
    setShowBC(false);
    const driverWithAlerts = Object.entries(sentAlertLog).find(([, alerts]) => alerts && alerts.length > 0);
    if (driverWithAlerts) {
      setDriverMobile({ driverId: driverWithAlerts[0] });
    }
  }

  function handleDriverAckFromMobile(driverId) {
    setDrivers(p => ({ ...p, [driverId]: { ...p[driverId], ack: true } }));
  }

  function handleSendFromDetail(driverId, selectedAlertIds, audioUrl = null) {
    const d = drivers[driverId];
    const alerts = d.alerts.filter(a => selectedAlertIds.includes(a.id)).map(a => ({ ...a, sentAt: new Date().toISOString() }));
    if (alerts.length === 0) return;
    setSentAlertLog(prev => ({ ...prev, [driverId]: [...(prev[driverId] || []), ...alerts] }));
    setDriverMobile({ driverId, audioUrl });
  }

  return (
    <>
      {selected ? (
        <DriverDetail
          driver={drivers[selected]}
          driverId={selected}
          onBack={() => setSelected(null)}
          onAck={handleAck}
          ackAnim={ackAnim}
          hasMobileOpen={!!driverMobile}
          onSendToDriver={handleSendFromDetail}
        />
      ) : (
        <FleetOverview
          drivers={drivers}
          time={time}
          onSelectDriver={setSelected}
          onOpenBroadcast={() => setShowBC(true)}
        />
      )}

      {driverMobile && (
        <DriverMobileUI
          driver={drivers[driverMobile.driverId]}
          driverId={driverMobile.driverId}
          sentAlerts={sentAlertLog[driverMobile.driverId] || []}
          audioUrl={driverMobile.audioUrl}
          onClose={() => setDriverMobile(null)}
          onAck={handleDriverAckFromMobile}
        />
      )}

      {showBC && (
        <BroadcastModal
          onClose={handleBroadcastClose}
          drivers={drivers}
          onSend={handleBroadcastSend}
        />
      )}
    </>
  );
}

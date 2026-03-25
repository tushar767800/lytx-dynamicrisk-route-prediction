using System.Collections.Concurrent;
using Lytx.drpca.api.Models;

namespace Lytx.drpca.api.Services;

public class FleetDataService
{
    private readonly Dictionary<string, DriverInfo> _drivers;
    private readonly Dictionary<string, RiskZone> _riskZones;
    private readonly Dictionary<string, (string DriverId, RouteAlert Alert)> _alertIndex;
    private readonly ConcurrentDictionary<string, List<SentAlertRecord>> _sentAlerts = new();
    private readonly ConcurrentDictionary<string, HashSet<string>> _acknowledgedIds = new();

    public FleetDataService()
    {
        _drivers = SeedDrivers();
        _riskZones = SeedRiskZones();
        _alertIndex = BuildAlertIndex(_drivers);
    }

    public FleetOverviewResponse GetFleetOverview()
    {
        var all = _drivers.Values;
        return new FleetOverviewResponse
        {
            TotalDrivers = _drivers.Count,
            CriticalCount = all.Count(d => d.RiskScore >= 80),
            PendingAckCount = all.Count(d => !d.Acknowledged && d.Alerts.Count > 0),
            AverageRiskScore = all.Any() ? (int)all.Average(d => d.RiskScore) : 0,
            TotalAlerts = all.Sum(d => d.Alerts.Count),
            Drivers = all.ToList(),
            RiskZones = _riskZones.Values.ToList()
        };
    }

    public DriverInfo? GetDriver(string id) => _drivers.GetValueOrDefault(id);

    public SentAlertRecord RecordDispatch(
        string driverId, List<string>? alertIds, string? briefText, string? audioUrl)
    {
        var driver = GetDriver(driverId)
            ?? throw new KeyNotFoundException($"Driver {driverId} not found");

        var alerts = alertIds?.Count > 0
            ? driver.Alerts.Where(a => alertIds.Contains(a.Id)).ToList()
            : driver.Alerts;

        var record = new SentAlertRecord
        {
            DriverId = driverId,
            DriverName = driver.Name,
            Alerts = alerts,
            VoiceBriefText = briefText,
            AudioUrl = audioUrl,
            SentAt = DateTime.UtcNow
        };

        _sentAlerts.AddOrUpdate(driverId,
            _ => new() { record },
            (_, list) => { list.Add(record); return list; });
        return record;
    }

    public List<SentAlertRecord> GetDispatchedAlerts(string driverId) =>
        _sentAlerts.TryGetValue(driverId, out var list) ? list : new();

    public AckResult Acknowledge(string driverId, List<string>? alertIds)
    {
        var driver = GetDriver(driverId)
            ?? throw new KeyNotFoundException($"Driver {driverId} not found");

        var acked = _acknowledgedIds.GetOrAdd(driverId, _ => new HashSet<string>());
        if (alertIds?.Count > 0)
            foreach (var id in alertIds) acked.Add(id);
        else
            foreach (var a in driver.Alerts) acked.Add(a.Id);

        return new AckResult
        {
            DriverId = driverId,
            AcknowledgedAlertIds = acked.ToList(),
            TotalAlerts = driver.Alerts.Count,
            FullyAcknowledged = driver.Alerts.Count > 0 && acked.Count >= driver.Alerts.Count,
            AcknowledgedAt = DateTime.UtcNow
        };
    }

    // ── Helpers ──

    private static Dictionary<string, (string, RouteAlert)> BuildAlertIndex(
        Dictionary<string, DriverInfo> drivers)
    {
        var idx = new Dictionary<string, (string, RouteAlert)>();
        foreach (var (dId, d) in drivers)
            foreach (var a in d.Alerts) idx[a.Id] = (dId, a);
        return idx;
    }

    // ── Seed data ──

    private static Dictionary<string, DriverInfo> SeedDrivers() => new()
    {
        ["DRV-201"] = new()
        {
            DriverId = "DRV-201",
            Name = "Jake Morrison",
            Initials = "JM",
            Vehicle = "TX-4821-CDL",
            Phone = "+1 (214) 555-0147",
            From = "Dallas Hub",
            To = "Houston Depot",
            Eta = "3h 45m",
            Status = "in_transit",
            RiskScore = 82,
            Acknowledged = false,
            Speed = 62,
            CurrentPos = 3,
            Path = new() { new(32.7767, -96.7970, "Dallas"), new(32.4487, -96.8503, "Waxahachie"), new(31.7619, -96.3700, "Corsicana"), new(31.0982, -96.1114, "Bryan"), new(30.6280, -96.3344, "College Station"), new(30.2672, -95.7588, "Conroe"), new(29.7604, -95.3698, "Houston") },
            Alerts = new()
            {
                new() { Id="a1", Type="weather", Severity="high", Title="Severe Thunderstorm Warning", Description="NWS: 60mph gusts, large hail I-45 Bryan-Conroe. Flash flood watch until 8PM CST.", Location="I-45 Bryan to Conroe", AtPoint=4, Icon="⛈️" },
                new() { Id="a2", Type="road", Severity="medium", Title="Construction Zone", Description="I-45 SB reduced to 1 lane near Huntsville. 25-40 min delay.", Location="Huntsville I-45", AtPoint=5, Icon="🚧" },
                new() { Id="a3", Type="fatigue", Severity="low", Title="HOS Compliance Alert", Description="Approaching 8-hour window. Mandatory 30-min break before Houston metro.", Location="Conroe Travel Center", AtPoint=5, Icon="⏱️" },
            },
            VoiceBrief = "Jake, severe thunderstorm warning I-45 Bryan to Conroe.",
        },
        ["DRV-202"] = new()
        {
            DriverId = "DRV-202",
            Name = "Maria Santos",
            Initials = "MS",
            Vehicle = "TX-7293-CDL",
            Phone = "+1 (713) 555-0238",
            From = "Houston Depot",
            To = "San Antonio DC",
            Eta = "2h 55m",
            Status = "in_transit",
            RiskScore = 45,
            Acknowledged = true,
            Speed = 58,
            CurrentPos = 2,
            Path = new() { new(29.7604, -95.3698, "Houston"), new(29.5688, -95.6500, "Sugar Land"), new(29.4602, -96.1003, "Columbus"), new(29.5730, -96.6500, "Hallettsville"), new(29.5737, -97.1503, "Gonzales"), new(29.4241, -98.4936, "San Antonio") },
            Alerts = new()
            {
                new() { Id="b1", Type="traffic", Severity="medium", Title="Livestock on Highway", Description="Loose cattle US-90A Hallettsville. Two lanes blocked.", Location="US-90A Hallettsville", AtPoint=3, Icon="🐄" },
            },
            VoiceBrief = "Maria, loose cattle US-90A near Hallettsville.",
        },
        ["DRV-203"] = new()
        {
            DriverId = "DRV-203",
            Name = "Tyler Richardson",
            Initials = "TR",
            Vehicle = "TX-5510-CDL",
            Phone = "+1 (512) 555-0391",
            From = "Austin Terminal",
            To = "El Paso Warehouse",
            Eta = "7h 20m",
            Status = "pre_trip",
            RiskScore = 91,
            Acknowledged = false,
            Speed = 0,
            CurrentPos = 0,
            Path = new() { new(30.2672, -97.7431, "Austin"), new(30.5083, -97.8206, "Cedar Park"), new(30.6686, -98.6826, "Marble Falls"), new(30.5083, -99.7700, "Junction"), new(30.4515, -100.4467, "Sonora"), new(30.4436, -101.3508, "Ozona"), new(30.8800, -102.8800, "Fort Stockton"), new(31.7619, -106.4850, "El Paso") },
            Alerts = new()
            {
                new() { Id="c1", Type="weather", Severity="critical", Title="Dust Storm — Zero Visibility", Description="NWS Dust Storm I-10 Fort Stockton to El Paso. ZERO visibility. Multiple pileups.", Location="I-10 Fort Stockton–El Paso", AtPoint=6, Icon="🌪️" },
                new() { Id="c2", Type="road", Severity="high", Title="Bridge Weight Restriction", Description="Pecos River Bridge 40 ton limit. Load 38 tons.", Location="Pecos River Bridge", AtPoint=6, Icon="🌉" },
                new() { Id="c3", Type="weather", Severity="high", Title="Extreme Heat Advisory", Description="Heat index 115°F West Texas. Engine overheating risk.", Location="West Texas", AtPoint=5, Icon="🌡️" },
                new() { Id="c4", Type="fatigue", Severity="medium", Title="Long Haul — Dual Rest", Description="7+ hour route, two 30-min breaks required.", Location="Route-wide", AtPoint=3, Icon="😴" },
            },
            VoiceBrief = "Tyler, CRITICAL: dust storm zero visibility I-10. No travel advised.",
        },
        ["DRV-204"] = new()
        {
            DriverId = "DRV-204",
            Name = "Ashley Chen",
            Initials = "AC",
            Vehicle = "TX-3387-CDL",
            Phone = "+1 (469) 555-0582",
            From = "Dallas Hub",
            To = "Oklahoma City Terminal",
            Eta = "3h 10m",
            Status = "in_transit",
            RiskScore = 35,
            Acknowledged = true,
            Speed = 71,
            CurrentPos = 4,
            Path = new() { new(32.7767, -96.7970, "Dallas"), new(33.0198, -96.9987, "Frisco"), new(33.4539, -96.9237, "Sherman"), new(33.9137, -96.6200, "Durant"), new(34.1954, -97.1436, "Ardmore"), new(34.7500, -97.3300, "Norman"), new(35.4676, -97.5164, "Oklahoma City") },
            Alerts = new(),
            VoiceBrief = "Ashley, all clear to Oklahoma City.",
        },
        ["DRV-205"] = new()
        {
            DriverId = "DRV-205",
            Name = "Marcus Johnson",
            Initials = "MJ",
            Vehicle = "TX-8814-CDL",
            Phone = "+1 (210) 555-0673",
            From = "San Antonio DC",
            To = "Laredo Border Hub",
            Eta = "2h 30m",
            Status = "in_transit",
            RiskScore = 68,
            Acknowledged = false,
            Speed = 55,
            CurrentPos = 1,
            Path = new() { new(29.4241, -98.4936, "San Antonio"), new(29.2300, -98.7200, "Lytle"), new(28.9487, -98.9861, "Pearsall"), new(28.5214, -99.2342, "Encinal"), new(27.5036, -99.5076, "Laredo") },
            Alerts = new()
            {
                new() { Id="e1", Type="road", Severity="high", Title="Border Checkpoint Delays", Description="I-35 south Encinal — 2+ hour commercial delays.", Location="I-35 Encinal", AtPoint=3, Icon="🛂" },
                new() { Id="e2", Type="vehicle", Severity="medium", Title="Brake Temperature Warning", Description="Rear axle 280°F. Cool before Laredo descent.", Location="Encinal Rest Area", AtPoint=3, Icon="🔧" },
            },
            VoiceBrief = "Marcus, checkpoint Encinal 2+ hour delays. Brakes hot at 280°F.",
        },
        ["DRV-206"] = new()
        {
            DriverId = "DRV-206",
            Name = "Emily Watson",
            Initials = "EW",
            Vehicle = "TX-6641-CDL",
            Phone = "+1 (817) 555-0829",
            From = "Fort Worth Yard",
            To = "Lubbock Distribution",
            Eta = "5h 15m",
            Status = "pre_trip",
            RiskScore = 74,
            Acknowledged = false,
            Speed = 0,
            CurrentPos = 0,
            Path = new() { new(32.7555, -97.3308, "Fort Worth"), new(32.7570, -97.7928, "Weatherford"), new(32.7210, -98.9800, "Mineral Wells"), new(32.4487, -99.7330, "Abilene"), new(32.8800, -100.9000, "Snyder"), new(33.5779, -101.8552, "Lubbock") },
            Alerts = new()
            {
                new() { Id="f1", Type="weather", Severity="high", Title="Tornado Watch", Description="NWS Abilene-Snyder-Lubbock until 9PM CST.", Location="Abilene–Lubbock", AtPoint=3, Icon="🌪️" },
                new() { Id="f2", Type="road", Severity="medium", Title="Wind Advisory", Description="60mph gusts US-84. Rollover risk.", Location="US-84 Snyder–Lubbock", AtPoint=4, Icon="💨" },
                new() { Id="f3", Type="vehicle", Severity="low", Title="Tire Wear Alert", Description="Left front tread 5/32 in.", Location="Pre-trip", AtPoint=0, Icon="🛞" },
            },
            VoiceBrief = "Emily, tornado watch Abilene-Lubbock. 60mph gusts US-84.",
        },
    };

    private static Dictionary<string, RiskZone> SeedRiskZones() => new()
    {
        ["rz1"] = new() { Id = "rz1", Lat = 30.55, Lng = -95.95, Label = "Severe Storms", Severity = "high", RadiusKm = 40 },
        ["rz2"] = new() { Id = "rz2", Lat = 30.88, Lng = -102.88, Label = "Dust Storm", Severity = "critical", RadiusKm = 50 },
        ["rz3"] = new() { Id = "rz3", Lat = 31.76, Lng = -106.00, Label = "Haboob", Severity = "critical", RadiusKm = 35 },
        ["rz4"] = new() { Id = "rz4", Lat = 33.20, Lng = -101.20, Label = "Tornado Watch", Severity = "high", RadiusKm = 60 },
        ["rz5"] = new() { Id = "rz5", Lat = 28.52, Lng = -99.23, Label = "Checkpoint", Severity = "medium", RadiusKm = 20 },
        ["rz6"] = new() { Id = "rz6", Lat = 30.45, Lng = -100.95, Label = "Extreme Heat", Severity = "high", RadiusKm = 45 },
    };
}

public class AckResult
{
    public string DriverId { get; set; } = string.Empty;
    public List<string> AcknowledgedAlertIds { get; set; } = new();
    public int TotalAlerts { get; set; }
    public bool FullyAcknowledged { get; set; }
    public DateTime AcknowledgedAt { get; set; }
}


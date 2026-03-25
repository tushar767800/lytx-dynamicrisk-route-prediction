namespace Lytx.drpca.api.Models;

// ─── Geo ─────────────────────────────────────────────────────────────

public record GeoPoint(double Lat, double Lng, string? Label = null);

// ─── Driver ──────────────────────────────────────────────────────────

public class DriverInfo
{
    public string DriverId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Initials { get; set; } = string.Empty;
    public string Vehicle { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
    public string To { get; set; } = string.Empty;
    public string Eta { get; set; } = string.Empty;
    public string Status { get; set; } = "in_transit";
    public int RiskScore { get; set; }
    public bool Acknowledged { get; set; }
    public int Speed { get; set; }
    public List<GeoPoint> Path { get; set; } = new();
    public int CurrentPos { get; set; }
    public List<RouteAlert> Alerts { get; set; } = new();
    public string? VoiceBrief { get; set; }
}

// ─── Alert ───────────────────────────────────────────────────────────

public class RouteAlert
{
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string Severity { get; set; } = "medium";
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public int AtPoint { get; set; }
    public string Icon { get; set; } = "⚠️";
}

// ─── Risk zone ───────────────────────────────────────────────────────

public class RiskZone
{
    public string Id { get; set; } = string.Empty;
    public double Lat { get; set; }
    public double Lng { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Severity { get; set; } = "medium";
    public double RadiusKm { get; set; } = 30;
}

// ─── Fleet overview response ─────────────────────────────────────────

public class FleetOverviewResponse
{
    public int TotalDrivers { get; set; }
    public int CriticalCount { get; set; }
    public int PendingAckCount { get; set; }
    public int AverageRiskScore { get; set; }
    public int TotalAlerts { get; set; }
    public List<DriverInfo> Drivers { get; set; } = new();
    public List<RiskZone> RiskZones { get; set; } = new();
}

// ─── Dispatch ────────────────────────────────────────────────────────

public class DispatchRequest
{
    public string DriverId { get; set; } = string.Empty;
    public List<string>? AlertIds { get; set; }
    public string? VoiceBriefText { get; set; }
    public string? AudioUrl { get; set; }
}

public class SentAlertRecord
{
    public string DriverId { get; set; } = string.Empty;
    public string DriverName { get; set; } = string.Empty;
    public List<RouteAlert> Alerts { get; set; } = new();
    public string? VoiceBriefText { get; set; }
    public string? AudioUrl { get; set; }
    public DateTime SentAt { get; set; }
}

// ─── Acknowledge ─────────────────────────────────────────────────────

public class AcknowledgeRequest
{
    public string DriverId { get; set; } = string.Empty;
    public List<string>? AlertIds { get; set; }
}

// ─── Brief with driver context ───────────────────────────────────────

public class DriverBriefRequest
{
    public List<string>? AlertIds { get; set; }
    public string? AdditionalContext { get; set; }
}

// ─── Broadcast ───────────────────────────────────────────────────────

public class BroadcastRequest
{
    public List<BroadcastDriverInput> Drivers { get; set; } = new();
    public string? AdditionalMessage { get; set; }
}

public class BroadcastDriverInput
{
    public string DriverId { get; set; } = string.Empty;
    public List<string>? AlertIds { get; set; }
}

public class BroadcastResponse
{
    public int TotalRequested { get; set; }
    public int Succeeded { get; set; }
    public int Failed { get; set; }
    public List<BroadcastDriverResult> Results { get; set; } = new();
}

public class BroadcastDriverResult
{
    public string DriverId { get; set; } = string.Empty;
    public string? DriverName { get; set; }
    public bool Success { get; set; }
    public string? Summary { get; set; }
    public string? RiskLevel { get; set; }
    public string? AudioUrl { get; set; }
    public int AlertCount { get; set; }
    public string? Error { get; set; }
}

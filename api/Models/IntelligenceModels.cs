namespace Lytx.drpca.api.Models;

// ─── Bedrock Summarize ───────────────────────────────────────────────

public class SummarizeRequest
{
    public string Context { get; set; } = string.Empty;
    public string DriverName { get; set; } = "Driver";
}

public class SummarizeResponse
{
    public string RiskLevel { get; set; } = "MEDIUM";
    public string Summary { get; set; } = string.Empty;
    public List<RiskItem> Risks { get; set; } = new();
    public string? AudioUrl { get; set; }
}

public class RiskItem
{
    public string Type { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Severity { get; set; } = "medium";
}

// ─── Polly TTS ───────────────────────────────────────────────────────

public class TextToSpeechRequest
{
    public string Text { get; set; } = string.Empty;
}

public class TextToSpeechResponse
{
    public string AudioUrl { get; set; } = string.Empty;
    public string S3Key { get; set; } = string.Empty;
    public string Format { get; set; } = "ogg";
    public long SizeBytes { get; set; }
    public double EstimatedDurationSec { get; set; }
}

// ─── Full Pipeline ───────────────────────────────────────────────────

public class FullBriefRequest
{
    public string Context { get; set; } = string.Empty;
    public string DriverName { get; set; } = "Driver";
}

public class FullBriefResponse
{
    public string RiskLevel { get; set; } = "MEDIUM";
    public string Summary { get; set; } = string.Empty;
    public List<RiskItem> Risks { get; set; } = new();
    public string? AudioUrl { get; set; }
    public double? AudioDurationSec { get; set; }
}
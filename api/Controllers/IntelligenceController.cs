using Lytx.drpca.api.Configuration;
using Lytx.drpca.api.Models;
using Lytx.drpca.api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace Lytx.drpca.api.Controllers;

[ApiController]
[Route("api/intelligence")]
public class IntelligenceController : ControllerBase
{
    private readonly BedrockService _bedrock;
    private readonly PollyS3Service _polly;
    private readonly AwsSettings _aws;
    private readonly FleetDataService _fleet;
    private readonly ILogger<IntelligenceController> _logger;

    public IntelligenceController(
        BedrockService bedrock, PollyS3Service polly,
        IOptions<AwsSettings> aws, ILogger<IntelligenceController> logger, FleetDataService fleet)
    {
        _bedrock = bedrock;
        _polly = polly;
        _aws = aws.Value;
        _logger = logger;
        _fleet = fleet;
    }

    /// <summary>GET /api/intelligence/health</summary>
    [HttpGet("health")]
    public IActionResult Health()
    {
        // Check what Program.cs actually resolved — not what's in appsettings
        var profileName = Environment.GetEnvironmentVariable("AWS_PROFILE") ?? "sandbox";
        var credMode = _aws.HasSessionToken
            ? "session (SSO/STS)"
            : _aws.HasExplicitCredentials
                ? "iam-user (long-lived)"
                : $"SSO profile: {profileName}";

        return Ok(new
        {
            status = "ok",
            auth = new
            {
                mode = credMode,
                region = _aws.Region,
                profile = profileName,
            },
            config = new
            {
                bedrockModel = _aws.BedrockModelId,
                pollyVoice = $"{_aws.PollyVoiceId} ({_aws.PollyEngine})",
                s3Bucket = _aws.S3BucketName,
            },
            timestamp = DateTime.UtcNow
        });
    }

    /// <summary>POST /api/intelligence/summarize — Bedrock only</summary>
    [HttpPost("summarize")]
    public async Task<IActionResult> Summarize(
        [FromBody] SummarizeRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Context))
            return BadRequest(new { error = "Context is required" });

        try
        {
            var result = await _bedrock.Summarize(request.Context, request.DriverName, ct);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(502, new { error = ex.Message });
        }
    }

    /// <summary>POST /api/intelligence/speak — Polly + S3 only</summary>
    [HttpPost("speak")]
    public async Task<IActionResult> Speak(
        [FromBody] TextToSpeechRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Text))
            return BadRequest(new { error = "Text is required" });

        try
        {
            var result = await _polly.SynthesizeAndStore(request.Text, ct);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Polly/S3 failed");
            return StatusCode(502, new { error = ex.Message });
        }
    }

    /// <summary>POST /api/intelligence/brief — Full pipeline: Bedrock → Polly → S3</summary>
    [HttpPost("brief")]
    public async Task<IActionResult> FullBrief(
        [FromBody] FullBriefRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Context))
            return BadRequest(new { error = "Context is required" });

        // Step 1: Bedrock summarize
        SummarizeResponse summary;
        try
        {
            summary = await _bedrock.Summarize(request.Context, request.DriverName, ct);
        }
        catch (InvalidOperationException ex)
        {
            return StatusCode(502, new { error = $"Bedrock: {ex.Message}" });
        }

        var response = new FullBriefResponse
        {
            RiskLevel = summary.RiskLevel,
            Summary = summary.Summary,
            Risks = summary.Risks,
        };

        // Step 2: Polly TTS + S3 (graceful — text still returned if this fails)
        try
        {
            var audio = await _polly.SynthesizeAndStore(summary.Summary, ct);
            response.AudioUrl = audio.AudioUrl;
            response.AudioDurationSec = audio.EstimatedDurationSec;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Polly/S3 failed — returning text-only brief");
        }

        return Ok(response);
    }
}
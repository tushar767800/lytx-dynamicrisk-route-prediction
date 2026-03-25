using System.Text.Json;
using Amazon.BedrockRuntime;
using Amazon.BedrockRuntime.Model;
using Lytx.drpca.api.Configuration;
using Lytx.drpca.api.Models;
using Microsoft.Extensions.Options;


namespace Lytx.drpca.api.Services;


public class BedrockService
{
    private readonly AmazonBedrockRuntimeClient _client;
    private readonly AwsSettings _settings;
    private readonly ILogger<BedrockService> _logger;

    //private const string SystemPrompt = """
    //    You are a fleet safety AI agent for a US trucking company.
    //    Take route/weather/road context and produce a concise voice brief for a driver.

    //    Rules:
    //    - Address the driver by first name
    //    - 2-3 sentences max — this gets read aloud
    //    - Sound like a helpful dispatcher: direct, calm, actionable
    //    - Safety-critical info first (weather, road hazards)

    //    Respond ONLY with valid JSON, no markdown, no backticks:
    //    {
    //      "risk_level": "HIGH" | "MEDIUM" | "LOW",
    //      "summary": "the voice brief text",
    //      "risks": [
    //        { "type": "weather|road|traffic|fatigue|vehicle", "description": "short", "severity": "critical|high|medium|low" }
    //      ]
    //    }
    //    """;

    private const string SystemPrompt = """
    You are a fleet dispatcher AI. Produce ultra-short voice briefs for truck drivers.
    
    Rules:
    - Address driver by first name
    - Max 2 sentences, under 40 words
    - First sentence: the danger
    - Second sentence: the action
    - No filler words, no greetings, no "please be advised"
    
    Respond ONLY with valid JSON, no markdown:
    {
      "risk_level": "HIGH" | "MEDIUM" | "LOW",
      "summary": "the 2-sentence brief",
      "risks": [
        { "type": "weather|road|traffic|fatigue|vehicle", "description": "short", "severity": "critical|high|medium|low" }
      ]
    }
    """;

    public BedrockService(
        AmazonBedrockRuntimeClient client,
        IOptions<AwsSettings> settings,
        ILogger<BedrockService> logger)
    {
        _client = client;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<SummarizeResponse> Summarize(
        string context, string driverName, CancellationToken ct = default)
    {
        //var userPrompt = $"""
        //    Driver name: {driverName}

        //    Context to analyze:
        //    {context}

        //    Produce the risk summary JSON.
        //    """;

        var userPrompt = $"""
            Driver: {driverName}
            {context}
    
            Summarize in 2 sentences max. First sentence: most critical risk. Second sentence: what to do. Keep it under 40 words total.
            """;

        _logger.LogInformation(
            "Bedrock → model: {Model}, context: {Len} chars",
            _settings.BedrockModelId, context.Length);

        var stopwatch = System.Diagnostics.Stopwatch.StartNew();

        try
        {
            // ── Build Converse request ──
            // Using Converse API (not InvokeModel) — works with inference profiles
            var request = new ConverseRequest
            {
                // Inference profile ID: us.anthropic.claude-sonnet-4-6
                // NOT the raw model ID: anthropic.claude-sonnet-4-6
                ModelId = _settings.BedrockModelId,

                Messages = new List<Message>
                {
                    new()
                    {
                        Role = ConversationRole.User,
                        Content = new List<ContentBlock>
                        {
                            new() { Text = userPrompt }
                        }
                    }
                },

                System = new List<SystemContentBlock>
                {
                    new() { Text = SystemPrompt }
                },

                // Claude 4.x: set temperature OR topP, NEVER both
                // Setting both throws ValidationException
                InferenceConfig = new InferenceConfiguration
                {
                    MaxTokens = 1024,
                    Temperature = 0.3F
                    // DO NOT set TopP here — Claude 4.x rejects it when temperature is present
                }
            };

            // ── Call Bedrock ──
            var response = await _client.ConverseAsync(request, ct);
            stopwatch.Stop();

            var responseText = response.Output.Message.Content[0].Text;

            _logger.LogInformation(
                "Bedrock ← {Len} chars in {Ms}ms, stop: {Stop}",
                responseText.Length, stopwatch.ElapsedMilliseconds, response.StopReason);

            // Strip markdown code fences — Claude sometimes wraps JSON in ```json ... ```
            // despite being told not to, so we defensively strip them before deserializing.
            var json = StripMarkdownFences(responseText);

            // ── Parse JSON response ──
            var parsed = JsonSerializer.Deserialize<BedrockJsonResponse>(
                json,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

            if (parsed is null)
                throw new JsonException("Bedrock returned unparseable JSON");

            return new SummarizeResponse
            {
                RiskLevel = parsed.RiskLevel ?? "MEDIUM",
                Summary = parsed.Summary ?? "Unable to generate summary.",
                Risks = parsed.Risks?.Select(r => new RiskItem
                {
                    Type = r.Type ?? "unknown",
                    Description = r.Description ?? "",
                    Severity = r.Severity ?? "medium"
                }).ToList() ?? new()
            };
        }
        catch (AccessDeniedException ex)
        {
            _logger.LogError(ex, "ACCESS DENIED");
            throw new InvalidOperationException(
                $"Access denied for '{_settings.BedrockModelId}'. " +
                "Verify: (1) Model access enabled in Bedrock console, " +
                "(2) IAM policy includes bedrock:InvokeModel on " +
                "arn:aws:bedrock:*:*:inference-profile/us.anthropic.*", ex);
        }
        catch (ResourceNotFoundException ex)
        {
            _logger.LogError(ex, "Model not found: {Model}", _settings.BedrockModelId);
            throw new InvalidOperationException(
                $"Model '{_settings.BedrockModelId}' not found. " +
                "Sonnet 4.6 requires inference profile: 'us.anthropic.claude-sonnet-4-6'", ex);
        }
        catch (ValidationException ex)
        {
            _logger.LogError(ex, "Validation error");
            throw new InvalidOperationException(
                $"Bedrock validation failed: {ex.Message}. " +
                "Claude 4.x rejects temperature + topP together — only set one.", ex);
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to parse Bedrock response JSON");
            throw;
        }
    }

    // ── Helpers ──

    private static string StripMarkdownFences(string text)
    {
        var s = text.Trim();
        if (s.StartsWith("```"))
        {
            var firstNewline = s.IndexOf('\n');
            if (firstNewline >= 0)
                s = s[(firstNewline + 1)..];
            if (s.EndsWith("```"))
                s = s[..^3];
        }
        return s.Trim();
    }

    // ── Internal DTOs for parsing Bedrock's JSON output ──

    private class BedrockJsonResponse
    {
        [System.Text.Json.Serialization.JsonPropertyName("risk_level")]
        public string? RiskLevel { get; set; }
        public string? Summary { get; set; }
        public List<BedrockRiskItem>? Risks { get; set; }
    }

    private class BedrockRiskItem
    {
        public string? Type { get; set; }
        public string? Description { get; set; }
        public string? Severity { get; set; }
    }
}

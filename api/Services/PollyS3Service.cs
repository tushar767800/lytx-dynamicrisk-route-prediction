using Amazon.Polly;
using Amazon.Polly.Model;
using Amazon.S3;
using Amazon.S3.Model;
using Lytx.drpca.api.Configuration;
using Lytx.drpca.api.Models;
using Microsoft.Extensions.Options;

namespace Lytx.drpca.api.Services;

public class PollyS3Service
{
    private readonly AmazonPollyClient _polly;
    private readonly AmazonS3Client _s3;
    private readonly AwsSettings _settings;
    private readonly ILogger<PollyS3Service> _logger;
    private volatile bool _bucketVerified;

    public PollyS3Service(
        AmazonPollyClient polly, AmazonS3Client s3,
        IOptions<AwsSettings> settings, ILogger<PollyS3Service> logger)
    {
        _polly = polly;
        _s3 = s3;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<TextToSpeechResponse> SynthesizeAndStore(
        string text, CancellationToken ct = default)
    {
        _logger.LogInformation("Polly TTS → {Len} chars", text.Length);
        var sw = System.Diagnostics.Stopwatch.StartNew();

        // ── Step 1: Polly — text to speech ──
        var pollyResponse = await _polly.SynthesizeSpeechAsync(new SynthesizeSpeechRequest
        {
            Text = text,
            OutputFormat = OutputFormat.Ogg_vorbis,   // .ogg as required
            VoiceId = MapVoiceId(_settings.PollyVoiceId),
            Engine = MapEngine(_settings.PollyEngine), // Neural for natural voice
            TextType = TextType.Text
        }, ct);

        using var ms = new MemoryStream();
        await pollyResponse.AudioStream.CopyToAsync(ms, ct);
        var audioBytes = ms.ToArray();

        _logger.LogInformation("Polly ← {Bytes} bytes in {Ms}ms",
            audioBytes.Length, sw.ElapsedMilliseconds);

        // ── Step 2: S3 — store the audio ──
        await EnsureBucketExists(ct);

        var s3Key = $"voice-alerts/{DateTime.UtcNow:yyyy-MM-dd}/{Guid.NewGuid():N}.ogg";

        await _s3.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _settings.S3BucketName,
            Key = s3Key,
            InputStream = new MemoryStream(audioBytes),
            ContentType = "audio/ogg",
            Metadata =
            {
                ["x-amz-meta-generated-at"] = DateTime.UtcNow.ToString("O"),
                ["x-amz-meta-text-length"] = text.Length.ToString()
            }
        }, ct);

        // ── Step 3: Presigned URL for playback (1 hour expiry) ──
        var url = _s3.GetPreSignedURL(new GetPreSignedUrlRequest
        {
            BucketName = _settings.S3BucketName,
            Key = s3Key,
            Expires = DateTime.UtcNow.AddHours(1),
            Verb = HttpVerb.GET
        });

        sw.Stop();
        _logger.LogInformation("S3 ← key: {Key}, total: {Ms}ms", s3Key, sw.ElapsedMilliseconds);

        return new TextToSpeechResponse
        {
            AudioUrl = url,
            S3Key = s3Key,
            Format = "ogg",
            SizeBytes = audioBytes.Length,
            EstimatedDurationSec = EstimateDuration(text)
        };
    }

    // ── S3 bucket auto-creation with CORS ──

    private async Task EnsureBucketExists(CancellationToken ct)
    {
        if (_bucketVerified) return;

        try
        {
            await _s3.GetBucketLocationAsync(
                new GetBucketLocationRequest { BucketName = _settings.S3BucketName }, ct);
            _bucketVerified = true;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            _logger.LogInformation("Creating S3 bucket: {Bucket}", _settings.S3BucketName);

            // Create bucket
            await _s3.PutBucketAsync(new PutBucketRequest
            {
                BucketName = _settings.S3BucketName,
                UseClientRegion = true
            }, ct);

            // Set CORS so UI can play audio via presigned URL
            await _s3.PutCORSConfigurationAsync(new PutCORSConfigurationRequest
            {
                BucketName = _settings.S3BucketName,
                Configuration = new CORSConfiguration
                {
                    Rules = new List<CORSRule>
                    {
                        new()
                        {
                            AllowedHeaders = new() { "*" },
                            AllowedMethods = new() { "GET", "HEAD" },
                            AllowedOrigins = new() { "*" },
                            MaxAgeSeconds = 3600
                        }
                    }
                }
            }, ct);

            _bucketVerified = true;
            _logger.LogInformation("Bucket created: {Bucket}", _settings.S3BucketName);
        }
    }

    // ── Helpers ──

    private static VoiceId MapVoiceId(string name) => name.ToLower() switch
    {
        "matthew" => VoiceId.Matthew,
        "joanna" => VoiceId.Joanna,
        "ruth" => VoiceId.Ruth,
        "stephen" => VoiceId.Stephen,
        _ => VoiceId.Matthew
    };

    private static Engine MapEngine(string engine) => engine.ToLower() switch
    {
        "neural" => Engine.Neural,
        "generative" => Engine.Generative,
        _ => Engine.Neural
    };

    private static double EstimateDuration(string text) =>
        Math.Round(text.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length / 150.0 * 60, 1);
}
namespace Lytx.drpca.api.Configuration;

/// <summary>
/// Credential resolution:
///   1. AccessKey + SecretKey + SessionToken → SessionAWSCredentials (SSO/STS)
///   2. AccessKey + SecretKey only           → BasicAWSCredentials (IAM user)
///   3. All empty                            → Default chain (AWS_PROFILE, env vars, SSO cache)
/// </summary>
public class AwsSettings
{
    public const string SectionName = "AWS";

    public string AccessKey { get; set; } = string.Empty;
    public string SecretKey { get; set; } = string.Empty;
    public string SessionToken { get; set; } = string.Empty;
    public string Region { get; set; } = "us-east-1";

    // Inference profile ID — NOT the raw model ID
    public string BedrockModelId { get; set; } = "us.anthropic.claude-sonnet-4-6";

    public string PollyVoiceId { get; set; } = "Matthew";
    public string PollyEngine { get; set; } = "neural";
    public string S3BucketName { get; set; } = "drpca-voice-alerts";

    public bool HasExplicitCredentials =>
        !string.IsNullOrEmpty(AccessKey) && !string.IsNullOrEmpty(SecretKey);

    public bool HasSessionToken =>
        HasExplicitCredentials && !string.IsNullOrEmpty(SessionToken);
}

using Amazon.BedrockRuntime;
using Amazon.Polly;
using Amazon.Runtime;
using Amazon.S3;
using Amazon;
using Lytx.drpca.api.Configuration;
using Lytx.drpca.api.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
// --- Config ---
builder.Services.Configure<AwsSettings>(
    builder.Configuration.GetSection(AwsSettings.SectionName));

var aws = builder.Configuration
    .GetSection(AwsSettings.SectionName)
    .Get<AwsSettings>() ?? new();

// --- Credentials (3 modes) ---
AWSCredentials credentials;
string credMode;

if (aws.HasSessionToken)
{
    credentials = new SessionAWSCredentials(
        aws.AccessKey, aws.SecretKey, aws.SessionToken);
    credMode = "Session (SSO/STS temp token)";
}
else if (aws.HasExplicitCredentials)
{
    credentials = new BasicAWSCredentials(aws.AccessKey, aws.SecretKey);
    credMode = "IAM user (long-lived keys)";
}
else
{
    // Reads AWS_PROFILE env var ? resolves SSO profile from ~/.aws/config
    var chain = new Amazon.Runtime.CredentialManagement.CredentialProfileStoreChain();
    var profileName = Environment.GetEnvironmentVariable("AWS_PROFILE") ?? "sandbox";

    if (chain.TryGetAWSCredentials(profileName, out var profileCreds))
    {
        credentials = profileCreds;
        credMode = $"SSO profile: {profileName}";
    }
    else
    {
        // Final fallback � env vars (AWS_ACCESS_KEY_ID etc.)
        credentials = new EnvironmentVariablesAWSCredentials();
        credMode = "Environment variables";
    }
}

var region = RegionEndpoint.GetBySystemName(aws.Region);

Console.WriteLine($"[AWS] Auth: {credMode}");
Console.WriteLine($"[AWS] Region: {aws.Region}");
Console.WriteLine($"[AWS] Model: {aws.BedrockModelId}");

// --- AWS Clients ---
builder.Services.AddSingleton(_ => new AmazonBedrockRuntimeClient(credentials, region));
builder.Services.AddSingleton(_ => new AmazonPollyClient(credentials, region));
builder.Services.AddSingleton(_ => new AmazonS3Client(credentials, region));

// --- Application Services ---
builder.Services.AddSingleton<BedrockService>();
builder.Services.AddSingleton<PollyS3Service>();
builder.Services.AddSingleton<FleetDataService>();

// --- ASP.NET ---
builder.Services.AddControllers().AddJsonOptions(o =>
{
    o.JsonSerializerOptions.PropertyNamingPolicy =
        System.Text.Json.JsonNamingPolicy.CamelCase;
    o.JsonSerializerOptions.DefaultIgnoreCondition =
        System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new()
    {
        Title = "DRPCA - Intelligence Layer",
        Version = "v1"
    });
    var xml = Path.Combine(AppContext.BaseDirectory, "Lytx.DRPCA.Api.xml");
    if (File.Exists(xml)) c.IncludeXmlComments(xml);
});

builder.Services.AddCors(o =>
    o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseCors();
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "DRPCA Intelligence");
    c.RoutePrefix = "swagger";
});

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();

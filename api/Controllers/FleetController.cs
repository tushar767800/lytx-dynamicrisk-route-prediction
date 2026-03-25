using Lytx.drpca.api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Lytx.drpca.api.Controllers;

[ApiController]
[Route("api/fleet")]
public class FleetController : ControllerBase
{
    private readonly FleetDataService _fleet;
    public FleetController(FleetDataService fleet) => _fleet = fleet;

    /// <summary>GET /api/fleet — everything the UI needs in one call</summary>
    [HttpGet]
    public IActionResult Get() => Ok(_fleet.GetFleetOverview());
}

using Lytx.drpca.api.Models;
using Lytx.drpca.api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Lytx.drpca.api.Controllers;

[ApiController]
[Route("api/fleet-actions")]
public class FleetActionsController : ControllerBase
{
    private readonly FleetDataService _fleet;
    public FleetActionsController(FleetDataService fleet) => _fleet = fleet;

    /// <summary>POST /api/fleet-actions/dispatch — record sent alerts</summary>
    [HttpPost("dispatch")]
    public IActionResult Dispatch([FromBody] DispatchRequest request)
    {
        try
        {
            var record = _fleet.RecordDispatch(
                request.DriverId, request.AlertIds,
                request.VoiceBriefText, request.AudioUrl);
            return Ok(record);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }

    /// <summary>GET /api/fleet-actions/dispatch/{driverId} — driver mobile loads alerts</summary>
    [HttpGet("dispatch/{driverId}")]
    public IActionResult GetDispatched(string driverId) =>
        Ok(_fleet.GetDispatchedAlerts(driverId));

    /// <summary>POST /api/fleet-actions/acknowledge — driver acks alerts</summary>
    [HttpPost("acknowledge")]
    public IActionResult Acknowledge([FromBody] AcknowledgeRequest request)
    {
        try
        {
            return Ok(_fleet.Acknowledge(request.DriverId, request.AlertIds));
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
    }
}

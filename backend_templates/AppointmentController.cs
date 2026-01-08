using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TriVibe.Application.CQRS.Appointments.Command.Request;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AppointmentController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ILogger<AppointmentController> _logger;

    public AppointmentController(IMediator mediator, ILogger<AppointmentController> logger)
    {
        _mediator = mediator;
        _logger = logger;
    }

    /// <summary>
    /// Create a new appointment
    /// </summary>
    [HttpPost("AddAppointment")]
    [ProducesResponseType(typeof(ResponseModel<AddAppointmentCommandResponse>), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> AddAppointment([FromBody] AddAppointmentCommandRequest request)
    {
        try
        {
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating appointment");
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Get all appointments with pagination
    /// </summary>
    [HttpGet("GetAllAppointments")]
    [ProducesResponseType(typeof(ResponseModel<object>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetAllAppointments([FromQuery] int? Page, [FromQuery] int? Size)
    {
        try
        {
            var request = new GetAllAppointmentsQueryRequest { Page = Page ?? 1, Size = Size ?? 10 };
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting all appointments");
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Get appointment by ID
    /// </summary>
    [HttpGet("GetAppointmentById/{id}")]
    [ProducesResponseType(typeof(ResponseModel<AppointmentQueryResponse>), 200)]
    [ProducesResponseType(404)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetAppointmentById([FromRoute] Guid id)
    {
        try
        {
            var request = new GetAppointmentByIdQueryRequest { Id = id };
            var response = await _mediator.Send(request);
            
            if (response.Data == null)
                return NotFound(new ResponseModel<object>(null, false, "Appointment not found"));
            
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointment by ID: {Id}", id);
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Update an appointment
    /// </summary>
    [HttpPut("UpdateAppointment")]
    [ProducesResponseType(typeof(ResponseModel<UpdateAppointmentCommandResponse>), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(404)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> UpdateAppointment([FromBody] UpdateAppointmentCommandRequest request)
    {
        try
        {
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating appointment");
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Delete an appointment
    /// </summary>
    [HttpDelete("DeleteAppointment/{id}")]
    [ProducesResponseType(200)]
    [ProducesResponseType(404)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> DeleteAppointment([FromRoute] Guid id)
    {
        try
        {
            var request = new DeleteAppointmentCommandRequest { Id = id };
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting appointment: {Id}", id);
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Get appointments by barber ID with pagination
    /// </summary>
    [HttpGet("GetAppointmentsByBarber/{barberId}")]
    [ProducesResponseType(typeof(ResponseModel<object>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetAppointmentsByBarber([FromRoute] Guid barberId, [FromQuery] int? Page, [FromQuery] int? Size)
    {
        try
        {
            var request = new GetAppointmentsByBarberQueryRequest 
            { 
                BarberId = barberId, 
                Page = Page ?? 1, 
                Size = Size ?? 10 
            };
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointments by barber: {BarberId}", barberId);
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Get appointments by customer ID with pagination
    /// </summary>
    [HttpGet("GetAppointmentsByCustomer/{customerId}")]
    [ProducesResponseType(typeof(ResponseModel<object>), 200)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetAppointmentsByCustomer([FromRoute] Guid customerId, [FromQuery] int? Page, [FromQuery] int? Size)
    {
        try
        {
            var request = new GetAppointmentsByCustomerQueryRequest 
            { 
                CustomerId = customerId, 
                Page = Page ?? 1, 
                Size = Size ?? 10 
            };
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointments by customer: {CustomerId}", customerId);
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }

    /// <summary>
    /// Get appointments by date with pagination
    /// </summary>
    [HttpGet("GetAppointmentsByDate")]
    [ProducesResponseType(typeof(ResponseModel<object>), 200)]
    [ProducesResponseType(400)]
    [ProducesResponseType(401)]
    [ProducesResponseType(403)]
    public async Task<IActionResult> GetAppointmentsByDate([FromQuery] DateTime date, [FromQuery] int? Page, [FromQuery] int? Size)
    {
        try
        {
            var request = new GetAppointmentsByDateQueryRequest 
            { 
                Date = date, 
                Page = Page ?? 1, 
                Size = Size ?? 10 
            };
            var response = await _mediator.Send(request);
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointments by date: {Date}", date);
            return BadRequest(new ResponseModel<object>(null, false, ex.Message));
        }
    }
}


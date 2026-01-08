using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Command.Request;
using TriVibe.Application.CQRS.Appointments.Command.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.CommandHandler;

public class UpdateAppointmentCommandHandler : IRequestHandler<UpdateAppointmentCommandRequest, ResponseModel<UpdateAppointmentCommandResponse>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<UpdateAppointmentCommandHandler> _logger;

    public UpdateAppointmentCommandHandler(
        IUnitOfWork unitOfWork,
        ILogger<UpdateAppointmentCommandHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<UpdateAppointmentCommandResponse>> Handle(UpdateAppointmentCommandRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointment = await _unitOfWork.Appointments.GetByIdAsync(request.Id);
            if (appointment == null || appointment.IsDeleted)
            {
                _logger.LogWarning("Appointment not found: {AppointmentId}", request.Id);
                throw new Exception("Appointment not found");
            }

            // Validate customer if provided
            if (request.CustomerId.HasValue)
            {
                var customer = await _unitOfWork.Customers.GetByIdAsync(request.CustomerId.Value);
                if (customer == null)
                {
                    _logger.LogWarning("Customer not found: {CustomerId}", request.CustomerId.Value);
                    throw new Exception("Customer not found");
                }
                appointment.CustomerId = request.CustomerId.Value;
            }

            // Validate barber if provided
            if (request.BarberId.HasValue)
            {
                var barber = await _unitOfWork.Barbers.GetByIdAsync(request.BarberId.Value);
                if (barber == null)
                {
                    _logger.LogWarning("Barber not found: {BarberId}", request.BarberId.Value);
                    throw new Exception("Barber not found");
                }
                appointment.BarberId = request.BarberId.Value;
            }

            // Validate service if provided
            if (request.ServiceId.HasValue)
            {
                var service = await _unitOfWork.Services.GetByIdAsync(request.ServiceId.Value);
                if (service == null)
                {
                    _logger.LogWarning("Service not found: {ServiceId}", request.ServiceId.Value);
                    throw new Exception("Service not found");
                }
                appointment.ServiceId = request.ServiceId.Value;
            }

            // Check for conflicts if date/time is being changed
            if (request.AppointmentDate.HasValue)
            {
                var service = await _unitOfWork.Services.GetByIdAsync(appointment.ServiceId);
                var conflictingAppointments = await _unitOfWork.Appointments.GetConflictingAppointmentsAsync(
                    appointment.BarberId,
                    request.AppointmentDate.Value,
                    service?.DurationInMinutes ?? 30,
                    excludeAppointmentId: appointment.Id);

                if (conflictingAppointments.Any())
                {
                    _logger.LogWarning("Conflicting appointment found for barber {BarberId} at {AppointmentDate}",
                        appointment.BarberId, request.AppointmentDate.Value);
                    throw new Exception("This time slot is already booked. Please select a different time.");
                }

                appointment.AppointmentDate = request.AppointmentDate.Value;
            }

            // Update other fields
            if (request.Status.HasValue)
            {
                appointment.Status = request.Status.Value;
            }

            if (request.Notes != null)
            {
                appointment.Notes = request.Notes;
            }

            appointment.UpdatedDate = DateTime.UtcNow;

            _unitOfWork.Appointments.Update(appointment);
            await _unitOfWork.SaveChangesAsync();

            _logger.LogInformation("Appointment updated successfully: {AppointmentId}", appointment.Id);

            var response = new UpdateAppointmentCommandResponse
            {
                Id = appointment.Id,
                CustomerId = appointment.CustomerId,
                BarberId = appointment.BarberId,
                ServiceId = appointment.ServiceId,
                AppointmentDate = appointment.AppointmentDate,
                Status = appointment.Status,
                Notes = appointment.Notes,
                UpdatedDate = appointment.UpdatedDate ?? DateTime.UtcNow
            };

            return new ResponseModel<UpdateAppointmentCommandResponse>(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating appointment");
            throw;
        }
    }
}


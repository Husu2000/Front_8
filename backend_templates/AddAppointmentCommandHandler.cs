using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Command.Request;
using TriVibe.Application.CQRS.Appointments.Command.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.CommandHandler;

public class AddAppointmentCommandHandler : IRequestHandler<AddAppointmentCommandRequest, ResponseModel<AddAppointmentCommandResponse>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<AddAppointmentCommandHandler> _logger;

    public AddAppointmentCommandHandler(
        IUnitOfWork unitOfWork,
        ILogger<AddAppointmentCommandHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<AddAppointmentCommandResponse>> Handle(AddAppointmentCommandRequest request, CancellationToken cancellationToken)
    {
        try
        {
            // Validate that customer exists
            var customer = await _unitOfWork.Customers.GetByIdAsync(request.CustomerId);
            if (customer == null)
            {
                _logger.LogWarning("Customer not found: {CustomerId}", request.CustomerId);
                throw new Exception("Customer not found");
            }

            // Validate that barber exists
            var barber = await _unitOfWork.Barbers.GetByIdAsync(request.BarberId);
            if (barber == null)
            {
                _logger.LogWarning("Barber not found: {BarberId}", request.BarberId);
                throw new Exception("Barber not found");
            }

            // Validate that service exists
            var service = await _unitOfWork.Services.GetByIdAsync(request.ServiceId);
            if (service == null)
            {
                _logger.LogWarning("Service not found: {ServiceId}", request.ServiceId);
                throw new Exception("Service not found");
            }

            // Check for conflicting appointments (same barber, same date/time)
            var conflictingAppointments = await _unitOfWork.Appointments.GetConflictingAppointmentsAsync(
                request.BarberId, 
                request.AppointmentDate, 
                service.DurationInMinutes);

            if (conflictingAppointments.Any())
            {
                _logger.LogWarning("Conflicting appointment found for barber {BarberId} at {AppointmentDate}", 
                    request.BarberId, request.AppointmentDate);
                throw new Exception("This time slot is already booked. Please select a different time.");
            }

            // Create appointment entity
            var appointment = new Domain.Entities.Appointment
            {
                Id = Guid.NewGuid(),
                CustomerId = request.CustomerId,
                BarberId = request.BarberId,
                ServiceId = request.ServiceId,
                AppointmentDate = request.AppointmentDate,
                Status = 1, // Pending
                Notes = request.Notes,
                CreatedDate = DateTime.UtcNow,
                IsDeleted = false
            };

            await _unitOfWork.Appointments.AddAsync(appointment);
            await _unitOfWork.SaveChangesAsync();

            _logger.LogInformation("Appointment created successfully: {AppointmentId}", appointment.Id);

            var response = new AddAppointmentCommandResponse
            {
                Id = appointment.Id,
                CustomerId = appointment.CustomerId,
                BarberId = appointment.BarberId,
                ServiceId = appointment.ServiceId,
                AppointmentDate = appointment.AppointmentDate,
                Status = appointment.Status,
                Notes = appointment.Notes,
                CreatedDate = appointment.CreatedDate
            };

            return new ResponseModel<AddAppointmentCommandResponse>(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating appointment");
            throw;
        }
    }
}


using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Command.Request;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.CommandHandler;

public class DeleteAppointmentCommandHandler : IRequestHandler<DeleteAppointmentCommandRequest, ResponseModel<object>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<DeleteAppointmentCommandHandler> _logger;

    public DeleteAppointmentCommandHandler(
        IUnitOfWork unitOfWork,
        ILogger<DeleteAppointmentCommandHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<object>> Handle(DeleteAppointmentCommandRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointment = await _unitOfWork.Appointments.GetByIdAsync(request.Id);
            if (appointment == null || appointment.IsDeleted)
            {
                _logger.LogWarning("Appointment not found: {AppointmentId}", request.Id);
                throw new Exception("Appointment not found");
            }

            // Soft delete
            appointment.IsDeleted = true;
            appointment.DeletedDate = DateTime.UtcNow;
            appointment.UpdatedDate = DateTime.UtcNow;

            _unitOfWork.Appointments.Update(appointment);
            await _unitOfWork.SaveChangesAsync();

            _logger.LogInformation("Appointment deleted successfully: {AppointmentId}", request.Id);

            return new ResponseModel<object>(null, true, "Appointment deleted successfully");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting appointment");
            throw;
        }
    }
}


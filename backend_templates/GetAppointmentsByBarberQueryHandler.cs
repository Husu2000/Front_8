using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.QueryHandler;

public class GetAppointmentsByBarberQueryHandler : IRequestHandler<GetAppointmentsByBarberQueryRequest, ResponseModel<List<AppointmentQueryResponse>>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GetAppointmentsByBarberQueryHandler> _logger;

    public GetAppointmentsByBarberQueryHandler(
        IUnitOfWork unitOfWork,
        ILogger<GetAppointmentsByBarberQueryHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<List<AppointmentQueryResponse>>> Handle(GetAppointmentsByBarberQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointments = await _unitOfWork.Appointments.GetByBarberIdPagedAsync(request.BarberId, request.Page, request.Size);
            
            var response = appointments.Select(a => new AppointmentQueryResponse
            {
                Id = a.Id,
                CustomerId = a.CustomerId,
                BarberId = a.BarberId,
                ServiceId = a.ServiceId,
                AppointmentDate = a.AppointmentDate,
                Status = a.Status,
                Notes = a.Notes,
                CreatedDate = a.CreatedDate,
                UpdatedDate = a.UpdatedDate
            }).ToList();

            return new ResponseModel<List<AppointmentQueryResponse>>(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointments by barber: {BarberId}", request.BarberId);
            throw;
        }
    }
}


using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.QueryHandler;

public class GetAppointmentsByDateQueryHandler : IRequestHandler<GetAppointmentsByDateQueryRequest, ResponseModel<List<AppointmentQueryResponse>>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GetAppointmentsByDateQueryHandler> _logger;

    public GetAppointmentsByDateQueryHandler(
        IUnitOfWork unitOfWork,
        ILogger<GetAppointmentsByDateQueryHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<List<AppointmentQueryResponse>>> Handle(GetAppointmentsByDateQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            // Get appointments for the specific date (ignore time, just match date)
            var startDate = request.Date.Date;
            var endDate = startDate.AddDays(1);
            
            var appointments = await _unitOfWork.Appointments.GetByDateRangePagedAsync(startDate, endDate, request.Page, request.Size);
            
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
            _logger.LogError(ex, "Error getting appointments by date: {Date}", request.Date);
            throw;
        }
    }
}


using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.QueryHandler;

public class GetAppointmentsByCustomerQueryHandler : IRequestHandler<GetAppointmentsByCustomerQueryRequest, ResponseModel<List<AppointmentQueryResponse>>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GetAppointmentsByCustomerQueryHandler> _logger;

    public GetAppointmentsByCustomerQueryHandler(
        IUnitOfWork unitOfWork,
        ILogger<GetAppointmentsByCustomerQueryHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<List<AppointmentQueryResponse>>> Handle(GetAppointmentsByCustomerQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointments = await _unitOfWork.Appointments.GetByCustomerIdPagedAsync(request.CustomerId, request.Page, request.Size);
            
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
            _logger.LogError(ex, "Error getting appointments by customer: {CustomerId}", request.CustomerId);
            throw;
        }
    }
}


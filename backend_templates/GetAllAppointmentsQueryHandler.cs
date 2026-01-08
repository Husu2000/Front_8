using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.QueryHandler;

public class GetAllAppointmentsQueryHandler : IRequestHandler<GetAllAppointmentsQueryRequest, ResponseModel<List<AppointmentQueryResponse>>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GetAllAppointmentsQueryHandler> _logger;

    public GetAllAppointmentsQueryHandler(
        IUnitOfWork unitOfWork,
        ILogger<GetAllAppointmentsQueryHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<List<AppointmentQueryResponse>>> Handle(GetAllAppointmentsQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointments = await _unitOfWork.Appointments.GetAllPagedAsync(request.Page, request.Size);
            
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
            _logger.LogError(ex, "Error getting all appointments");
            throw;
        }
    }
}


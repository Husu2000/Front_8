using MediatR;
using Microsoft.Extensions.Logging;
using TriVibe.Application.CQRS.Appointments.Query.Request;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;
using TriVibe.Repository.Common;

namespace TriVibe.Application.CQRS.Appointments.Handler.QueryHandler;

public class GetAppointmentByIdQueryHandler : IRequestHandler<GetAppointmentByIdQueryRequest, ResponseModel<AppointmentQueryResponse>>
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<GetAppointmentByIdQueryHandler> _logger;

    public GetAppointmentByIdQueryHandler(
        IUnitOfWork unitOfWork,
        ILogger<GetAppointmentByIdQueryHandler> logger)
    {
        _unitOfWork = unitOfWork;
        _logger = logger;
    }

    public async Task<ResponseModel<AppointmentQueryResponse>> Handle(GetAppointmentByIdQueryRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var appointment = await _unitOfWork.Appointments.GetByIdWithDetailsAsync(request.Id);
            
            if (appointment == null)
            {
                return new ResponseModel<AppointmentQueryResponse>(null, false, "Appointment not found");
            }

            var response = new AppointmentQueryResponse
            {
                Id = appointment.Id,
                CustomerId = appointment.CustomerId,
                BarberId = appointment.BarberId,
                ServiceId = appointment.ServiceId,
                AppointmentDate = appointment.AppointmentDate,
                Status = appointment.Status,
                Notes = appointment.Notes,
                CreatedDate = appointment.CreatedDate,
                UpdatedDate = appointment.UpdatedDate,
                Customer = appointment.Customer != null ? new CustomerInfo
                {
                    Id = appointment.Customer.Id,
                    FirstName = appointment.Customer.FirstName,
                    LastName = appointment.Customer.LastName,
                    Email = appointment.Customer.Email,
                    PhoneNumber = appointment.Customer.PhoneNumber
                } : null,
                Barber = appointment.Barber != null ? new BarberInfo
                {
                    Id = appointment.Barber.Id,
                    FirstName = appointment.Barber.FirstName,
                    LastName = appointment.Barber.LastName,
                    Email = appointment.Barber.Email,
                    PhoneNumber = appointment.Barber.PhoneNumber
                } : null,
                Service = appointment.Service != null ? new ServiceInfo
                {
                    Id = appointment.Service.Id,
                    Name = appointment.Service.Name,
                    Price = appointment.Service.Price,
                    DurationInMinutes = appointment.Service.DurationInMinutes
                } : null
            };

            return new ResponseModel<AppointmentQueryResponse>(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting appointment by ID: {Id}", request.Id);
            throw;
        }
    }
}


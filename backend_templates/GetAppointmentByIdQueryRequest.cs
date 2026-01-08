using MediatR;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Query.Request;

public class GetAppointmentByIdQueryRequest : IRequest<ResponseModel<AppointmentQueryResponse>>
{
    public Guid Id { get; set; }
}


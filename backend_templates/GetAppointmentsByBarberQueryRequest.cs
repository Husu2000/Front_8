using MediatR;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Query.Request;

public class GetAppointmentsByBarberQueryRequest : IRequest<ResponseModel<List<AppointmentQueryResponse>>>
{
    public Guid BarberId { get; set; }
    public int Page { get; set; } = 1;
    public int Size { get; set; } = 10;
}


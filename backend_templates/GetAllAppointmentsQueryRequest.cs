using MediatR;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Query.Request;

public class GetAllAppointmentsQueryRequest : IRequest<ResponseModel<List<AppointmentQueryResponse>>>
{
    public int Page { get; set; } = 1;
    public int Size { get; set; } = 10;
}


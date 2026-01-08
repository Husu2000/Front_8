using MediatR;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Command.Request;

public class DeleteAppointmentCommandRequest : IRequest<ResponseModel<object>>
{
    public Guid Id { get; set; }
}


using MediatR;
using TriVibe.Application.CQRS.Appointments.Command.Response;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Command.Request;

public class AddAppointmentCommandRequest : IRequest<ResponseModel<AddAppointmentCommandResponse>>
{
    public Guid CustomerId { get; set; }
    public Guid BarberId { get; set; }
    public Guid ServiceId { get; set; }
    public DateTime AppointmentDate { get; set; }
    public string? Notes { get; set; }
}


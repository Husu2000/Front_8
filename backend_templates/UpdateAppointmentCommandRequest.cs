using MediatR;
using TriVibe.Application.CQRS.Appointments.Command.Response;
using TriVibe.Common.GlobalResponse.Generics;

namespace TriVibe.Application.CQRS.Appointments.Command.Request;

public class UpdateAppointmentCommandRequest : IRequest<ResponseModel<UpdateAppointmentCommandResponse>>
{
    public Guid Id { get; set; }
    public Guid? CustomerId { get; set; }
    public Guid? BarberId { get; set; }
    public Guid? ServiceId { get; set; }
    public DateTime? AppointmentDate { get; set; }
    public int? Status { get; set; } // 1=Pending, 2=Confirmed, 3=Completed, 4=Cancelled
    public string? Notes { get; set; }
}


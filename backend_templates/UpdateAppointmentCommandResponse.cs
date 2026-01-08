namespace TriVibe.Application.CQRS.Appointments.Command.Response;

public class UpdateAppointmentCommandResponse
{
    public Guid Id { get; set; }
    public Guid CustomerId { get; set; }
    public Guid BarberId { get; set; }
    public Guid ServiceId { get; set; }
    public DateTime AppointmentDate { get; set; }
    public int Status { get; set; }
    public string? Notes { get; set; }
    public DateTime UpdatedDate { get; set; }
}


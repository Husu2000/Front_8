namespace TriVibe.Application.CQRS.Appointments.Query.Response;

public class AppointmentQueryResponse
{
    public Guid Id { get; set; }
    public Guid CustomerId { get; set; }
    public Guid BarberId { get; set; }
    public Guid ServiceId { get; set; }
    public DateTime AppointmentDate { get; set; }
    public int Status { get; set; } // 1=Pending, 2=Confirmed, 3=Completed, 4=Cancelled
    public string? Notes { get; set; }
    public DateTime CreatedDate { get; set; }
    public DateTime? UpdatedDate { get; set; }
    
    // Navigation properties (optional, populated if IncludeNavigationProperties is true)
    public CustomerInfo? Customer { get; set; }
    public BarberInfo? Barber { get; set; }
    public ServiceInfo? Service { get; set; }
}

public class CustomerInfo
{
    public Guid Id { get; set; }
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
}

public class BarberInfo
{
    public Guid Id { get; set; }
    public string? FirstName { get; set; }
    public string? LastName { get; set; }
    public string? Email { get; set; }
    public string? PhoneNumber { get; set; }
}

public class ServiceInfo
{
    public Guid Id { get; set; }
    public string? Name { get; set; }
    public double Price { get; set; }
    public int DurationInMinutes { get; set; }
}


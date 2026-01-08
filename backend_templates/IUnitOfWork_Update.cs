// Add this property to your existing IUnitOfWork interface
// Location: TriVibe.Repository/Common/IUnitOfWork.cs

public interface IUnitOfWork : IDisposable
{
    // ... existing repositories ...
    IAppointmentRepository Appointments { get; }
    
    Task<int> SaveChangesAsync();
}


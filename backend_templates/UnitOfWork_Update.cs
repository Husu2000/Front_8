// Add this property to your existing UnitOfWork class
// Location: TriVibe.Repository/Common/UnitOfWork.cs

public class UnitOfWork : IUnitOfWork
{
    private readonly ApplicationDbContext _context;
    
    // ... existing repositories ...
    private IAppointmentRepository? _appointments;

    public UnitOfWork(ApplicationDbContext context)
    {
        _context = context;
    }

    // ... existing repository properties ...
    
    public IAppointmentRepository Appointments
    {
        get
        {
            return _appointments ??= new AppointmentRepository(_context);
        }
    }

    public async Task<int> SaveChangesAsync()
    {
        return await _context.SaveChangesAsync();
    }

    public void Dispose()
    {
        _context.Dispose();
    }
}


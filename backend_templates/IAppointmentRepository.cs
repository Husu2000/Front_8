using TriVibe.Domain.Entities;
using TriVibe.Repository.Common;

namespace TriVibe.Repository.Repositories;

public interface IAppointmentRepository : IGenericRepository<Appointment>
{
    Task<List<Appointment>> GetAllPagedAsync(int page, int size);
    Task<Appointment?> GetByIdAsync(Guid id);
    Task<Appointment?> GetByIdWithDetailsAsync(Guid id);
    Task<List<Appointment>> GetByBarberIdPagedAsync(Guid barberId, int page, int size);
    Task<List<Appointment>> GetByCustomerIdPagedAsync(Guid customerId, int page, int size);
    Task<List<Appointment>> GetByDateRangePagedAsync(DateTime startDate, DateTime endDate, int page, int size);
    Task<List<Appointment>> GetConflictingAppointmentsAsync(Guid barberId, DateTime appointmentDate, int durationInMinutes, Guid? excludeAppointmentId = null);
}


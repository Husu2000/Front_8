using Microsoft.EntityFrameworkCore;
using TriVibe.Domain.Entities;
using TriVibe.Repository.Common;
using TriVibe.Repository.Context;

namespace TriVibe.Repository.Repositories;

public class AppointmentRepository : GenericRepository<Appointment>, IAppointmentRepository
{
    public AppointmentRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<List<Appointment>> GetAllPagedAsync(int page, int size)
    {
        return await _context.Appointments
            .Where(a => !a.IsDeleted)
            .OrderByDescending(a => a.AppointmentDate)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();
    }

    public async Task<Appointment?> GetByIdAsync(Guid id)
    {
        return await _context.Appointments
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted);
    }

    public async Task<Appointment?> GetByIdWithDetailsAsync(Guid id)
    {
        return await _context.Appointments
            .Include(a => a.Customer)
            .Include(a => a.Barber)
            .Include(a => a.Service)
            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted);
    }

    public async Task<List<Appointment>> GetByBarberIdPagedAsync(Guid barberId, int page, int size)
    {
        return await _context.Appointments
            .Where(a => a.BarberId == barberId && !a.IsDeleted)
            .OrderByDescending(a => a.AppointmentDate)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();
    }

    public async Task<List<Appointment>> GetByCustomerIdPagedAsync(Guid customerId, int page, int size)
    {
        return await _context.Appointments
            .Where(a => a.CustomerId == customerId && !a.IsDeleted)
            .OrderByDescending(a => a.AppointmentDate)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();
    }

    public async Task<List<Appointment>> GetByDateRangePagedAsync(DateTime startDate, DateTime endDate, int page, int size)
    {
        return await _context.Appointments
            .Where(a => a.AppointmentDate >= startDate && 
                       a.AppointmentDate < endDate && 
                       !a.IsDeleted)
            .OrderBy(a => a.AppointmentDate)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();
    }

    public async Task<List<Appointment>> GetConflictingAppointmentsAsync(
        Guid barberId, 
        DateTime appointmentDate, 
        int durationInMinutes, 
        Guid? excludeAppointmentId = null)
    {
        var appointmentEnd = appointmentDate.AddMinutes(durationInMinutes);
        
        var query = _context.Appointments
            .Where(a => a.BarberId == barberId && 
                       !a.IsDeleted &&
                       a.Status != 4 && // Not cancelled
                       ((a.AppointmentDate <= appointmentDate && a.AppointmentDate.AddMinutes(a.Service != null ? a.Service.DurationInMinutes : 30) > appointmentDate) ||
                        (a.AppointmentDate < appointmentEnd && a.AppointmentDate >= appointmentDate)));

        if (excludeAppointmentId.HasValue)
        {
            query = query.Where(a => a.Id != excludeAppointmentId.Value);
        }

        return await query
            .Include(a => a.Service)
            .ToListAsync();
    }
}


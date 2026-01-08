// Add these mappings to your existing AutoMapper profile
// Location: TriVibe.Application/Mappings/MappingProfile.cs (or similar)

using AutoMapper;
using TriVibe.Application.CQRS.Appointments.Command.Request;
using TriVibe.Application.CQRS.Appointments.Command.Response;
using TriVibe.Application.CQRS.Appointments.Query.Response;
using TriVibe.Domain.Entities;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        // ... existing mappings ...

        // Appointment mappings
        CreateMap<AddAppointmentCommandRequest, Appointment>()
            .ForMember(dest => dest.Id, opt => opt.MapFrom(src => Guid.NewGuid()))
            .ForMember(dest => dest.Status, opt => opt.MapFrom(src => 1)) // Pending
            .ForMember(dest => dest.CreatedDate, opt => opt.MapFrom(src => DateTime.UtcNow))
            .ForMember(dest => dest.IsDeleted, opt => opt.MapFrom(src => false));

        CreateMap<Appointment, AddAppointmentCommandResponse>();
        CreateMap<Appointment, UpdateAppointmentCommandResponse>();
        CreateMap<Appointment, AppointmentQueryResponse>()
            .ForMember(dest => dest.Customer, opt => opt.MapFrom(src => src.Customer != null ? new CustomerInfo
            {
                Id = src.Customer.Id,
                FirstName = src.Customer.FirstName,
                LastName = src.Customer.LastName,
                Email = src.Customer.Email,
                PhoneNumber = src.Customer.PhoneNumber
            } : null))
            .ForMember(dest => dest.Barber, opt => opt.MapFrom(src => src.Barber != null ? new BarberInfo
            {
                Id = src.Barber.Id,
                FirstName = src.Barber.FirstName,
                LastName = src.Barber.LastName,
                Email = src.Barber.Email,
                PhoneNumber = src.Barber.PhoneNumber
            } : null))
            .ForMember(dest => dest.Service, opt => opt.MapFrom(src => src.Service != null ? new ServiceInfo
            {
                Id = src.Service.Id,
                Name = src.Service.Name,
                Price = src.Service.Price,
                DurationInMinutes = src.Service.DurationInMinutes
            } : null));
    }
}


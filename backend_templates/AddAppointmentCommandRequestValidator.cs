using FluentValidation;
using TriVibe.Application.CQRS.Appointments.Command.Request;

namespace TriVibe.Application.CQRS.Appointments.Command.Request.Validators;

public class AddAppointmentCommandRequestValidator : AbstractValidator<AddAppointmentCommandRequest>
{
    public AddAppointmentCommandRequestValidator()
    {
        RuleFor(x => x.CustomerId)
            .NotEmpty().WithMessage("Customer ID is required");

        RuleFor(x => x.BarberId)
            .NotEmpty().WithMessage("Barber ID is required");

        RuleFor(x => x.ServiceId)
            .NotEmpty().WithMessage("Service ID is required");

        RuleFor(x => x.AppointmentDate)
            .NotEmpty().WithMessage("Appointment date is required")
            .Must(BeInFuture).WithMessage("Appointment date must be in the future")
            .Must(BeValidBusinessHours).WithMessage("Appointment must be during business hours (9:00 AM - 7:00 PM)");

        RuleFor(x => x.Notes)
            .MaximumLength(500).WithMessage("Notes cannot exceed 500 characters");
    }

    private bool BeInFuture(DateTime date)
    {
        return date > DateTime.UtcNow;
    }

    private bool BeValidBusinessHours(DateTime date)
    {
        var hour = date.Hour;
        return hour >= 9 && hour < 19; // 9 AM to 7 PM
    }
}


using FluentValidation;
using TriVibe.Application.CQRS.Appointments.Command.Request;

namespace TriVibe.Application.CQRS.Appointments.Command.Request.Validators;

public class UpdateAppointmentCommandRequestValidator : AbstractValidator<UpdateAppointmentCommandRequest>
{
    public UpdateAppointmentCommandRequestValidator()
    {
        RuleFor(x => x.Id)
            .NotEmpty().WithMessage("Appointment ID is required");

        RuleFor(x => x.CustomerId)
            .NotEmpty().When(x => x.CustomerId.HasValue)
            .WithMessage("Customer ID cannot be empty if provided");

        RuleFor(x => x.BarberId)
            .NotEmpty().When(x => x.BarberId.HasValue)
            .WithMessage("Barber ID cannot be empty if provided");

        RuleFor(x => x.ServiceId)
            .NotEmpty().When(x => x.ServiceId.HasValue)
            .WithMessage("Service ID cannot be empty if provided");

        RuleFor(x => x.AppointmentDate)
            .NotEmpty().When(x => x.AppointmentDate.HasValue)
            .WithMessage("Appointment date cannot be empty if provided")
            .Must(BeInFuture).When(x => x.AppointmentDate.HasValue)
            .WithMessage("Appointment date must be in the future")
            .Must(BeValidBusinessHours).When(x => x.AppointmentDate.HasValue)
            .WithMessage("Appointment must be during business hours (9:00 AM - 7:00 PM)");

        RuleFor(x => x.Status)
            .InclusiveBetween(1, 4).When(x => x.Status.HasValue)
            .WithMessage("Status must be between 1 (Pending) and 4 (Cancelled)");

        RuleFor(x => x.Notes)
            .MaximumLength(500).When(x => !string.IsNullOrEmpty(x.Notes))
            .WithMessage("Notes cannot exceed 500 characters");
    }

    private bool BeInFuture(DateTime? date)
    {
        return !date.HasValue || date.Value > DateTime.UtcNow;
    }

    private bool BeValidBusinessHours(DateTime? date)
    {
        if (!date.HasValue) return true;
        var hour = date.Value.Hour;
        return hour >= 9 && hour < 19; // 9 AM to 7 PM
    }
}


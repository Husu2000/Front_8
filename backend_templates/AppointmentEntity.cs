using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace TriVibe.Domain.Entities;

[Table("Appointments")]
public class Appointment
{
    [Key]
    public Guid Id { get; set; }

    [Required]
    public Guid CustomerId { get; set; }

    [Required]
    public Guid BarberId { get; set; }

    [Required]
    public Guid ServiceId { get; set; }

    [Required]
    public DateTime AppointmentDate { get; set; }

    [Required]
    public int Status { get; set; } // 1=Pending, 2=Confirmed, 3=Completed, 4=Cancelled

    public string? Notes { get; set; }

    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedDate { get; set; }

    public bool IsDeleted { get; set; } = false;

    public DateTime? DeletedDate { get; set; }

    // Navigation properties
    [ForeignKey(nameof(CustomerId))]
    public virtual Customer? Customer { get; set; }

    [ForeignKey(nameof(BarberId))]
    public virtual Barber? Barber { get; set; }

    [ForeignKey(nameof(ServiceId))]
    public virtual Service? Service { get; set; }
}


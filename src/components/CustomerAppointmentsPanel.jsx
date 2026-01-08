import { useState, useEffect, useMemo } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Clock, User, Phone, Mail, X, Loader2, AlertCircle, Edit, CheckCircle2 } from 'lucide-react';
import api from '../api';

// AppointmentStatus enum
const AppointmentStatus = {
  Pending: 0,
  Confirmed: 1,
  Canceled: 2
};

const timeSlots = [
  '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
  '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
  '6:00 PM', '6:30 PM'
];

// Transform API appointment data to component format
const transformAppointment = (apiAppointment) => {
  const appointment = apiAppointment;
  
  // Extract date - handle ISO format like "2026-01-02T05:00:00"
  let appointmentDate;
  let dateValue = appointment.date || appointment.appointmentDate || appointment.scheduledDate;
  
  if (dateValue) {
    appointmentDate = new Date(dateValue);
    const year = appointmentDate.getFullYear();
    if (isNaN(appointmentDate.getTime()) || year < 1900) {
      return null;
    }
  } else {
    return null;
  }

  // Extract time from appointmentDate
  let time = appointment.time || appointment.appointmentTime || appointment.scheduledTime;
  if (!time && appointmentDate) {
    const hours = appointmentDate.getHours();
    const minutes = appointmentDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    time = `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  }

  // Extract barber information
  // API returns barberEmail as a string, not a full object
  let barber;
  let barberId = null;
  
  if (appointment.barber && typeof appointment.barber === 'object') {
    // Full barber object (if available)
    barberId = appointment.barber.id || appointment.barberId || appointment.BarberId || null;
    barber = {
      id: barberId,
      name: appointment.barber.firstName && appointment.barber.lastName
        ? `${appointment.barber.firstName} ${appointment.barber.lastName}`
        : appointment.barber.name || 'Unknown Barber',
      email: appointment.barber.email || appointment.barber.BarberEmail || '',
      phone: appointment.barber.phoneNumber || appointment.barber.phone || ''
    };
  } else {
    // Just barberEmail string (from GetByCustomerEmail response)
    const barberEmail = appointment.barberEmail || appointment.barber?.email || '';
    barberId = appointment.barberId || appointment.BarberId || null;
    // Extract a display name from email (e.g., "barber@gmail.com" -> "Barber")
    const barberName = barberEmail 
      ? barberEmail.split('@')[0].charAt(0).toUpperCase() + barberEmail.split('@')[0].slice(1)
      : 'Barber';
    barber = {
      id: barberId,
      name: barberName,
      email: barberEmail,
      phone: ''
    };
  }

  // Extract service information
  // API returns serviceName as a string, not a full object
  let service;
  let serviceId = null;
  
  if (appointment.service && typeof appointment.service === 'object') {
    // Full service object (if available)
    serviceId = appointment.service.id || appointment.serviceId || appointment.ServiceId || null;
    service = {
      id: serviceId,
      name: appointment.service.name || 'Unknown Service',
      duration: appointment.service.durationInMinutes || 30,
      price: appointment.service.price || 0
    };
  } else {
    // Just serviceName string (from GetByCustomerEmail response)
    const serviceName = appointment.serviceName || appointment.service?.name || 'Unknown Service';
    serviceId = appointment.serviceId || appointment.ServiceId || null;
    service = {
      id: serviceId,
      name: serviceName,
      duration: appointment.durationInMinutes || 30,
      price: appointment.price || 0
    };
  }

  // Extract status
  // Status: 0 = Pending, 1 = Confirmed, 2 = Canceled
  let status = AppointmentStatus.Pending;
  if (appointment.status !== undefined && appointment.status !== null) {
    const statusValue = typeof appointment.status === 'number'
      ? appointment.status
      : parseInt(appointment.status, 10);
    // Map backend status (0=Pending, 1=Confirmed, 2=Canceled) to our enum
    if (!isNaN(statusValue)) {
      if (statusValue === 0) status = AppointmentStatus.Pending;
      else if (statusValue === 1) status = AppointmentStatus.Confirmed;
      else if (statusValue === 2) status = AppointmentStatus.Canceled;
    }
  }

  return {
    id: appointment.id || appointment.appointmentId || `appt-${Date.now()}-${Math.random()}`,
    date: appointmentDate,
    time: time || '9:00 AM',
    barber: barber,
    barberId: barberId,
    service: service,
    serviceId: serviceId,
    status: status,
    notes: appointment.notes || ''
  };
};

const getStatusText = (status) => {
  switch (status) {
    case AppointmentStatus.Confirmed:
      return 'Confirmed';
    case AppointmentStatus.Pending:
      return 'Pending';
    case AppointmentStatus.Canceled:
      return 'Canceled';
    default:
      return 'Unknown';
  }
};

// Edit Appointment Dialog Component
function EditAppointmentDialog({ appointment, open, onOpenChange, onUpdate, user }) {
  const [selectedService, setSelectedService] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(1);
  const [allBarberAppointments, setAllBarberAppointments] = useState([]);
  const [bookedTimes, setBookedTimes] = useState(new Set());
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [lastUpdateTime, setLastUpdateTime] = useState(0);

  useEffect(() => {
    if (open && appointment) {
      // Initialize with appointment data
      setSelectedDate(new Date(appointment.date));
      setSelectedTime(appointment.time);
      // Initialize service
      setSelectedService(appointment.service ? { 
        id: appointment.serviceId, 
        name: appointment.service.name 
      } : null);
      // Initialize barber - ensure email is always set from appointment data
      const initialBarberEmail = appointment.barber?.email || 
                                 appointment.barberEmail || 
                                 '';
      setSelectedBarber(appointment.barber || initialBarberEmail ? {
        id: appointment.barberId,
        name: appointment.barber?.name || 'Barber',
        email: initialBarberEmail
      } : null);
      setStep(1);
      setError(null);
      fetchServices();
      fetchBarbers();
    }
  }, [open, appointment]);

  const fetchServices = async () => {
    try {
      const response = await api.service.getAllServices({ Page: 1, Size: 100 });
      let servicesList = [];
      
      if (Array.isArray(response)) {
        servicesList = response;
      } else if (response?.data) {
        servicesList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      } else if (response?.items) {
        servicesList = response.items;
      } else if (response?.result) {
        servicesList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      } else {
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          servicesList = response[arrayKeys[0]];
        }
      }
      
      setServices(servicesList);
    } catch (err) {
      console.error('Error fetching services:', err);
      setError('Failed to load services. Please try again.');
    }
  };

  const fetchBarbers = async () => {
    try {
      const response = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
      let barbersList = [];
      
      if (Array.isArray(response)) {
        barbersList = response;
      } else if (response?.data) {
        barbersList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      } else if (response?.items) {
        barbersList = response.items;
      } else if (response?.result) {
        barbersList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      } else {
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          barbersList = response[arrayKeys[0]];
        }
      }
      
      setBarbers(barbersList);
    } catch (err) {
      console.error('Error fetching barbers:', err);
      setError('Failed to load barbers. Please try again.');
    }
  };

  // Fetch barber appointments to check time slot availability
  const fetchBarberAppointments = async () => {
    const barberEmail = selectedBarber?.email || appointment?.barber?.email;
    if (!barberEmail) return;
    
    setLoadingAppointments(true);
    try {
      const response = await api.appointment.getByBarberEmail({
        BarberEmail: barberEmail,
        Page: 1,
        Size: 1000
      });

      let appointmentsList = [];
      if (Array.isArray(response)) {
        appointmentsList = response;
      } else if (response?.data && Array.isArray(response.data)) {
        appointmentsList = response.data;
      } else if (response?.items) {
        appointmentsList = response.items;
      } else if (response?.result) {
        appointmentsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      }

      setAllBarberAppointments(appointmentsList);

      // Filter appointments for selected date and extract booked times
      const selectedDateString = selectedDate.toDateString();
      const appointmentsForDate = appointmentsList.filter(apt => {
        const aptDate = apt.appointmentDate ? new Date(apt.appointmentDate) : null;
        if (!aptDate) return false;
        return aptDate.toDateString() === selectedDateString && apt.id !== appointment.id; // Exclude current appointment
      });

      // Extract booked time slots
      const booked = new Set();
      appointmentsForDate.forEach(apt => {
        const aptDate = new Date(apt.appointmentDate);
        const hours = aptDate.getHours();
        const minutes = aptDate.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        const timeStr = `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
        booked.add(timeStr);
      });

      setBookedTimes(booked);
    } catch (err) {
      console.error('Error fetching barber appointments:', err);
    } finally {
      setLoadingAppointments(false);
    }
  };

  // Fetch barber appointments when barber changes
  useEffect(() => {
    if (open && appointment && selectedBarber) {
      const barberEmail = selectedBarber.email;
      if (!barberEmail) return;
      
      setLoadingAppointments(true);
      const fetchAppointments = async () => {
        try {
          const response = await api.appointment.getByBarberEmail({
            BarberEmail: barberEmail,
            Page: 1,
            Size: 1000
          });

          let appointmentsList = [];
          if (Array.isArray(response)) {
            appointmentsList = response;
          } else if (response?.data && Array.isArray(response.data)) {
            appointmentsList = response.data;
          } else if (response?.items) {
            appointmentsList = response.items;
          } else if (response?.result) {
            appointmentsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
          }

          setAllBarberAppointments(appointmentsList);
        } catch (err) {
          console.error('Error fetching barber appointments:', err);
        } finally {
          setLoadingAppointments(false);
        }
      };
      
      fetchAppointments();
    }
  }, [selectedBarber, open, appointment]);

  // Update booked times when selected date changes
  useEffect(() => {
    if (open && appointment && allBarberAppointments.length > 0) {
      const selectedDateString = selectedDate.toDateString();
      const appointmentsForDate = allBarberAppointments.filter(apt => {
        const aptDate = apt.appointmentDate ? new Date(apt.appointmentDate) : null;
        if (!aptDate) return false;
        return aptDate.toDateString() === selectedDateString && apt.id !== appointment.id;
      });

      const booked = new Set();
      appointmentsForDate.forEach(apt => {
        const aptDate = new Date(apt.appointmentDate);
        const hours = aptDate.getHours();
        const minutes = aptDate.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        const timeStr = `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
        booked.add(timeStr);
      });

      setBookedTimes(booked);
    }
  }, [selectedDate, allBarberAppointments, open, appointment]);

  const handleUpdate = async () => {
    // Prevent multiple simultaneous requests
    if (loading) {
      return;
    }

    // Prevent rapid successive requests (backend DbContext concurrency issue)
    const now = Date.now();
    const timeSinceLastUpdate = now - lastUpdateTime;
    if (timeSinceLastUpdate < 2000) { // Wait at least 2 seconds between updates
      const waitTime = Math.ceil((2000 - timeSinceLastUpdate) / 1000);
      setError(`Please wait ${waitTime} second${waitTime > 1 ? 's' : ''} before updating again.`);
      return;
    }

    if (!selectedService || !selectedBarber || !selectedTime) {
      setError('Please select service, barber, and time');
      return;
    }

    // Check if time slot is available
    if (bookedTimes.has(selectedTime)) {
      setError('This time slot is already booked. Please select a different time.');
      return;
    }

    setLoading(true);
    setError(null);
    setLastUpdateTime(now);

    try {
      // Combine date and time - same approach as BookingDialog
      const [timeStr, period] = selectedTime.split(' ');
      const [hours, minutes] = timeStr.split(':').map(Number);
      
      if (isNaN(hours) || isNaN(minutes)) {
        setError('Invalid time selected. Please select a valid time.');
        setLoading(false);
        return;
      }
      
      let appointmentHours = hours;
      if (period === 'PM' && hours !== 12) {
        appointmentHours += 12;
      } else if (period === 'AM' && hours === 12) {
        appointmentHours = 0;
      }

      // Format date preserving the exact local time the user selected
      // The issue: toISOString() converts to UTC, causing time shifts (e.g., 10:00 AM becomes 07:00 AM)
      // Solution: Send the time as the user selected it, treating it as if it were local time
      // This way, when backend stores it, it stores the exact time the user selected
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      const hour = String(appointmentHours).padStart(2, '0');
      const minute = String(minutes).padStart(2, '0');
      const second = '00';
      
      // Format as ISO 8601: YYYY-MM-DDTHH:mm:ss (local time as-is, no UTC conversion)
      // Example: "2026-01-14T10:00:00" (not "2026-01-14T07:00:00.000Z")
      const appointmentDateISO = `${year}-${month}-${day}T${hour}:${minute}:${second}`;
      
      // Debug logging in development
      if (import.meta.env.DEV) {
        const appointmentDateObj = new Date(selectedDate);
        appointmentDateObj.setHours(appointmentHours, minutes, 0, 0);
        const utcVersion = appointmentDateObj.toISOString();
        console.log('Appointment date formatting:', {
          selectedDate: selectedDate.toDateString(),
          selectedTime,
          userSelectedLocalTime: `${hour}:${minute}`,
          sendingAsISO: appointmentDateISO,
          whatToISOStringWouldSend: utcVersion,
          timezoneOffset: appointmentDateObj.getTimezoneOffset(),
          explanation: `User selected ${selectedTime}. Sending "${appointmentDateISO}" (local time as-is) instead of "${utcVersion}" (UTC converted)`
        });
      }

      // Get barber email - prioritize selected barber, fallback to original appointment barber
      const barberEmail = selectedBarber?.email || 
                         appointment?.barber?.email || 
                         appointment?.barberEmail || 
                         '';
      
      if (!barberEmail) {
        setError('Barber email is missing. Please select a barber.');
        setLoading(false);
        return;
      }

      // Use the format: appointmentId, appointmentDate, status, barberEmail, customerEmail, serviceName
      const updatePayload = {
        appointmentId: appointment.id,
        appointmentDate: appointmentDateISO, // Format: "2026-01-06T13:19:49.682Z"
        status: appointment.status, // Keep same status
        barberEmail: barberEmail, // Use selected barber email or fallback to original
        customerEmail: user.email, // Keep same customer
        serviceName: selectedService.name // Use selected service
      };

      if (import.meta.env.DEV) {
        console.log('Updating appointment with payload:', JSON.stringify(updatePayload, null, 2));
        console.log('appointmentDate format:', appointmentDateISO);
        console.log('appointmentDate type:', typeof appointmentDateISO);
      }

      await api.appointment.updateAppointment(updatePayload);
      
      // Success - wait a moment for backend to complete, then refresh and close
      // This helps prevent DbContext concurrency issues
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Refresh appointments and close dialog
      onUpdate();
      onOpenChange(false);
    } catch (err) {
      console.error('Error updating appointment:', err);
      
      // Provide user-friendly error message
      let errorMessage = 'Failed to update appointment. Please try again.';
      
      if (err.message) {
        // Check for specific error types
        if (err.message.includes('InvalidOperationException') || 
            err.message.includes('DbContext') ||
            err.message.includes('concurrent')) {
          errorMessage = 'The server is busy processing another request. Please wait a moment and try again.';
        } else if (err.message.includes('time slot') || err.message.includes('already booked')) {
          errorMessage = 'This time slot is no longer available. Please select a different time.';
        } else if (err.message.includes('validation') || err.message.includes('required')) {
          errorMessage = 'Please check that all fields are filled correctly.';
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-amber-200 flex items-center justify-between">
          <div>
            <h2 className="text-2xl text-amber-950 font-bold">Update Appointment</h2>
            <p className="text-amber-700 mt-1">Change service, barber, date, or time</p>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="p-2 hover:bg-amber-50 rounded-md transition-colors"
          >
            <X className="w-6 h-6 text-amber-900" />
          </button>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
              {error}
            </div>
          )}

          {/* Step 1: Service Selection */}
          {step === 1 && (
            <div>
              <h3 className="text-xl font-semibold text-amber-950 mb-4">Select Service</h3>
              {services.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="w-8 h-8 mx-auto mb-4 text-amber-300 animate-spin" />
                  <p className="text-amber-700">Loading services...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {services.map((service) => (
                    <button
                      key={service.id}
                      onClick={() => {
                        setSelectedService(service);
                        setStep(2);
                      }}
                      className={`p-4 border-2 rounded-lg text-left transition-colors ${
                        selectedService?.id === service.id
                          ? 'border-amber-600 bg-amber-50'
                          : 'border-amber-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="font-semibold text-amber-950">{service.name}</div>
                      <div className="text-sm text-amber-700 mt-1">
                        Duration: {service.durationInMinutes || 30} min
                        {service.price > 0 && ` • $${service.price}`}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Barber Selection */}
          {step === 2 && (
            <div>
              <h3 className="text-xl font-semibold text-amber-950 mb-4">Select Barber</h3>
              {barbers.length === 0 ? (
                <div className="text-center py-8">
                  <Loader2 className="w-8 h-8 mx-auto mb-4 text-amber-300 animate-spin" />
                  <p className="text-amber-700">Loading barbers...</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3">
                    {barbers.map((barber) => (
                      <button
                        key={barber.id}
                        onClick={() => {
                          setSelectedBarber({
                            id: barber.id,
                            name: `${barber.firstName} ${barber.lastName}`,
                            email: barber.email
                          });
                          setStep(3);
                        }}
                        className={`p-4 border-2 rounded-lg text-left transition-colors ${
                          selectedBarber?.id === barber.id
                            ? 'border-amber-600 bg-amber-50'
                            : 'border-amber-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="font-semibold text-amber-950">
                          {barber.firstName} {barber.lastName}
                        </div>
                        {barber.email && (
                          <div className="text-sm text-amber-700 mt-1">{barber.email}</div>
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setStep(1)}
                    className="mt-4 px-4 py-2 text-amber-700 hover:text-amber-900"
                  >
                    ← Back
                  </button>
                </>
              )}
            </div>
          )}

          {/* Step 3: Date and Time Selection */}
          {step === 3 && (
            <div>
              <h3 className="text-xl font-semibold text-amber-950 mb-4">Select Date & Time</h3>
              <p className="text-sm text-amber-700 mb-4">Select a date and time that is available. Booked time slots are disabled.</p>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-amber-950 mb-2">Date</label>
                <div className="flex justify-center">
                  <Calendar
                    onChange={(date) => {
                      setSelectedDate(date);
                      setSelectedTime(''); // Clear time when date changes
                    }}
                    value={selectedDate}
                    minDate={new Date()}
                    className="react-calendar-custom"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-amber-950 mb-2">Time</label>
                {loadingAppointments ? (
                  <div className="text-center py-4 text-amber-700">
                    <Loader2 className="w-6 h-6 mx-auto animate-spin" />
                    <p className="text-sm mt-2">Checking availability...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {timeSlots.map((timeSlot) => {
                      const isBooked = bookedTimes.has(timeSlot);
                      const isDisabled = isBooked || loadingAppointments;
                      return (
                        <button
                          key={timeSlot}
                          onClick={() => !isDisabled && setSelectedTime(timeSlot)}
                          disabled={isDisabled}
                          className={`p-3 border-2 rounded-lg transition-colors ${
                            selectedTime === timeSlot
                              ? 'border-amber-600 bg-amber-50 text-amber-950 font-semibold'
                              : isDisabled
                              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                              : 'border-amber-200 hover:border-amber-400 text-amber-700'
                          }`}
                          title={isBooked ? 'This time slot is already booked' : ''}
                        >
                          {timeSlot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 px-4 py-2 border border-amber-300 text-amber-700 rounded-md hover:bg-amber-50"
                >
                  ← Back
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={loading || !selectedTime}
                  className="flex-1 px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Update Appointment
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CustomerAppointmentsPanel({ show, onClose, user }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  // Fetch appointments from API
  const fetchAppointments = async () => {
    if (!user || !user.email) {
      setError('User email not found. Please log in again.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Use GetByCustomerEmail endpoint with CustomerEmail parameter
      if (import.meta.env.DEV) {
        console.log('=== Fetching Customer Appointments ===');
        console.log('User email:', user.email);
        console.log('Endpoint: /api/Appointment/GetByCustomerEmail');
      }
      
      // Use GetByCustomerEmail endpoint - same pattern as GetByBarberEmail
      // Add pagination parameters to get all appointments
      const response = await api.appointment.getByCustomerEmail({ 
        CustomerEmail: user.email,
        Page: 1,
        Size: 1000  // Get all appointments (same as barber panel)
      });
      
      if (import.meta.env.DEV) {
        console.log('=== GetByCustomerEmail Response ===');
        console.log('Response type:', typeof response);
        console.log('Is array:', Array.isArray(response));
        console.log('Full response:', JSON.stringify(response, null, 2));
      }
      
      // Handle different response structures
      // GetByCustomerEmail returns: { data: [...], page: 11, size: 1, totalCount: 12 }
      let appointmentsList = [];
      
      if (Array.isArray(response)) {
        appointmentsList = response;
        if (import.meta.env.DEV) {
          console.log('Response is direct array, count:', appointmentsList.length);
        }
      } else if (response?.data && Array.isArray(response.data)) {
        // Primary structure: { data: [...], page, size, totalCount }
        appointmentsList = response.data;
        if (import.meta.env.DEV) {
          console.log('Response has data array, count:', appointmentsList.length);
          console.log('Pagination info:', {
            page: response.page,
            size: response.size,
            totalCount: response.totalCount
          });
        }
      } else if (response?.data && !Array.isArray(response.data)) {
        // Data might be an object with items
        appointmentsList = response.data?.items || [];
        if (import.meta.env.DEV) {
          console.log('Response has data object with items, count:', appointmentsList.length);
        }
      } else if (response?.items) {
        appointmentsList = response.items;
        if (import.meta.env.DEV) {
          console.log('Response has items property, count:', appointmentsList.length);
        }
      } else if (response?.result) {
        appointmentsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
        if (import.meta.env.DEV) {
          console.log('Response has result property, count:', appointmentsList.length);
        }
      } else {
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          appointmentsList = response[arrayKeys[0]];
          if (import.meta.env.DEV) {
            console.log('Found array in response key:', arrayKeys[0], 'count:', appointmentsList.length);
          }
        } else {
          if (import.meta.env.DEV) {
            console.warn('No appointments array found in response. Response keys:', Object.keys(response || {}));
            console.warn('Full response structure:', response);
          }
        }
      }
      
      if (import.meta.env.DEV) {
        console.log('Final appointmentsList count:', appointmentsList.length);
        if (appointmentsList.length > 0) {
          console.log('First appointment:', appointmentsList[0]);
        }
      }

      // Transform API data to component format
      const transformedAppointments = appointmentsList
        .map((apt, index) => {
          try {
            return transformAppointment(apt);
          } catch (err) {
            console.warn(`Failed to transform appointment at index ${index}:`, apt, err);
            return null;
          }
        })
        .filter(apt => apt !== null);

      // Sort appointments by date and time
      transformedAppointments.sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        if (dateA.getTime() !== dateB.getTime()) {
          return dateA.getTime() - dateB.getTime();
        }
        return a.time.localeCompare(b.time);
      });

      setAppointments(transformedAppointments);
    } catch (err) {
      console.error('Error fetching customer appointments:', err);
      setError(err.message || 'Failed to load appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (show && user) {
      fetchAppointments();
    }
  }, [show, user]);

  const handleEdit = (appointment) => {
    setEditingAppointment(appointment);
    setEditDialogOpen(true);
  };

  const handleUpdateComplete = () => {
    fetchAppointments();
  };

  if (!show) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
          <div className="p-6 border-b border-amber-200 flex items-center justify-between">
            <div>
              <h2 className="text-2xl text-amber-950 font-bold">My Appointments</h2>
              <p className="text-amber-700 mt-1">View and manage your appointments</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-amber-50 rounded-md transition-colors"
            >
              <X className="w-6 h-6 text-amber-900" />
            </button>
          </div>

          <div className="flex-1 p-6 overflow-y-auto">
            {loading ? (
              <div className="text-center py-12 text-amber-700">
                <Loader2 className="w-16 h-16 mx-auto mb-4 text-amber-300 animate-spin" />
                <p className="text-lg">Loading appointments...</p>
              </div>
            ) : error ? (
              <div className="text-center py-12 text-amber-700">
                <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-300" />
                <p className="text-lg text-red-600">{error}</p>
                <button
                  onClick={fetchAppointments}
                  className="mt-4 px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800"
                >
                  Try Again
                </button>
              </div>
            ) : appointments.length === 0 ? (
              <div className="text-center py-12 text-amber-700">
                <Clock className="w-16 h-16 mx-auto mb-4 text-amber-300" />
                <p className="text-lg">No appointments found</p>
                <p className="text-sm mt-2">You don't have any appointments yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-amber-950 mb-4">
                  All Appointments ({appointments.length})
                </h3>
                {appointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="border border-amber-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Clock className="w-6 h-6 text-amber-600" />
                        <div>
                          <span className="font-semibold text-lg text-amber-950">{appointment.time}</span>
                          <span className="text-amber-700 ml-2">{appointment.date.toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-4 py-2 text-sm rounded-md ${
                          appointment.status === AppointmentStatus.Confirmed
                            ? 'bg-green-100 text-green-700'
                            : appointment.status === AppointmentStatus.Pending
                            ? 'bg-yellow-100 text-yellow-700'
                            : appointment.status === AppointmentStatus.Canceled
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {getStatusText(appointment.status)}
                        </span>
                        <button
                          onClick={() => handleEdit(appointment)}
                          className="px-4 py-2 bg-amber-700 text-white rounded-md hover:bg-amber-800 flex items-center gap-2"
                        >
                          <Edit className="w-4 h-4" />
                          Update
                        </button>
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="w-5 h-5 text-amber-600" />
                        <span className="font-medium text-amber-950">Barber: {appointment.barber.name}</span>
                      </div>
                      {appointment.barber.email && (
                        <div className="flex items-center gap-2 mb-2 text-sm text-amber-700">
                          <Mail className="w-4 h-4" />
                          <span>{appointment.barber.email}</span>
                        </div>
                      )}
                      {appointment.barber.phone && (
                        <div className="flex items-center gap-2 mb-2 text-sm text-amber-700">
                          <Phone className="w-4 h-4" />
                          <span>{appointment.barber.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-amber-100">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-amber-950">Service:</span>
                        <span className="text-amber-700">{appointment.service.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-amber-700">
                        <Clock className="w-4 h-4" />
                        <span>Duration: {appointment.service.duration} minutes</span>
                      </div>
                      {appointment.service.price > 0 && (
                        <div className="flex items-center gap-2 text-sm text-amber-700 mt-1">
                          <span>Price: ${appointment.service.price}</span>
                        </div>
                      )}
                      {appointment.notes && (
                        <div className="mt-3 p-3 bg-amber-50 rounded-md">
                          <p className="text-sm text-amber-800">
                            <span className="font-medium">Notes: </span>
                            {appointment.notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {editingAppointment && (
        <EditAppointmentDialog
          appointment={editingAppointment}
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onUpdate={handleUpdateComplete}
          user={user}
        />
      )}
    </>
  );
}

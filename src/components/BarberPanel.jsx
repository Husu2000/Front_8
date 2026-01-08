import { useState, useEffect } from 'react';
import CalendarComponent from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Calendar as CalendarIcon, Clock, User, Phone, Mail, LogOut, Home, Loader2, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import api from '../api';

// AppointmentStatus enum
const AppointmentStatus = {
  Pending: 0,
  Confirmed: 1,
  Canceled: 2
};

// Transform API appointment data to component format
const transformAppointment = (apiAppointment) => {
  // Handle different API response structures
  const appointment = apiAppointment;
  
  // Extract date - could be ISO string, Date object, or separate date/time fields
  // Handle invalid dates (DateTime.MinValue from .NET shows as 0001-01-01)
  let appointmentDate;
  let dateValue = appointment.date || appointment.appointmentDate || appointment.scheduledDate;
  
  if (dateValue) {
    appointmentDate = new Date(dateValue);
    // Check if date is invalid (NaN, or DateTime.MinValue from .NET = 0001-01-01)
    const year = appointmentDate.getFullYear();
    if (isNaN(appointmentDate.getTime()) || year < 1900) {
      // Invalid date or DateTime.MinValue, skip this appointment by returning null
      return null;
    }
  } else {
    // No date field found, skip this appointment
    return null;
  }

  // Extract time - could be separate time field or part of datetime
  let time = appointment.time || appointment.appointmentTime || appointment.scheduledTime;
  if (!time && appointmentDate) {
    // Extract time from datetime if time is not separate
    const hours = appointmentDate.getHours();
    const minutes = appointmentDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    time = `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
  }

  // Extract customer information
  let customer;
  if (appointment.customer && typeof appointment.customer === 'object') {
    // Customer is already an object
    customer = {
      id: appointment.customer.id || appointment.customerId || 'unknown',
      name: appointment.customer.name || 
            `${appointment.customer.firstName || ''} ${appointment.customer.lastName || ''}`.trim() ||
            appointment.CustomerName ||
            appointment.customerName ||
            'Unknown Customer',
      email: appointment.customer.email || appointment.customerEmail || '',
      phone: appointment.customer.phone || appointment.customer.phoneNumber || appointment.customerPhone || ''
    };
  } else {
    // Customer data is in separate fields
    customer = {
      id: appointment.customerId || 'unknown',
      name: appointment.CustomerName || appointment.customerName || 'Unknown Customer',
      email: appointment.customerEmail || '',
      phone: appointment.customerPhone || ''
    };
  }

  // Extract service information
  const service = appointment.serviceName || 
                 appointment.service?.name || 
                 appointment.serviceName ||
                 'Service';

  // Extract status - preserve enum values (0 = Pending, 1 = Confirmed, 2 = Canceled)
  let status = AppointmentStatus.Pending; // Default to Pending (0)
  if (appointment.status !== undefined && appointment.status !== null) {
    // Convert to number if it's a string
    const statusValue = typeof appointment.status === 'number' 
      ? appointment.status 
      : parseInt(appointment.status, 10);
    // Only accept valid enum values (0, 1, 2)
    if (!isNaN(statusValue) && [0, 1, 2].includes(statusValue)) {
      status = statusValue;
    }
  } else if (appointment.appointmentStatus !== undefined && appointment.appointmentStatus !== null) {
    const statusValue = typeof appointment.appointmentStatus === 'number'
      ? appointment.appointmentStatus
      : parseInt(appointment.appointmentStatus, 10);
    if (!isNaN(statusValue) && [0, 1, 2].includes(statusValue)) {
      status = statusValue;
    }
  }

  return {
    id: appointment.id || appointment.appointmentId || `appt-${Date.now()}-${Math.random()}`,
    date: appointmentDate,
    time: time || '9:00 AM',
    customer: customer,
    service: service,
    status: status // Keep as number enum value (0, 1, or 2)
  };
};

export function BarberPanel({ onLogout, onBackToSite, onShowProfile, user }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [processingAppointments, setProcessingAppointments] = useState(new Set());

  // Fetch appointments from API
  const fetchAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      // Get barber email from user object
      const barberEmail = user?.email;
      if (!barberEmail) {
        console.error('Barber email not found. Please log in again.');
        setAppointments([]);
        setLoading(false);
        return;
      }

      // Use Appointment API to get appointments by barber email (case-sensitive: BarberEmail)
      const response = await api.appointment.getByBarberEmail({ 
        BarberEmail: barberEmail,
        Page: 1, 
        Size: 1000 
      });
      
      // Handle different response structures
      let appointmentsList = [];
      
      if (Array.isArray(response)) {
        appointmentsList = response;
      } else if (response?.data) {
        appointmentsList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      } else if (response?.items) {
        appointmentsList = response.items;
      } else if (response?.result) {
        appointmentsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      } else {
        // Try to find any array property
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          appointmentsList = response[arrayKeys[0]];
        }
      }

      // Only log in development
      if (import.meta.env.DEV) {
        console.log('BarberPanel - Appointments API Response:', response);
        console.log('BarberPanel - Extracted Appointments List:', appointmentsList);
      }

      // Transform API data to component format and filter out invalid appointments (null dates)
      const transformedAppointments = appointmentsList
        .map(transformAppointment)
        .filter(apt => apt !== null); // Filter out appointments with invalid dates (DateTime.MinValue)

      // Sort appointments by date and time (keep all appointments including declined ones)
      const sortedAppointments = transformedAppointments.sort((a, b) => {
        if (a.date.getTime() !== b.date.getTime()) {
          return a.date.getTime() - b.date.getTime();
        }
        return a.time.localeCompare(b.time);
      });

      setAppointments(sortedAppointments);
    } catch (err) {
      // Handle 401/403 errors (unauthorized/forbidden)
      if (err.status === 401 || err.status === 403) {
        setError('You are not authorized to view appointments. Please log in again.');
        setAppointments([]);
      } else if (err.status === 404 || err.message?.includes('404') || err.message?.includes('Not Found')) {
        // Silently handle 404 - endpoint might not exist yet
        setAppointments([]);
        setError(null);
      } else {
        // Show error for other errors
        console.error('Error fetching appointments:', err);
        console.error('Error fetching appointments:', err.message || 'Failed to load appointments. Please try again later.', err);
        setAppointments([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  // Handle taking an appointment - confirms the appointment (status: Pending -> Confirmed)
  const handleTakeAppointment = async (appointmentId) => {
    if (processingAppointments.has(appointmentId)) return;
    
    // Find the appointment to check status
    const appointment = appointments.find(apt => apt.id === appointmentId);
    if (!appointment) return;
    
    // Only allow taking if status is Pending (0)
    if (appointment.status !== AppointmentStatus.Pending) {
      return;
    }
    
    setProcessingAppointments(prev => new Set(prev).add(appointmentId));
    
    // Store original status for potential error recovery
    const originalStatus = appointment.status;
    
    try {
      // Optimistically update UI immediately - change status to Confirmed (1)
      setAppointments(prevAppointments => 
        prevAppointments.map(apt => 
          apt.id === appointmentId 
            ? { ...apt, status: AppointmentStatus.Confirmed }
            : apt
        )
      );
      
      // Call API to confirm the appointment
      await api.appointment.takeAppointment(appointmentId);
      
      // Refresh appointments after successful action to ensure consistency
      await fetchAppointments();
    } catch (err) {
      console.error('Error taking appointment:', err);
      setError(err.message || 'Failed to take appointment. Please try again.');
      
      // Revert optimistic update on error - restore original status
      setAppointments(prevAppointments => 
        prevAppointments.map(apt => 
          apt.id === appointmentId 
            ? { ...apt, status: originalStatus }
            : apt
        )
      );
      
      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000);
    } finally {
      setProcessingAppointments(prev => {
        const newSet = new Set(prev);
        newSet.delete(appointmentId);
        return newSet;
      });
    }
  };

  // Handle declining an appointment - deletes the appointment via API
  const handleDeclineAppointment = async (appointmentId) => {
    if (processingAppointments.has(appointmentId)) return;
    
    setProcessingAppointments(prev => new Set(prev).add(appointmentId));
    
    // Store the original appointment for potential error recovery
    const originalAppointment = appointments.find(apt => apt.id === appointmentId);
    
    try {
      // Optimistically remove from UI immediately (filter out)
      setAppointments(prevAppointments => 
        prevAppointments.filter(apt => apt.id !== appointmentId)
      );
      
      // Call DELETE API endpoint
      await api.appointment.deleteAppointment({ appointmentId });
      
      // Refresh appointments after successful deletion to ensure consistency
      await fetchAppointments();
    } catch (err) {
      console.error('Error declining appointment:', err);
      setError(err.message || 'Failed to decline appointment. Please try again.');
      
      // Revert optimistic update on error - restore the appointment
      if (originalAppointment) {
        setAppointments(prevAppointments => {
          // Add back the original appointment if it was removed
          const exists = prevAppointments.find(apt => apt.id === appointmentId);
          if (!exists) {
            return [...prevAppointments, originalAppointment].sort((a, b) => {
              if (a.date.getTime() !== b.date.getTime()) {
                return a.date.getTime() - b.date.getTime();
              }
              return a.time.localeCompare(b.time);
            });
          }
          return prevAppointments;
        });
      } else {
        // If we don't have the original, just refresh from API
        await fetchAppointments();
      }
      
      // Clear error after 5 seconds
      setTimeout(() => setError(null), 5000);
    } finally {
      setProcessingAppointments(prev => {
        const newSet = new Set(prev);
        newSet.delete(appointmentId);
        return newSet;
      });
    }
  };

  const getAppointmentsForDate = (date) => {
    if (!date) return [];
    return appointments.filter(apt => {
      const aptDate = new Date(apt.date);
      return aptDate.toDateString() === date.toDateString();
    });
  };

  const selectedAppointments = getAppointmentsForDate(selectedDate);

  const todayAppointments = getAppointmentsForDate(new Date());
  const confirmedCount = appointments.filter(a => a.status === AppointmentStatus.Confirmed).length;
  const totalCustomers = new Set(appointments.map(a => a.customer.id)).size;
  
  // Helper function to get status text based on enum values
  const getStatusText = (status) => {
    switch (status) {
      case AppointmentStatus.Pending:
        return 'Pending';
      case AppointmentStatus.Confirmed:
        return 'Accepted';
      case AppointmentStatus.Canceled:
        return 'Canceled';
      default:
        return 'Pending';
    }
  };

  return (
    <div className="min-h-screen bg-amber-50">
      {/* Header */}
      <header className="bg-white border-b border-amber-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-amber-950">Barber Dashboard</h1>
              <p className="text-sm text-amber-700">Manage your appointments and customers</p>
            </div>
            <div className="flex items-center gap-3">
              {onShowProfile && (
                <button
                  onClick={onShowProfile}
                  className="px-4 py-2 border border-amber-300 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
                >
                  <User className="w-4 h-4" />
                  Profile
                </button>
              )}
              <button
                onClick={onBackToSite}
                className="px-4 py-2 border border-amber-300 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                Back to Site
              </button>
              <button
                onClick={onLogout}
                className="group px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 font-medium"
              >
                <LogOut className="w-4 h-4 transition-transform group-hover:rotate-12" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 pb-16">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Calendar - Left Side */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-amber-200 rounded-lg shadow-sm p-4 sticky top-24">
              <CalendarComponent
                onChange={setSelectedDate}
                value={selectedDate}
                className="react-calendar-custom"
              />
            </div>
          </div>
          {/* Appointments List - Right Side */}
          <div className="lg:col-span-3">
            <div className="bg-white border border-amber-200 rounded-lg shadow-sm p-6">
              <div className="flex items-center gap-2 mb-6">
                <CalendarIcon className="w-5 h-5 text-amber-700" />
                <h2 className="text-xl font-semibold text-amber-950">
                  {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                </h2>
              </div>
              
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
                  <AlertCircle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="max-h-[600px] overflow-y-auto">
                {loading ? (
                  <div className="text-center py-12 text-amber-700">
                    <Loader2 className="w-16 h-16 mx-auto mb-4 text-amber-300 animate-spin" />
                    <p className="text-lg">Loading appointments...</p>
                  </div>
                ) : selectedAppointments.length === 0 ? (
                  <div className="text-center py-12 text-amber-700">
                    <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-amber-300" />
                    <p className="text-lg">No appointments scheduled</p>
                    <p className="text-sm mt-2">Select a date to view appointments</p>
                  </div>
                ) : (
                  <div className="grid grid-rows-2 gap-6">
                    {selectedAppointments.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="border border-amber-200 rounded-lg p-8 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <Clock className="w-6 h-6 text-amber-600" />
                            <span className="font-semibold text-lg text-amber-950">{appointment.time}</span>
                          </div>
                          <span className={`px-4 py-2 text-base rounded-md ${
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
                        </div>

                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-2">
                            <User className="w-6 h-6 text-amber-600" />
                            <span className="font-medium text-lg text-amber-950">{appointment.customer.name}</span>
                          </div>
                          {appointment.customer.email && (
                            <div className="flex items-center gap-2 mb-2 text-lg text-amber-700">
                              <Mail className="w-5 h-5" />
                              <span>{appointment.customer.email}</span>
                            </div>
                          )}
                          {appointment.customer.phone && (
                            <div className="flex items-center gap-2 text-lg text-amber-700">
                              <Phone className="w-5 h-5" />
                              <span>{appointment.customer.phone}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-amber-100">
                          <p className="text-lg text-amber-900 mb-4">
                            <span className="font-medium">Service:</span> {appointment.service}
                          </p>
                          
                          {/* Action Buttons - Only show when status is Pending (0) */}
                          {appointment.status === AppointmentStatus.Pending && (
                            <div className="flex gap-3 mt-4">
                              <button
                                onClick={() => handleTakeAppointment(appointment.id)}
                                disabled={processingAppointments.has(appointment.id)}
                                className={`flex-1 px-4 py-2 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 font-medium ${
                                  processingAppointments.has(appointment.id)
                                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                    : 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95'
                                }`}
                              >
                                {processingAppointments.has(appointment.id) ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Processing...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    Take Appointment
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => handleDeclineAppointment(appointment.id)}
                                disabled={processingAppointments.has(appointment.id)}
                                style={processingAppointments.has(appointment.id) ? {} : { backgroundColor: '#ef4444' }}
                                className={`flex-1 px-4 py-2 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 font-medium ${
                                  processingAppointments.has(appointment.id)
                                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                    : 'text-white shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95'
                                }`}
                                onMouseEnter={(e) => {
                                  if (!processingAppointments.has(appointment.id)) {
                                    e.target.style.backgroundColor = '#dc2626';
                                  }
                                }}
                                onMouseLeave={(e) => {
                                  if (!processingAppointments.has(appointment.id)) {
                                    e.target.style.backgroundColor = '#ef4444';
                                  }
                                }}
                              >
                                {processingAppointments.has(appointment.id) ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Processing...
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4" />
                                    Decline
                                  </>
                                )}
                              </button>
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
        </div>

        {/* Statistics */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <div className="bg-white border border-amber-200 rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-amber-100 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <p className="text-sm text-amber-700">Today's Appointments</p>
                <p className="text-2xl font-bold text-amber-950">{todayAppointments.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-amber-200 rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <Clock className="w-6 h-6 text-green-700" />
              </div>
              <div>
                <p className="text-sm text-amber-700">Confirmed</p>
                <p className="text-2xl font-bold text-amber-950">{confirmedCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-amber-200 rounded-lg shadow-sm p-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-yellow-100 rounded-lg">
                <User className="w-6 h-6 text-yellow-700" />
              </div>
              <div>
                <p className="text-sm text-amber-700">Total Customers</p>
                <p className="text-2xl font-bold text-amber-950">{totalCustomers}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

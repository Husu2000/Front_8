import ApiClient from '../base.js';

/**
 * Appointment Service
 * Handles appointment-related endpoints matching Swagger exactly
 */
class AppointmentService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Get all appointments
   * @param {Object} params - Query parameters (GetAllAppointmentsQueryRequest)
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of appointments
   */
  async getAllAppointments(params = {}) {
    return this.api.get('/api/Appointment/GetAllAppointments', params);
  }

  /**
   * Get appointment by ID
   * @param {string} id - Appointment UUID (Guid)
   * @returns {Promise} - Appointment data
   */
  async getByAppointmentId(id) {
    return this.api.get('/api/Appointment/GetByAppointmentId', { id });
  }

  /**
   * Get appointments by barber email
   * @param {Object} params - Query parameters (GetByBarberEmailQueryRequest)
   * @param {string} params.BarberEmail - Barber email (case-sensitive: capital B)
   * @param {number} params.Page - Page number (optional)
   * @param {number} params.Size - Page size (optional)
   * @returns {Promise} - List of appointments
   */
  async getByBarberEmail(params) {
    if (!params || !params.BarberEmail) {
      throw new Error('BarberEmail is required');
    }
    return this.api.get('/api/Appointment/GetByBarberEmail', params);
  }

  /**
   * Get appointments by customer email
   * Uses: GET /api/Appointment/GetByCustomerEmail
   * @param {Object} params - Query parameters (GetByCustomerEmailQueryRequest)
   * @param {string} params.CustomerEmail - Customer email (required, case-sensitive: capital C)
   * @returns {Promise} - List of appointments
   */
  async getByCustomerEmail(params) {
    if (!params || !params.CustomerEmail) {
      throw new Error('CustomerEmail is required');
    }
    
    // Backend expects "CustomerEmail" (capital C) - confirmed by validation error
    // Also support Page and Size if provided (similar to getByBarberEmail)
    const requestParams = {
      CustomerEmail: params.CustomerEmail
    };
    
    // Add pagination if provided
    if (params.Page !== undefined) {
      requestParams.Page = params.Page;
    }
    if (params.Size !== undefined) {
      requestParams.Size = params.Size;
    }
    
    if (import.meta.env.DEV) {
      console.log('getByCustomerEmail - Request params:', requestParams);
      console.log('getByCustomerEmail - Email value:', params.CustomerEmail);
    }
    
    return this.api.get('/api/Appointment/GetByCustomerEmail', requestParams);
  }

  /**
   * Add new appointment
   * @param {Object} payload - AddAppointmentCommandRequest (case-sensitive field names)
   * @param {string} payload.barberEmail - Barber email (nullable)
   * @param {string} payload.customerEmail - Customer email (nullable)
   * @param {string} payload.serviceName - Service name (nullable)
   * @param {string} payload.appointmentDate - Appointment date in ISO 8601 format (required)
   * @returns {Promise} - Created appointment response
   */
  async addAppointment(payload) {
    if (!payload) {
      throw new Error('Appointment payload is required');
    }
    
    // Validate appointmentDate is provided
    if (!payload.appointmentDate) {
      throw new Error('Appointment date is required and must be in ISO 8601 format');
    }
    
    // Ensure field names match Swagger exactly (case-sensitive)
    const requestBody = {
      barberEmail: payload.barberEmail || null,
      customerEmail: payload.customerEmail || null,
      serviceName: payload.serviceName || null,
      appointmentDate: payload.appointmentDate // Required - ISO 8601 format
    };
    
    return this.api.post('/api/Appointment/AddAppointment', requestBody);
  }

  /**
   * Delete appointment
   * @param {Object} payload - DeleteAppointmentCommandRequest (case-sensitive field names)
   * @param {string} payload.appointmentId - Appointment UUID
   * @returns {Promise} - Deletion result
   */
  async deleteAppointment(payload) {
    if (!payload || !payload.appointmentId) {
      throw new Error('appointmentId is required in payload');
    }
    // DELETE with body - ensure field name matches Swagger exactly
    const requestBody = {
      appointmentId: payload.appointmentId
    };
    return this.api.delete('/api/Appointment/DeleteAppointment', requestBody);
  }

  /**
   * Take appointment (accept/confirm appointment)
   * @param {string} appointmentId - Appointment UUID
   * @returns {Promise} - Updated appointment response
   */
  async takeAppointment(appointmentId) {
    if (!appointmentId) {
      throw new Error('appointmentId is required');
    }
    const requestBody = {
      appointmentId: appointmentId
    };
    return this.api.post('/api/Appointment/TakeAppointment', requestBody);
  }

  /**
   * Decline appointment (reject/cancel appointment)
   * @param {string} appointmentId - Appointment UUID
   * @returns {Promise} - Updated appointment response
   */
  async declineAppointment(appointmentId) {
    if (!appointmentId) {
      throw new Error('appointmentId is required');
    }
    const requestBody = {
      appointmentId: appointmentId
    };
    return this.api.post('/api/Appointment/DeclineAppointment', requestBody);
  }

  /**
   * Update an appointment
   * Supports two formats:
   * 1. Standard format with IDs: Id, CustomerId, BarberId, ServiceId, AppointmentDate, Status, Notes
   * 2. Customer update format: appointmentId, appointmentDate, status, barberEmail, customerEmail, serviceName
   * @param {Object} payload - UpdateAppointmentCommandRequest or customer update format
   * @param {string} payload.Id - Appointment UUID (required for standard format)
   * @param {string} payload.appointmentId - Appointment UUID (required for customer format)
   * @param {string} payload.CustomerId - Customer UUID (optional)
   * @param {string} payload.BarberId - Barber UUID (optional)
   * @param {string} payload.ServiceId - Service UUID (optional)
   * @param {string} payload.AppointmentDate - Appointment date in ISO 8601 format (optional)
   * @param {string} payload.appointmentDate - Appointment date in ISO 8601 format (for customer format)
   * @param {number} payload.Status - Status (optional)
   * @param {number} payload.status - Status (for customer format)
   * @param {string} payload.barberEmail - Barber email (for customer format)
   * @param {string} payload.customerEmail - Customer email (for customer format)
   * @param {string} payload.serviceName - Service name (for customer format)
   * @param {string} payload.Notes - Notes (optional)
   * @returns {Promise} - Updated appointment response
   */
  async updateAppointment(payload) {
    if (!payload) {
      throw new Error('Payload is required');
    }
    
    // Check if using customer format (has appointmentId instead of Id)
    if (payload.appointmentId) {
      // Customer update format
      const requestBody = {
        appointmentId: payload.appointmentId,
        appointmentDate: payload.appointmentDate,
        status: payload.status,
        barberEmail: payload.barberEmail,
        customerEmail: payload.customerEmail,
        serviceName: payload.serviceName
      };
      
      if (import.meta.env.DEV) {
        console.log('=== UpdateAppointment Request (Customer Format) ===');
        console.log('URL: PUT /api/Appointment/UpdateAppointment');
        console.log('Request Body:', JSON.stringify(requestBody, null, 2));
        console.log('Request Body (parsed):', requestBody);
      }
      
      return this.api.put('/api/Appointment/UpdateAppointment', requestBody);
    } else {
      // Standard format with IDs
      if (!payload.Id) {
        throw new Error('Appointment Id is required');
      }
      
      const requestBody = {
        Id: payload.Id,
        CustomerId: payload.CustomerId || null,
        BarberId: payload.BarberId || null,
        ServiceId: payload.ServiceId || null,
        AppointmentDate: payload.AppointmentDate || null,
        Status: payload.Status || null,
        Notes: payload.Notes || null
      };
      
      return this.api.put('/api/Appointment/UpdateAppointment', requestBody);
    }
  }
}

export default AppointmentService;

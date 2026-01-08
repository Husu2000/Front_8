import ApiClient from '../base.js';

/**
 * Barber Service
 * Handles barber-related endpoints
 */
class BarberService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Get all barbers
   * @param {Object} params - Query parameters
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of barbers
   */
  async getAllBarbers(params = {}) {
    return this.api.get('/api/Barber/GetAllBarbers', params);
  }

  /**
   * Get barber by ID
   * @param {string} id - Barber UUID
   * @returns {Promise} - Barber data
   */
  async getBarberById(id) {
    return this.api.get(`/api/Barber/GetBarberById/${id}`);
  }

  /**
   * Add new barber
   * @param {Object} barberData - Barber data
   * @param {string} barberData.firstName - First name
   * @param {string} barberData.lastName - Last name
   * @param {string} barberData.email - Email
   * @param {string} barberData.password - Password
   * @param {string} barberData.phoneNumber - Phone number
   * @param {number} barberData.age - Age
   * @param {string} barberData.imageUrl - Image URL
   * @param {string} barberData.description - Description
   * @param {number} barberData.rating - Rating
   * @returns {Promise} - Created barber
   */
  async addBarber(barberData) {
    return this.api.post('/api/Barber/AddBarber', barberData);
  }

  /**
   * Update barber
   * @param {Object} barberData - Barber data with ID
   * @param {string} barberData.id - Barber UUID
   * @param {string} barberData.firstName - First name
   * @param {string} barberData.lastName - Last name
   * @param {string} barberData.email - Email
   * @param {string} barberData.phoneNumber - Phone number
   * @param {number} barberData.age - Age
   * @param {string} barberData.imageUrl - Image URL
   * @param {string} barberData.description - Description
   * @returns {Promise} - Updated barber
   */
  async updateBarber(barberData) {
    return this.api.put('/api/Barber/UpdateBarber', barberData);
  }

  /**
   * Delete barber
   * @param {string} id - Barber UUID
   * @returns {Promise} - Deletion result
   */
  async deleteBarber(id) {
    return this.api.delete(`/api/Barber/DeleteBarber/${id}`);
  }

  /**
   * Get appointments for a barber
   * @param {string} barberId - Optional barber UUID. If not provided, uses authenticated barber
   * @param {Object} params - Query parameters
   * @returns {Promise} - List of appointments
   */
  async getAppointments(barberId = null, params = {}) {
    if (barberId) {
      return this.api.get(`/api/Barber/GetAppointments/${barberId}`, params);
    }
    // Try the most common endpoint pattern first
    // If this fails, the error will be thrown and can be handled by the caller
    return this.api.get('/api/Barber/GetAppointments', params);
  }
}

export default BarberService;


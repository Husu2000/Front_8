import ApiClient from '../base.js';

/**
 * Service Service
 * Handles service-related endpoints
 */
class ServiceService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Get all services
   * @param {Object} params - Query parameters
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of services
   */
  async getAllServices(params = {}) {
    return this.api.get('/api/Service/GetAllServices', params);
  }

  /**
   * Get service by ID
   * @param {string} id - Service UUID
   * @returns {Promise} - Service data
   */
  async getServiceById(id) {
    return this.api.get(`/api/Service/GetServiceById/${id}`);
  }

  /**
   * Add new service
   * @param {Object} serviceData - Service data
   * @param {string} serviceData.name - Service name
   * @param {number} serviceData.price - Service price
   * @param {number} serviceData.durationInMinutes - Duration in minutes
   * @returns {Promise} - Created service
   */
  async addService(serviceData) {
    return this.api.post('/api/Service/AddService', serviceData);
  }

  /**
   * Update service
   * @param {Object} serviceData - Service data with ID
   * @param {string} serviceData.id - Service UUID
   * @param {string} serviceData.name - Service name
   * @param {number} serviceData.price - Service price
   * @param {number} serviceData.durationInMinutes - Duration in minutes
   * @returns {Promise} - Updated service
   */
  async updateService(serviceData) {
    return this.api.put('/api/Service/UpdateService', serviceData);
  }

  /**
   * Delete service
   * @param {string} id - Service UUID
   * @returns {Promise} - Deletion result
   */
  async deleteService(id) {
    return this.api.delete(`/api/Service/DeleteService/${id}`);
  }
}

export default ServiceService;


import ApiClient from '../base.js';

/**
 * Customer Service
 * Handles customer-related endpoints
 */
class CustomerService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Get all customers
   * @param {Object} params - Query parameters
   * @param {number} params.Page - Page number
   * @param {number} params.Size - Page size
   * @returns {Promise} - List of customers
   */
  async getAllCustomers(params = {}) {
    return this.api.get('/api/Customer/GetAllCustomers', params);
  }

  /**
   * Get customer by ID
   * @param {string} id - Customer UUID
   * @returns {Promise} - Customer data
   */
  async getCustomerById(id) {
    return this.api.get(`/api/Customer/GetCustomerById/${id}`);
  }

  /**
   * Add new customer
   * @param {Object} customerData - Customer data
   * @param {string} customerData.firstName - First name
   * @param {string} customerData.lastName - Last name
   * @param {string} customerData.passwordHash - Password hash
   * @param {string} customerData.email - Email
   * @param {string} customerData.phoneNumber - Phone number
   * @param {number} customerData.age - Age
   * @returns {Promise} - Created customer
   */
  async addCustomer(customerData) {
    return this.api.post('/api/Customer/AddCustomer', customerData);
  }

  /**
   * Update customer
   * @param {Object} customerData - Customer data with ID
   * @param {string} customerData.id - Customer UUID
   * @param {string} customerData.firstName - First name
   * @param {string} customerData.lastName - Last name
   * @param {string} customerData.email - Email
   * @param {string} customerData.passwordHash - Password hash
   * @param {string} customerData.phoneNumber - Phone number
   * @param {number} customerData.age - Age
   * @returns {Promise} - Updated customer
   */
  async updateCustomer(customerData) {
    return this.api.put('/api/Customer/UpdateCustomer', customerData);
  }

  /**
   * Delete customer
   * @param {string} id - Customer UUID
   * @returns {Promise} - Deletion result
   */
  async deleteCustomer(id) {
    return this.api.delete(`/api/Customer/DeleteCustomer/${id}`);
  }
}

export default CustomerService;


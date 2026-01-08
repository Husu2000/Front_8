import ApiClient from '../base.js';

/**
 * Auth Service
 * Handles authentication endpoints
 */
class AuthService {
  constructor(apiClient) {
    this.api = apiClient;
  }

  /**
   * Login user
   * @param {Object} credentials - Login credentials
   * @param {string} credentials.email - User email
   * @param {string} credentials.password - User password
   * @returns {Promise} - Login response
   */
  async login(credentials) {
    return this.api.post('/api/Auth/Login', credentials);
  }

  /**
   * Register new user
   * @param {Object} userData - Registration data
   * @param {string} userData.firstName - First name
   * @param {string} userData.lastName - Last name
   * @param {string} userData.email - Email
   * @param {string} userData.password - Password
   * @param {string} userData.phoneNumber - Phone number
   * @param {number} userData.userType - User type (1, 2, or 3)
   * @returns {Promise} - Registration response
   */
  async register(userData) {
    return this.api.post('/api/Auth/Register', userData);
  }
}

export default AuthService;


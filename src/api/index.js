import ApiClient from './base.js';
import AuthService from './services/AuthService.js';
import BarberService from './services/BarberService.js';
import CustomerService from './services/CustomerService.js';
import ServiceService from './services/ServiceService.js';
import AppointmentService from './services/AppointmentService.js';
import ReviewService from './services/ReviewService.js';

/**
 * Main API Client
 * Provides access to all API services
 */
class Api {
  constructor(baseURL = null) {
    // In development, use relative URLs (Vite proxy will handle it)
    // In production, use the full API URL
    const apiBaseURL = baseURL || (import.meta.env.DEV ? '' : 'http://localhost:5232');
    this.client = new ApiClient(apiBaseURL);
    this.auth = new AuthService(this.client);
    this.barber = new BarberService(this.client);
    this.customer = new CustomerService(this.client);
    this.service = new ServiceService(this.client);
    this.appointment = new AppointmentService(this.client);
    this.review = new ReviewService(this.client);
    
    // Load token from localStorage and set it
    const savedToken = this.client.loadTokenFromStorage();
    if (savedToken) {
      this.client.setToken(savedToken);
    }
  }

  /**
   * Initialize token from localStorage (call after login)
   */
  initializeToken() {
    const savedToken = this.client.loadTokenFromStorage();
    if (savedToken) {
      this.client.setToken(savedToken);
    }
  }

  /**
   * Set authentication token
   * @param {string} token - JWT token
   */
  setToken(token) {
    this.client.setToken(token);
  }

  /**
   * Clear authentication token
   */
  clearToken() {
    this.client.clearToken();
  }
}

// Create and export a singleton instance
const api = new Api();

// Log API configuration in development
if (import.meta.env.DEV) {
  console.log('API Configuration:', {
    mode: 'development',
    baseURL: api.client.baseURL || 'Using relative URLs (Vite proxy)',
    proxyTarget: 'http://localhost:5232',
    note: 'Make sure your backend API is running on http://localhost:5232'
  });
}

export default api;
export { Api, ApiClient, AuthService, BarberService, CustomerService, ServiceService, AppointmentService, ReviewService };


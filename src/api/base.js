/**
 * Base API Client
 * Handles all HTTP requests using fetch
 */
class ApiClient {
  constructor(baseURL = null) {
    // Read base URL from environment variable or use default
    // Vite uses import.meta.env, React uses process.env
    const envBaseURL = import.meta.env.VITE_API_BASE_URL || 
                       (typeof process !== 'undefined' && process.env?.REACT_APP_API_BASE_URL) ||
                       null;
    
    // In development with Vite proxy, use empty string (relative URLs)
    // In production or if env var is set, use that
    this.baseURL = baseURL || envBaseURL || (import.meta.env.DEV ? '' : 'http://localhost:5232');
    
    // Load token from localStorage on initialization
    this.token = this.loadTokenFromStorage();
  }

  /**
   * Load token from localStorage
   * @returns {string|null} - Token or null
   */
  loadTokenFromStorage() {
    try {
      return localStorage.getItem('token');
    } catch (e) {
      console.warn('Could not read token from localStorage:', e);
      return null;
    }
  }

  /**
   * Set authentication token
   * @param {string} token - JWT token
   */
  setToken(token) {
    this.token = token;
    // Also save to localStorage
    try {
      if (token) {
        localStorage.setItem('token', token);
      } else {
        localStorage.removeItem('token');
      }
    } catch (e) {
      console.warn('Could not save token to localStorage:', e);
    }
  }

  /**
   * Clear authentication token
   */
  clearToken() {
    this.token = null;
    // Also remove from localStorage
    try {
      localStorage.removeItem('token');
    } catch (e) {
      console.warn('Could not remove token from localStorage:', e);
    }
  }

  /**
   * Build URL with query parameters
   * @param {string} path - API path
   * @param {Object} params - Query parameters
   * @returns {string} - Full URL with query string
   */
  buildURL(path, params = {}) {
    // Handle relative URLs (for Vite proxy in development)
    if (!this.baseURL) {
      // Use relative URL - Vite proxy will handle it
      const searchParams = new URLSearchParams();
      Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null) {
          searchParams.append(key, params[key]);
        }
      });
      const queryString = searchParams.toString();
      return queryString ? `${path}?${queryString}` : path;
    }
    
    // Use absolute URL
    const url = new URL(path, this.baseURL);
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key]);
      }
    });
    return url.toString();
  }

  /**
   * Build request headers
   * @param {Object} customHeaders - Additional headers
   * @returns {Object} - Headers object
   */
  buildHeaders(customHeaders = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...customHeaders
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  /**
   * Handle response
   * @param {Response} response - Fetch response
   * @returns {Promise} - Parsed JSON or error
   */
  async handleResponse(response) {
    if (!response.ok) {
      let errorData = {
        message: response.statusText,
        status: response.status
      };

      // Try to parse error response
      try {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const text = await response.text();
          if (text) {
            const parsed = JSON.parse(text);
            // Handle different error response formats
            errorData = {
              ...errorData,
              ...parsed,
              message: parsed.message || parsed.title || parsed.error || response.statusText,
              details: parsed.errors || parsed.detail || parsed
            };
          }
        } else {
          // Try to get text response
          const text = await response.text();
          if (text) {
            errorData.message = text;
          }
        }
      } catch (parseError) {
        // If parsing fails, use default error
        console.error('Error parsing error response:', parseError);
      }

      const error = new Error(errorData.message || `HTTP error! status: ${response.status}`);
      error.status = errorData.status;
      error.details = errorData.details;
      error.raw = errorData;
      throw error;
    }

    // Handle successful responses (200, 201, 204, etc.)
    // Some APIs return empty body on success (especially DELETE)
    const contentType = response.headers.get('content-type');
    
    // For 204 No Content or empty responses, return success indicator
    if (response.status === 204 || response.status === 200) {
      const text = await response.text();
      if (!text || text.trim() === '') {
        // Empty response is OK for DELETE/PUT operations
        return { success: true, message: 'Operation completed successfully' };
      }
      
      // Try to parse JSON if content exists
      if (contentType && contentType.includes('application/json')) {
        try {
          return JSON.parse(text);
        } catch (e) {
          // If not valid JSON, return the text
          return text;
        }
      }
      
      return text || { success: true };
    }
    
    // For other success statuses, try to parse JSON
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      return text ? JSON.parse(text) : null;
    }
    
    return { success: true };
  }

  /**
   * GET request
   * @param {string} path - API path
   * @param {Object} params - Query parameters
   * @param {Object} headers - Custom headers
   * @returns {Promise} - Response data
   */
  async get(path, params = {}, headers = {}) {
    const url = this.buildURL(path, params);
    
    // Debug logging
    if (import.meta.env.DEV) {
      console.log('API GET Request:', {
        method: 'GET',
        url,
        baseURL: this.baseURL,
        path,
        params
      });
    }
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.buildHeaders(headers)
      });
      
      // Log response for debugging
      if (import.meta.env.DEV) {
        const responseClone = response.clone();
        if (!response.ok) {
          responseClone.text().then(text => {
            console.error('API GET Error Response:', {
              status: response.status,
              statusText: response.statusText,
              url,
              body: text
            });
          }).catch(console.error);
        } else {
          responseClone.text().then(text => {
            console.log('API GET Success Response:', {
              status: response.status,
              url,
              bodyLength: text?.length || 0
            });
          }).catch(console.error);
        }
      }
      
      return this.handleResponse(response);
    } catch (error) {
      console.error('API GET Request Failed:', {
        url,
        error: error.message,
        errorType: error.name
      });
      throw error;
    }
  }

  /**
   * POST request
   * @param {string} path - API path
   * @param {Object} body - Request body
   * @param {Object} headers - Custom headers
   * @returns {Promise} - Response data
   */
  async post(path, body = null, headers = {}) {
    const url = this.buildURL(path);
    const requestHeaders = this.buildHeaders(headers);
    const requestBody = body ? JSON.stringify(body) : null;
    
    // Debug logging (remove in production)
    if (import.meta.env.DEV) {
      console.log('API Request:', {
        method: 'POST',
        url,
        headers: requestHeaders,
        body: body
      });
    }
    
    const response = await fetch(url, {
      method: 'POST',
      headers: requestHeaders,
      body: requestBody
    });
    
    // Log response for debugging
    if (import.meta.env.DEV && !response.ok) {
      const responseClone = response.clone();
      responseClone.text().then(text => {
        console.error('API Error Response:', {
          status: response.status,
          statusText: response.statusText,
          body: text
        });
      }).catch(console.error);
    }
    
    return this.handleResponse(response);
  }

  /**
   * PUT request
   * @param {string} path - API path
   * @param {Object} body - Request body
   * @param {Object} headers - Custom headers
   * @returns {Promise} - Response data
   */
  async put(path, body = null, headers = {}) {
    const url = this.buildURL(path);
    const requestHeaders = this.buildHeaders(headers);
    const requestBody = body ? JSON.stringify(body) : null;
    
    // Debug logging - detailed request information
    if (import.meta.env.DEV) {
      console.group('🔵 API PUT Request');
      console.log('Method:', 'PUT');
      console.log('URL:', url);
      console.log('Full URL:', this.baseURL ? new URL(path, this.baseURL).toString() : url);
      console.log('Headers:', requestHeaders);
      console.log('Request Body (object):', body);
      console.log('Request Body (JSON string):', requestBody);
      console.log('Request Body (formatted):', JSON.stringify(body, null, 2));
      console.groupEnd();
    }
    
    const response = await fetch(url, {
      method: 'PUT',
      headers: requestHeaders,
      body: requestBody
    });
    
    // Log response for debugging
    if (import.meta.env.DEV) {
      const responseClone = response.clone();
      if (!response.ok) {
        responseClone.text().then(text => {
          console.error('API PUT Error Response:', {
            status: response.status,
            statusText: response.statusText,
            body: text
          });
        }).catch(console.error);
      } else {
        responseClone.text().then(text => {
          console.log('API PUT Success Response:', {
            status: response.status,
            body: text
          });
        }).catch(console.error);
      }
    }
    
    return this.handleResponse(response);
  }

  /**
   * DELETE request
   * @param {string} path - API path
   * @param {Object} body - Request body (for DELETE with body)
   * @param {Object} headers - Custom headers
   * @returns {Promise} - Response data
   */
  async delete(path, body = null, headers = {}) {
    const url = this.buildURL(path);
    const requestHeaders = this.buildHeaders(headers);
    const requestBody = body ? JSON.stringify(body) : null;
    
    // Debug logging
    if (import.meta.env.DEV) {
      console.log('API DELETE Request:', {
        method: 'DELETE',
        url,
        headers: requestHeaders,
        body: body
      });
    }
    
    const response = await fetch(url, {
      method: 'DELETE',
      headers: requestHeaders,
      body: requestBody
    });
    
    // Log response for debugging
    if (import.meta.env.DEV) {
      const responseClone = response.clone();
      if (!response.ok) {
        responseClone.text().then(text => {
          console.error('API DELETE Error Response:', {
            status: response.status,
            statusText: response.statusText,
            body: text
          });
        }).catch(console.error);
      } else {
        responseClone.text().then(text => {
          console.log('API DELETE Success Response:', {
            status: response.status,
            body: text || 'No content'
          });
        }).catch(console.error);
      }
    }
    
    return this.handleResponse(response);
  }
}

export default ApiClient;


/**
 * Role helper utilities
 * Normalizes role values from different sources (JWT token, API response, etc.)
 */

export const ROLES = {
  ADMIN: 'admin',
  BARBER: 'barber',
  CUSTOMER: 'customer'
};

/**
 * Normalize role value to standard format
 * @param {string|number} role - Role value from token, API, etc.
 * @returns {string} - Normalized role ('admin', 'barber', or 'customer')
 */
export function normalizeRole(role) {
  if (!role) return ROLES.CUSTOMER;
  
  const roleStr = String(role).toLowerCase().trim();
  
  // Handle numeric values (1=Admin, 2=Barber, 3=Customer)
  if (roleStr === '1' || roleStr === 'admin') return ROLES.ADMIN;
  if (roleStr === '2' || roleStr === 'barber') return ROLES.BARBER;
  if (roleStr === '3' || roleStr === 'customer') return ROLES.CUSTOMER;
  
  // Handle string variations
  if (roleStr.includes('admin')) return ROLES.ADMIN;
  if (roleStr.includes('barber')) return ROLES.BARBER;
  if (roleStr.includes('customer')) return ROLES.CUSTOMER;
  
  // Default to customer
  return ROLES.CUSTOMER;
}

/**
 * Extract role from JWT token payload
 * @param {string} token - JWT token string
 * @returns {string|null} - Role value or null if not found
 */
export function extractRoleFromToken(token) {
  try {
    if (!token) return null;
    
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) return null;
    
    const payload = JSON.parse(atob(tokenParts[1]));
    
    // Check for role in different claim formats
    const roleClaim = payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] || 
                     payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role'] ||
                     payload['role'] || 
                     payload['Role'] ||
                     payload['userType'];
    
    return roleClaim ? String(roleClaim) : null;
  } catch (error) {
    console.error('Error extracting role from token:', error);
    return null;
  }
}

/**
 * Check if user has admin role
 * @param {string} role - User role
 * @returns {boolean}
 */
export function isAdmin(role) {
  return normalizeRole(role) === ROLES.ADMIN;
}

/**
 * Check if user has barber role
 * @param {string} role - User role
 * @returns {boolean}
 */
export function isBarber(role) {
  return normalizeRole(role) === ROLES.BARBER;
}

/**
 * Check if user has customer role
 * @param {string} role - User role
 * @returns {boolean}
 */
export function isCustomer(role) {
  return normalizeRole(role) === ROLES.CUSTOMER;
}


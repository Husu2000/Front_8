# API Client Documentation

This directory contains the generated JavaScript API client for connecting to the ASP.NET Core backend.

## Structure

```
src/api/
├── base.js              # Base API client with fetch utilities
├── index.js             # Main API client export
├── services/
│   ├── AuthService.js   # Authentication endpoints
│   ├── BarberService.js # Barber management endpoints
│   ├── CustomerService.js # Customer management endpoints
│   └── ServiceService.js # Service management endpoints
└── README.md           # This file
```

## Usage

### Basic Import

```javascript
import api from './api';
```

### Authentication

```javascript
// Login
const response = await api.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// Set token if returned
if (response.token) {
  api.setToken(response.token);
}

// Clear token on logout
api.clearToken();
```

### Services

```javascript
// Get all services
const services = await api.service.getAllServices({ Page: 1, Size: 10 });

// Get service by ID
const service = await api.service.getServiceById('uuid-here');

// Add new service
const newService = await api.service.addService({
  name: 'Haircut',
  price: 35.00,
  durationInMinutes: 45
});

// Update service
await api.service.updateService({
  id: 'uuid-here',
  name: 'Updated Name',
  price: 40.00,
  durationInMinutes: 50
});

// Delete service
await api.service.deleteService('uuid-here');
```

### Barbers

```javascript
// Get all barbers
const barbers = await api.barber.getAllBarbers({ Page: 1, Size: 10 });

// Get barber by ID
const barber = await api.barber.getBarberById('uuid-here');

// Add new barber
const newBarber = await api.barber.addBarber({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@example.com',
  password: 'password123',
  phoneNumber: '123-456-7890',
  age: 30,
  imageUrl: 'https://example.com/image.jpg',
  description: 'Experienced barber',
  rating: 4.5
});

// Update barber
await api.barber.updateBarber({
  id: 'uuid-here',
  firstName: 'John',
  lastName: 'Smith',
  // ... other fields
});

// Delete barber
await api.barber.deleteBarber('uuid-here');
```

### Customers

```javascript
// Get all customers
const customers = await api.customer.getAllCustomers({ Page: 1, Size: 10 });

// Get customer by ID
const customer = await api.customer.getCustomerById('uuid-here');

// Add new customer
const newCustomer = await api.customer.addCustomer({
  firstName: 'Jane',
  lastName: 'Doe',
  email: 'jane@example.com',
  passwordHash: 'hashed-password',
  phoneNumber: '123-456-7890',
  age: 25
});

// Update customer
await api.customer.updateCustomer({
  id: 'uuid-here',
  firstName: 'Jane',
  lastName: 'Smith',
  // ... other fields
});

// Delete customer
await api.customer.deleteCustomer('uuid-here');
```

## React Component Example

```javascript
import { useEffect, useState } from 'react';
import api from '../api';

function ServicesList() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.service.getAllServices({ Page: 1, Size: 10 });
        setServices(data || []);
      } catch (err) {
        setError(err.message);
        console.error('Error fetching services:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {services.map(service => (
        <div key={service.id}>{service.name}</div>
      ))}
    </div>
  );
}
```

## Configuration

The API client is configured to use `http://localhost:5232` by default. To change the base URL:

```javascript
import { Api } from './api';

const customApi = new Api('https://api.example.com');
```

## Error Handling

All API methods return promises that reject on error. Always use try/catch:

```javascript
try {
  const data = await api.service.getAllServices();
} catch (error) {
  console.error('API Error:', error.message);
  // Handle error (show notification, etc.)
}
```

## Updating the API Client

If the backend API changes:

1. Fetch the latest Swagger JSON:
   ```bash
   npm run api:fetch-swagger
   ```

2. Review the changes in `swagger.json`

3. Update the relevant service files in `src/api/services/` to match the new API structure

4. Test your changes

## Base URL

The default base URL is `http://localhost:5232`. Make sure your ASP.NET Core API is running on this port, or update the base URL in `src/api/index.js`.


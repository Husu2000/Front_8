# API Integration Guide

This guide explains how to use the generated JavaScript API client to connect your React application to the ASP.NET Core backend.

## ✅ Integration Complete

All API endpoints have been integrated into your React project:

- ✅ **StaffSection** - Fetches real barbers from API
- ✅ **ServicesSection** - Fetches real services from API  
- ✅ **AdminBarbers** - Full CRUD operations for barbers
- ✅ **AdminCustomers** - Full CRUD operations for customers
- ✅ **DataDisplayExamples** - Comprehensive example showing all API data in tables

## View Example Data Display

To see all API data displayed in tables, you can temporarily add the `DataDisplayExamples` component to your App:

```javascript
import { DataDisplayExamples } from './components/DataDisplayExamples';

// In your App component, add a route or condition to show it
<DataDisplayExamples />
```

## Quick Start

### 1. Import the API Client

```javascript
import api from './api';
```

### 2. Use in React Components

```javascript
import { useEffect, useState } from 'react';
import api from '../api';

function MyComponent() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const result = await api.service.getAllServices();
        setData(result);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return <div>{/* Render your data */}</div>;
}
```

## API Client Structure

The API client is organized into services:

- **`api.auth`** - Authentication (login, register)
- **`api.service`** - Service management (CRUD operations)
- **`api.barber`** - Barber management (CRUD operations)
- **`api.customer`** - Customer management (CRUD operations)

## Common Usage Patterns

### Authentication Flow

```javascript
// 1. Login
const loginResponse = await api.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// 2. Store token if provided
if (loginResponse.token) {
  api.setToken(loginResponse.token);
  localStorage.setItem('token', loginResponse.token);
}

// 3. Use authenticated endpoints
const barbers = await api.barber.getAllBarbers();

// 4. Clear token on logout
api.clearToken();
localStorage.removeItem('token');
```

### Loading Token from Storage

```javascript
// On app initialization
useEffect(() => {
  const token = localStorage.getItem('token');
  if (token) {
    api.setToken(token);
  }
}, []);
```

### Error Handling

```javascript
try {
  const data = await api.service.getAllServices();
} catch (error) {
  // Handle different error types
  if (error.message.includes('401')) {
    // Unauthorized - redirect to login
    api.clearToken();
    // Redirect to login page
  } else if (error.message.includes('404')) {
    // Not found
    console.error('Resource not found');
  } else {
    // Other errors
    console.error('API Error:', error.message);
  }
}
```

## Example Components

### 1. ApiExample Component

See `src/components/ApiExample.jsx` for a complete example demonstrating:
- Fetching services
- Fetching barbers
- Login functionality
- Error handling
- Loading states

### 2. ServicesSection Integration

The `ServicesSection` component has been updated to optionally use the API. Toggle between API and hardcoded data using the button in the component.

## Available Methods

### Auth Service (`api.auth`)

- `login(credentials)` - Login user
- `register(userData)` - Register new user

### Service Service (`api.service`)

- `getAllServices(params)` - Get all services (supports Page, Size params)
- `getServiceById(id)` - Get service by UUID
- `addService(serviceData)` - Create new service
- `updateService(serviceData)` - Update existing service
- `deleteService(id)` - Delete service

### Barber Service (`api.barber`)

- `getAllBarbers(params)` - Get all barbers (supports Page, Size params)
- `getBarberById(id)` - Get barber by UUID
- `addBarber(barberData)` - Create new barber
- `updateBarber(barberData)` - Update existing barber
- `deleteBarber(id)` - Delete barber

### Customer Service (`api.customer`)

- `getAllCustomers(params)` - Get all customers (supports Page, Size params)
- `getCustomerById(id)` - Get customer by UUID
- `addCustomer(customerData)` - Create new customer
- `updateCustomer(customerData)` - Update existing customer
- `deleteCustomer(id)` - Delete customer

## Configuration

### Change Base URL

If your API runs on a different URL:

```javascript
import { Api } from './api';

// Create custom instance
const customApi = new Api('https://api.example.com');
```

Or modify the default in `src/api/index.js`:

```javascript
const api = new Api('https://your-api-url.com');
```

## Updating the API Client

When the backend API changes:

1. **Fetch latest Swagger JSON:**
   ```bash
   npm run api:fetch-swagger
   ```

2. **Review changes** in `swagger.json`

3. **Update service files** in `src/api/services/` to match new endpoints

4. **Test your changes**

## NPM Scripts

- `npm run api:fetch-swagger` - Fetch latest Swagger JSON from the API
- `npm run api:update` - Alias for `api:fetch-swagger`

## File Structure

```
src/
├── api/
│   ├── base.js              # Base client with fetch utilities
│   ├── index.js             # Main API export
│   ├── services/
│   │   ├── AuthService.js
│   │   ├── BarberService.js
│   │   ├── CustomerService.js
│   │   └── ServiceService.js
│   └── README.md
├── components/
│   ├── ApiExample.jsx       # Example component
│   └── ServicesSection.jsx  # Updated with API integration
└── ...
```

## Troubleshooting

### CORS Issues

If you encounter CORS errors, ensure your ASP.NET Core API has CORS configured:

```csharp
// In Startup.cs or Program.cs
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173") // Vite default port
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});
```

### Connection Refused

Make sure your ASP.NET Core API is running on `http://localhost:5232` or update the base URL in the API client.

### Authentication Errors

- Verify the token format matches `Bearer {token}`
- Check if the token has expired
- Ensure the token is set before making authenticated requests

## Next Steps

1. Integrate authentication into your `Login` component
2. Replace hardcoded data with API calls in your components
3. Add proper error handling and user feedback
4. Implement token refresh if needed
5. Add request/response interceptors for logging

For more details, see `src/api/README.md`.


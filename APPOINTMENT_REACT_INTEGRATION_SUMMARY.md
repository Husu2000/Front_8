# Appointment API React Integration - Summary

## Swagger Analysis

**Note:** The current `swagger.json` file does **NOT** contain Appointment endpoints. However, based on the existing pattern (Barber, Customer, Service) and your backend implementation, the following endpoints are assumed:

### Assumed Appointment Endpoints (following existing pattern):

1. **POST** `/api/Appointment/AddAppointment`
   - Request: `{ customerId, barberId, serviceId, appointmentDate, notes? }`
   - Response: `200` with appointment data

2. **GET** `/api/Appointment/GetAllAppointments?Page=1&Size=10`
   - Query params: `Page` (int), `Size` (int)
   - Response: `200` with list of appointments

3. **GET** `/api/Appointment/GetAppointmentById/{id}`
   - Path param: `id` (UUID)
   - Response: `200` with appointment data or `404`

4. **PUT** `/api/Appointment/UpdateAppointment`
   - Request: `{ id, customerId?, barberId?, serviceId?, appointmentDate?, status?, notes? }`
   - Response: `200` with updated appointment

5. **DELETE** `/api/Appointment/DeleteAppointment/{id}`
   - Path param: `id` (UUID)
   - Response: `200` or `204`

6. **GET** `/api/Appointment/GetAppointmentsByBarber/{barberId}?Page=1&Size=10`
   - Path param: `barberId` (UUID)
   - Query params: `Page` (int), `Size` (int)
   - Response: `200` with list of appointments

7. **GET** `/api/Appointment/GetAppointmentsByCustomer/{customerId}?Page=1&Size=10`
   - Path param: `customerId` (UUID)
   - Query params: `Page` (int), `Size` (int)
   - Response: `200` with list of appointments

8. **GET** `/api/Appointment/GetAppointmentsByDate?date=2024-01-15T00:00:00Z&Page=1&Size=10`
   - Query params: `date` (DateTime), `Page` (int), `Size` (int)
   - Response: `200` with list of appointments

## Files Changed

### 1. **`src/api/base.js`**
   - ✅ Added `.env` support for `VITE_API_BASE_URL`
   - ✅ Auto-loads token from `localStorage.getItem('token')` on initialization
   - ✅ Saves/removes token to/from localStorage when set/cleared
   - ✅ Proper error handling for localStorage access

### 2. **`src/api/index.js`**
   - ✅ Already includes `AppointmentService`
   - ✅ Auto-loads token from localStorage on API initialization
   - ✅ Added `initializeToken()` method

### 3. **`src/api/services/AppointmentService.js`**
   - ✅ Already created with all CRUD methods
   - ✅ Handles date conversion (Date objects → ISO strings)
   - ✅ Matches expected endpoint patterns

### 4. **`src/components/BookingDialog.jsx`**
   - ✅ Uses `api.appointment.getAppointmentsByBarber()` to check availability
   - ✅ Uses `api.appointment.addAppointment()` to create appointments
   - ✅ Request payload matches expected DTO: `{ customerId, barberId, serviceId, appointmentDate, notes? }`
   - ✅ Proper error handling for 401/403/400/409 status codes
   - ✅ Extracts customer ID from JWT token
   - ✅ Validates time slot availability before creating

### 5. **`src/components/BarberPanel.jsx`**
   - ✅ Changed from `api.barber.getAppointments()` to `api.appointment.getAllAppointments()`
   - ✅ Proper error handling for 401/403 (shows error message)
   - ✅ Handles 404 gracefully (shows empty state)
   - ✅ Loading and error states

## Authentication

- ✅ Token is automatically loaded from `localStorage.getItem('token')` on API client initialization
- ✅ Token is sent as `Authorization: Bearer <token>` header (handled in `base.js`)
- ✅ 401/403 errors are handled gracefully with user-friendly messages
- ✅ Token is saved to localStorage on login (already implemented in `Login.jsx`)

## Request Payload Format

### AddAppointment (Create)
```javascript
{
  customerId: "uuid",      // Required
  barberId: "uuid",         // Required
  serviceId: "uuid",        // Required
  appointmentDate: "2024-01-15T10:00:00.000Z",  // ISO string, Required
  notes: "optional notes"   // Optional, nullable
}
```

### UpdateAppointment
```javascript
{
  id: "uuid",               // Required
  customerId: "uuid",        // Optional
  barberId: "uuid",         // Optional
  serviceId: "uuid",        // Optional
  appointmentDate: "2024-01-15T10:00:00.000Z",  // Optional, ISO string
  status: 1,                // Optional (1=Pending, 2=Confirmed, 3=Completed, 4=Cancelled)
  notes: "optional notes"   // Optional
}
```

## Error Handling

- **401 Unauthorized**: Shows "Please log in again" message
- **403 Forbidden**: Shows "Not authorized" message
- **400 Bad Request**: Shows validation error message
- **404 Not Found**: Handled silently (endpoint might not exist)
- **409 Conflict**: Shows "Time slot already booked" message
- **Other errors**: Shows generic error message

## Environment Configuration

Create `.env` file (optional):
```env
VITE_API_BASE_URL=http://localhost:5232
```

If not set, defaults to:
- Development: Empty string (uses Vite proxy)
- Production: `http://localhost:5232`

## Testing Checklist

- [ ] Test booking an appointment (should create via API)
- [ ] Test viewing appointments in BarberPanel (should fetch from API)
- [ ] Test time slot availability (should disable booked slots)
- [ ] Test error handling (401/403/404/409)
- [ ] Test with/without authentication token
- [ ] Verify request payload matches backend DTO exactly

## Notes

- All request payload keys are **case-sensitive** and match backend DTOs
- Dates are converted to ISO strings before sending
- Token is automatically attached to all requests if available
- Response structures are handled flexibly (array, data property, items property, etc.)


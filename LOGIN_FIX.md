# Login Fix - API Integration

## ✅ Changes Applied

The Login component has been updated to use the **real API** instead of hardcoded mock users.

### What Changed:

1. **Uses Real API**: Now calls `api.auth.login({ email, password })`
2. **Email Instead of Username**: Changed from username to email (as per API spec)
3. **Token Management**: Automatically stores and uses JWT tokens
4. **Loading States**: Shows loading indicator during login
5. **Error Handling**: Displays actual API error messages

## How It Works

1. User enters **email** and **password**
2. Calls `/api/Auth/Login` endpoint
3. On success:
   - Extracts token from response
   - Stores token in localStorage
   - Sets token in API client
   - Determines user role from response
   - Redirects to appropriate panel

## Important: API Response Structure

The code tries to handle different response formats. Your API might return:

### Option 1: Token and User Object
```json
{
  "token": "jwt-token-here",
  "user": {
    "email": "admin@example.com",
    "role": "admin",
    "userType": 1
  }
}
```

### Option 2: Flat Structure
```json
{
  "token": "jwt-token-here",
  "email": "admin@example.com",
  "role": "admin",
  "userType": 1
}
```

### Option 3: UserType Enum
```json
{
  "token": "jwt-token-here",
  "userType": 1  // 1=Admin, 2=Barber, 3=Customer
}
```

## If Login Still Doesn't Work

### 1. Check Browser Console
Open browser DevTools (F12) → Console tab
- Look for the actual API response
- Check what data structure your API returns

### 2. Check Network Tab
Open DevTools → Network tab
- Find the `/api/Auth/Login` request
- Check the **Response** tab to see what your API returns

### 3. Adjust Response Parsing

If login fails, you may need to adjust how the response is parsed in `Login.jsx`. 

**Find this section in `src/components/Login.jsx` (around line 30-60):**

```javascript
// Try to extract token and role from response
if (response) {
  // Adjust these conditions based on your actual API response
  if (response.token) {
    token = response.token;
    // ...
  }
  // ... rest of parsing logic
}
```

**Update it to match your actual API response structure.**

### 4. Common Issues

**Issue**: "Invalid email or password" but credentials are correct
- **Solution**: Check the API response structure and update parsing logic

**Issue**: Login succeeds but wrong role
- **Solution**: Adjust role extraction logic based on your API response

**Issue**: Token not being stored
- **Solution**: Check if response has `token` property, or if it's named differently (e.g., `accessToken`, `jwtToken`)

## Testing

1. **Use your actual database credentials**:
   - Email: (your admin email from database)
   - Password: (your admin password from database)

2. **Check the response**:
   - Open browser console
   - Look for the login API call
   - See what data structure is returned

3. **Adjust if needed**:
   - If the response structure is different, update the parsing logic in `Login.jsx`

## Example: If Your API Returns Different Structure

If your API returns something like:
```json
{
  "accessToken": "token-here",
  "userInfo": {
    "email": "admin@example.com",
    "type": 1
  }
}
```

Then update the parsing in `Login.jsx`:
```javascript
if (response.accessToken) {
  token = response.accessToken;
  api.setToken(token);
  localStorage.setItem('token', token);
}

if (response.userInfo) {
  if (response.userInfo.type === 1) userRole = ROLES.ADMIN;
  // ... etc
}
```

## Need Help?

1. Check browser console for the actual API response
2. Share the response structure with me
3. I can help adjust the parsing logic

The login is now connected to your real database! 🎉


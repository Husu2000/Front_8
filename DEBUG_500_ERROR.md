# Debugging 500 Internal Server Error

## Current Issue

The login API is returning a **500 Internal Server Error**. This is a **server-side error**, meaning the issue is in your ASP.NET Core backend, not the React app.

## What I've Done

1. ✅ **Improved Error Handling** - Now shows detailed error messages from the server
2. ✅ **Added Debug Logging** - Console will show request/response details
3. ✅ **Better Error Messages** - More informative error display

## Next Steps to Debug

### 1. Check Browser Console

Open DevTools (F12) → Console tab. You should now see:
- The request being sent (URL, headers, body)
- The error response from the server
- Detailed error information

### 2. Check Network Tab

1. Open DevTools (F12) → **Network** tab
2. Try logging in again
3. Find the `/api/Auth/Login` request
4. Click on it to see:
   - **Request** tab: What was sent
   - **Response** tab: What the server returned
   - **Headers** tab: Request/response headers

### 3. Check Your ASP.NET Core API Logs

The 500 error means your backend is throwing an exception. Check:
- **Visual Studio Output** window
- **Console** if running via `dotnet run`
- **Log files** if you have logging configured

## Common Causes of 500 Errors

### 1. **Database Connection Issues**
- Database server not running
- Connection string incorrect
- Database doesn't exist

### 2. **Null Reference Exception**
- Missing required data
- User not found in database
- Password hashing issues

### 3. **Validation Errors**
- Email format validation failing
- Password validation failing
- Missing required fields

### 4. **Model Binding Issues**
- Request body format doesn't match expected model
- Property names don't match (case sensitivity)

## What to Check in Your Backend

### 1. Check Your Login Controller

Look at your `AuthController.cs` or wherever `/api/Auth/Login` is handled:

```csharp
[HttpPost("Login")]
public async Task<IActionResult> Login([FromBody] LoginUserCommandRequest request)
{
    // Check if request is null
    if (request == null)
    {
        return BadRequest("Request body is required");
    }
    
    // Check if email/password are provided
    if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Password))
    {
        return BadRequest("Email and password are required");
    }
    
    try
    {
        // Your login logic here
        // ...
    }
    catch (Exception ex)
    {
        // Log the exception
        _logger.LogError(ex, "Login error");
        return StatusCode(500, new { message = ex.Message });
    }
}
```

### 2. Check Request Model

Make sure your `LoginUserCommandRequest` matches what's being sent:

```csharp
public class LoginUserCommandRequest
{
    public string Email { get; set; }
    public string Password { get; set; }
}
```

### 3. Add Exception Logging

Add try-catch blocks and log exceptions:

```csharp
try
{
    // Your login code
}
catch (Exception ex)
{
    _logger.LogError(ex, "Error during login for email: {Email}", request.Email);
    return StatusCode(500, new { 
        message = "An error occurred during login",
        error = ex.Message 
    });
}
```

## Testing the API Directly

You can test your API directly using:

### Option 1: Swagger UI
1. Go to `http://localhost:5232/swagger`
2. Find `/api/Auth/Login` endpoint
3. Click "Try it out"
4. Enter email and password
5. Click "Execute"
6. See the actual error response

### Option 2: Postman/Thunder Client
1. Create a POST request to `http://localhost:5232/api/Auth/Login`
2. Set Content-Type: `application/json`
3. Body:
```json
{
  "email": "your-admin-email@example.com",
  "password": "your-password"
}
```
4. Send and see the response

### Option 3: curl
```bash
curl -X POST http://localhost:5232/api/Auth/Login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"your-email@example.com\",\"password\":\"your-password\"}"
```

## What to Share

If you need help fixing the backend error, please share:

1. **The actual error message** from:
   - Browser console (after my improvements)
   - ASP.NET Core logs
   - Swagger/Postman response

2. **Your Login Controller code** (the relevant part)

3. **Your LoginUserCommandRequest model**

4. **Any relevant error logs** from your backend

## Quick Fixes to Try

1. **Restart your ASP.NET Core API**
2. **Check database connection** - Make sure your database is running
3. **Verify admin user exists** - Check your database for the admin user
4. **Check password format** - Make sure password is stored correctly (hashed?)
5. **Add exception handling** - Wrap login logic in try-catch

The improved error handling will now show you more details about what's going wrong! 🔍


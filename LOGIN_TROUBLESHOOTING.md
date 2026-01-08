# Login Troubleshooting Guide

## Current Error

**"Email or Password is incorrect"** - This error is coming from your backend at `LoginUserCommandHandler.cs:line 32`.

## What This Means

Your backend is receiving the login request but cannot find a matching user with the provided email/password combination, OR the password verification is failing.

## Common Causes & Solutions

### 1. **Wrong Email Address**

**Check:**
- Are you using the exact email address stored in your database?
- Is the email case-sensitive? (Some systems are case-sensitive)
- Are there any extra spaces? (The code now trims whitespace)

**Solution:**
- Verify the exact email in your database
- Use the exact same email (including case)

### 2. **Wrong Password**

**Check:**
- Is the password correct?
- Are there any special characters that might be encoded differently?
- Is the password case-sensitive?

**Solution:**
- Verify the password in your database
- Try resetting the password if possible

### 3. **Password Hashing Mismatch**

**This is the most common issue!**

Your backend likely stores passwords as **hashed** values (using BCrypt, SHA256, etc.), but when you login, it needs to **verify** the plain password against the hash.

**Check your backend code** (`LoginUserCommandHandler.cs`):
- Is it using the correct hashing algorithm?
- Is it comparing the password correctly?
- Are you using `BCrypt.Verify()` or similar?

**Example of correct password verification:**
```csharp
// If using BCrypt
bool isValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);

// If using ASP.NET Identity
var result = await _signInManager.CheckPasswordSignInAsync(user, request.Password, false);
```

### 4. **User Doesn't Exist**

**Check:**
- Does the admin user actually exist in your database?
- Is the email correct in the database?

**Solution:**
- Query your database to verify the user exists:
  ```sql
  SELECT * FROM Users WHERE Email = 'your-admin-email@example.com'
  ```

### 5. **Case Sensitivity**

**Check:**
- Email comparison might be case-sensitive
- Password comparison might be case-sensitive

**Solution:**
- In your backend, use case-insensitive comparison:
  ```csharp
  var user = await _context.Users
      .FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());
  ```

## How to Debug

### Step 1: Verify User in Database

Run this SQL query (adjust table/column names):
```sql
SELECT Id, Email, PasswordHash, UserType 
FROM Users 
WHERE Email = 'your-admin-email@example.com'
```

### Step 2: Check Backend Logs

Add logging to your `LoginUserCommandHandler.cs`:

```csharp
public async Task<LoginUserCommandResponse> Handle(LoginUserCommandRequest request, CancellationToken cancellationToken)
{
    _logger.LogInformation("Login attempt for email: {Email}", request.Email);
    
    var user = await _userRepository.GetByEmailAsync(request.Email);
    
    if (user == null)
    {
        _logger.LogWarning("User not found: {Email}", request.Email);
        throw new Exception("Email or Password is incorrect");
    }
    
    _logger.LogInformation("User found: {UserId}, PasswordHash exists: {HasPassword}", 
        user.Id, !string.IsNullOrEmpty(user.PasswordHash));
    
    // Your password verification logic here
    bool isValid = /* verify password */;
    
    if (!isValid)
    {
        _logger.LogWarning("Invalid password for user: {Email}", request.Email);
        throw new Exception("Email or Password is incorrect");
    }
    
    // Success
    return new LoginUserCommandResponse { /* ... */ };
}
```

### Step 3: Test Password Hash Directly

If you know the password, test the hash verification:

```csharp
// In a test or temporary endpoint
var testPassword = "your-password";
var storedHash = "hash-from-database";
bool isValid = BCrypt.Net.BCrypt.Verify(testPassword, storedHash);
Console.WriteLine($"Password valid: {isValid}");
```

### Step 4: Check Password Storage Format

**If you created the admin user manually:**
- Did you hash the password before storing?
- What hashing algorithm did you use?
- Does your login handler use the same algorithm?

**Common issue:**
- Password stored as plain text but login tries to verify as hash
- Password stored with one algorithm but verified with another

## Quick Fix: Reset Admin Password

If you have access to your database, you can:

1. **Hash a new password** (using the same algorithm your backend uses)
2. **Update the database** with the new hash
3. **Try logging in** with the new password

### Example: Hash Password with BCrypt

```csharp
// In a console app or temporary endpoint
string password = "new-admin-password";
string hash = BCrypt.Net.BCrypt.HashPassword(password);
Console.WriteLine($"Hashed password: {hash}");
// Then update your database with this hash
```

## What to Check in Your Backend Code

Look at `LoginUserCommandHandler.cs` line 32 and check:

1. **User lookup:**
   ```csharp
   var user = await _userRepository.GetByEmailAsync(request.Email);
   // Is this case-sensitive? Should it be?
   ```

2. **Password verification:**
   ```csharp
   // How are you verifying the password?
   // Is it using the correct hashing algorithm?
   bool isValid = /* your verification logic */;
   ```

3. **Error handling:**
   ```csharp
   // Are you throwing the right exception?
   // Should this be a 400 Bad Request instead of 500?
   ```

## Next Steps

1. **Check your database** - Verify the admin user exists and note the email
2. **Check password hash** - See how the password is stored
3. **Check backend code** - Verify password verification logic
4. **Add logging** - See exactly what's happening during login
5. **Test with known credentials** - Use credentials you're 100% sure are correct

The error message is now cleaner and will show "Email or password is incorrect" instead of the full stack trace! 🔍


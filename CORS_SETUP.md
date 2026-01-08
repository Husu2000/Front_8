# CORS Configuration for ASP.NET Core API

Your React app is running on `http://localhost:5173` (Vite default port) and trying to access your ASP.NET Core API on `http://localhost:5232`. You need to configure CORS in your ASP.NET Core backend.

## Solution: Add CORS to Your ASP.NET Core API

### Option 1: Using Program.cs (ASP.NET Core 6+)

Add this to your `Program.cs` file:

```csharp
var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers();

// Add CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// ... other services

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Use CORS (IMPORTANT: Must be before UseAuthorization and UseEndpoints)
app.UseCors("AllowReactApp");

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
```

### Option 2: Using Startup.cs (ASP.NET Core 5 and earlier)

Add this to your `Startup.cs` file:

```csharp
public void ConfigureServices(IServiceCollection services)
{
    // Add CORS
    services.AddCors(options =>
    {
        options.AddPolicy("AllowReactApp", policy =>
        {
            policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
                  .AllowAnyHeader()
                  .AllowAnyMethod()
                  .AllowCredentials();
        });
    });

    services.AddControllers();
    // ... other services
}

public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
{
    if (env.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    // Use CORS (IMPORTANT: Must be before UseAuthentication and UseAuthorization)
    app.UseCors("AllowReactApp");

    app.UseHttpsRedirection();
    app.UseRouting();
    app.UseAuthentication();
    app.UseAuthorization();

    app.UseEndpoints(endpoints =>
    {
        endpoints.MapControllers();
    });
}
```

### Option 3: Allow All Origins (Development Only - NOT for Production!)

**⚠️ WARNING: Only use this for development!**

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// In Configure/UseCors:
app.UseCors("AllowAll");
```

## Important Notes

1. **Order Matters**: `UseCors()` must be called **before** `UseAuthentication()` and `UseAuthorization()`

2. **Ports**: 
   - Vite default: `http://localhost:5173`
   - Create React App default: `http://localhost:3000`
   - Add both if you might switch between them

3. **Production**: For production, replace `localhost` origins with your actual domain:
   ```csharp
   policy.WithOrigins("https://yourdomain.com", "https://www.yourdomain.com")
   ```

4. **Testing**: After adding CORS, restart your ASP.NET Core API and test again.

## Verify CORS is Working

After adding CORS configuration:

1. Restart your ASP.NET Core API
2. Check browser console - CORS errors should be gone
3. API calls should now work from your React app

## Troubleshooting

If you still get CORS errors:

1. **Check the order** - `UseCors()` must be before `UseAuthentication()`
2. **Check origins** - Make sure the port matches (5173 for Vite)
3. **Check headers** - If using custom headers, add them to `WithHeaders()`
4. **Clear browser cache** - Sometimes cached CORS errors persist
5. **Check API is running** - Make sure your API is actually running on port 5232

## Example Complete Program.cs

```csharp
var builder = WebApplication.CreateBuilder(args);

// Add services
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Add CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

// Configure pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowReactApp"); // Must be before UseAuthentication
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
```

After adding this, restart your API and the CORS errors should be resolved!


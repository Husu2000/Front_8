# API Troubleshooting Guide

## Why APIs Don't Work on the Site

If your APIs aren't working, check these common issues:

## 1. **Backend API Server Not Running**

The most common issue is that the backend API server isn't running.

**Check:**
- Is your ASP.NET Core API running on `http://localhost:5232`?
- Can you access `http://localhost:5232/api/Barber/GetAllBarbers` in your browser?
- Check the terminal where you started the API server

**Solution:**
```bash
# Start your backend API server
# Make sure it's running on port 5232
```

## 2. **Vite Dev Server Not Restarted**

If you changed `vite.config.js`, you need to restart the dev server.

**Solution:**
```bash
# Stop the current server (Ctrl+C)
npm run dev
```

## 3. **Check Browser Console**

Open your browser's Developer Tools (F12) and check:

**Console Tab:**
- Look for API errors (red messages)
- Check for CORS errors
- Look for network errors

**Network Tab:**
- Filter by "Fetch/XHR"
- Look for API calls to `/api/...`
- Check the status codes:
  - ✅ 200 = Success
  - ❌ 404 = Endpoint not found
  - ❌ 500 = Server error
  - ❌ CORS error = Backend CORS not configured

## 4. **API Configuration**

The app is configured to:
- **Development**: Use relative URLs (`/api/...`) which are proxied by Vite to `http://localhost:5232`
- **Production**: Use full URL `http://localhost:5232/api/...`

**Check `src/api/index.js`:**
```javascript
const apiBaseURL = baseURL || (import.meta.env.DEV ? '' : 'http://localhost:5232');
```

## 5. **Vite Proxy Configuration**

Check `vite.config.js`:
```javascript
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:5232',
      changeOrigin: true,
      secure: false,
    }
  }
}
```

## 6. **Common Error Messages**

### "Failed to fetch" or "Network Error"
- Backend API is not running
- Wrong port number
- Firewall blocking connection

### CORS Error
- Backend CORS not configured
- Try restarting Vite dev server (proxy should handle this)

### 404 Not Found
- API endpoint path is wrong
- Check the endpoint in `src/api/services/` files

### 500 Internal Server Error
- Backend API has an error
- Check backend logs/console

## 7. **Testing API Connection**

Open browser console and you should see:
```
API Configuration: {
  mode: 'development',
  baseURL: 'Using relative URLs (Vite proxy)',
  proxyTarget: 'http://localhost:5232',
  ...
}
```

When API calls are made, you should see:
```
API GET Request: {
  method: 'GET',
  url: '/api/Service/GetAllServices?Page=1&Size=100',
  ...
}
```

## 8. **Quick Checklist**

- [ ] Backend API is running on `http://localhost:5232`
- [ ] Vite dev server is running (`npm run dev`)
- [ ] No errors in browser console
- [ ] Network tab shows API calls (not all failed)
- [ ] Vite proxy is configured in `vite.config.js`
- [ ] Backend CORS is configured (if not using proxy)

## 9. **Manual Test**

Try accessing these URLs directly in your browser:
- `http://localhost:5232/api/Service/GetAllServices?Page=1&Size=100`
- `http://localhost:5232/api/Barber/GetAllBarbers?Page=1&Size=100`

If these don't work, your backend API is not running or not accessible.

## 10. **Still Not Working?**

1. Check browser console for specific error messages
2. Check Network tab to see what requests are being made
3. Verify backend API is actually running and accessible
4. Check if port 5232 is correct for your backend
5. Try changing the API base URL in `src/api/index.js` if your backend uses a different port

import { useEffect, useState } from 'react';
import api from '../api';

/**
 * Example component demonstrating API client usage
 * This shows how to use the generated API client in React components
 */
export function ApiExample() {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Example: Fetch services on component mount
  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      setError(null);
      try {
        // Example API call using the generated client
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

  // Example: Fetch barbers
  const fetchBarbers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.barber.getAllBarbers({ Page: 1, Size: 10 });
      setBarbers(data || []);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching barbers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Example: Login
  const handleLogin = async () => {
    try {
      const response = await api.auth.login({
        email: 'user@example.com',
        password: 'password123'
      });
      
      // If login returns a token, set it
      if (response.token) {
        api.setToken(response.token);
      }
      
      console.log('Login successful:', response);
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4 text-amber-950">API Client Example</h2>
      
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2">Services</h3>
          {loading && <p>Loading services...</p>}
          {error && <p className="text-red-600">Error: {error}</p>}
          {!loading && !error && (
            <div>
              <p className="text-sm text-gray-600 mb-2">
                Found {services.length} services
              </p>
              <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                {JSON.stringify(services, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div>
          <button
            onClick={fetchBarbers}
            className="px-4 py-2 bg-amber-700 text-white rounded hover:bg-amber-800"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Fetch Barbers'}
          </button>
          {barbers.length > 0 && (
            <div className="mt-2">
              <p className="text-sm text-gray-600 mb-2">
                Found {barbers.length} barbers
              </p>
              <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                {JSON.stringify(barbers, null, 2)}
              </pre>
            </div>
          )}
        </div>

        <div>
          <button
            onClick={handleLogin}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Test Login
          </button>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50 rounded">
        <h4 className="font-semibold mb-2">Usage Example:</h4>
        <pre className="text-xs bg-white p-2 rounded overflow-auto">
{`import api from '../api';
import { useEffect, useState } from 'react';

function MyComponent() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await api.service.getAllServices();
        setData(result);
      } catch (error) {
        console.error('Error:', error);
      }
    };
    fetchData();
  }, []);

  return <div>{/* Render data */}</div>;
}`}
        </pre>
      </div>
    </div>
  );
}


import { useEffect, useState } from 'react';
import { RefreshCw, Database } from 'lucide-react';
import api from '../api';

/**
 * Comprehensive example component showing all API endpoints
 * Displays Barbers, Customers, and Services in tables
 */
export function DataDisplayExamples() {
  const [barbers, setBarbers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState({ barbers: false, customers: false, services: false });
  const [error, setError] = useState({ barbers: null, customers: null, services: null });

  // Fetch all data
  const fetchAll = async () => {
    await Promise.all([
      fetchBarbers(),
      fetchCustomers(),
      fetchServices()
    ]);
  };

  const fetchBarbers = async () => {
    setLoading(prev => ({ ...prev, barbers: true }));
    setError(prev => ({ ...prev, barbers: null }));
    try {
      const data = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
      const barbersList = Array.isArray(data) ? data : (data?.items || []);
      setBarbers(barbersList);
    } catch (err) {
      console.error('Error fetching barbers:', err);
      setError(prev => ({ ...prev, barbers: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, barbers: false }));
    }
  };

  const fetchCustomers = async () => {
    setLoading(prev => ({ ...prev, customers: true }));
    setError(prev => ({ ...prev, customers: null }));
    try {
      const data = await api.customer.getAllCustomers({ Page: 1, Size: 100 });
      const customersList = Array.isArray(data) ? data : (data?.items || []);
      setCustomers(customersList);
    } catch (err) {
      console.error('Error fetching customers:', err);
      setError(prev => ({ ...prev, customers: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, customers: false }));
    }
  };

  const fetchServices = async () => {
    setLoading(prev => ({ ...prev, services: true }));
    setError(prev => ({ ...prev, services: null }));
    try {
      const data = await api.service.getAllServices({ Page: 1, Size: 100 });
      const servicesList = Array.isArray(data) ? data : (data?.items || []);
      setServices(servicesList);
    } catch (err) {
      console.error('Error fetching services:', err);
      setError(prev => ({ ...prev, services: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, services: false }));
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <div className="min-h-screen bg-amber-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-amber-950 flex items-center gap-2">
                <Database className="w-8 h-8" />
                API Data Display Examples
              </h1>
              <p className="text-amber-700 mt-2">
                All data is fetched from your ASP.NET Core backend API
              </p>
            </div>
            <button
              onClick={fetchAll}
              className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh All
            </button>
          </div>
        </div>

        <div className="space-y-8">
          {/* Barbers Table */}
          <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-amber-950">Barbers</h2>
                <p className="text-sm text-amber-700">Total: {barbers.length}</p>
              </div>
              <button
                onClick={fetchBarbers}
                disabled={loading.barbers}
                className="px-3 py-1 text-sm border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-md transition-colors flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading.barbers ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-amber-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Age</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Rating</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Description</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-amber-100">
                  {loading.barbers ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-amber-700">
                        Loading barbers...
                      </td>
                    </tr>
                  ) : error.barbers ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-red-600">
                        Error: {error.barbers}
                      </td>
                    </tr>
                  ) : barbers.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-6 py-8 text-center text-amber-700">
                        No barbers found
                      </td>
                    </tr>
                  ) : (
                    barbers.map((barber) => (
                      <tr key={barber.id} className="hover:bg-amber-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-amber-950">
                            {barber.firstName} {barber.lastName}
                          </div>
                          <div className="text-xs text-amber-600">ID: {barber.id?.substring(0, 8)}...</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {barber.email || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {barber.phoneNumber || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {barber.age || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {barber.rating ? `${barber.rating} ⭐` : 'N/A'}
                        </td>
                        <td className="px-6 py-4 text-sm text-amber-900 max-w-xs truncate">
                          {barber.description || 'N/A'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Customers Table */}
          <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-amber-950">Customers</h2>
                <p className="text-sm text-amber-700">Total: {customers.length}</p>
              </div>
              <button
                onClick={fetchCustomers}
                disabled={loading.customers}
                className="px-3 py-1 text-sm border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-md transition-colors flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading.customers ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-amber-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Age</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-amber-100">
                  {loading.customers ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                        Loading customers...
                      </td>
                    </tr>
                  ) : error.customers ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-red-600">
                        Error: {error.customers}
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                        No customers found
                      </td>
                    </tr>
                  ) : (
                    customers.map((customer) => (
                      <tr key={customer.id} className="hover:bg-amber-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-amber-950">
                            {customer.firstName} {customer.lastName}
                          </div>
                          <div className="text-xs text-amber-600">ID: {customer.id?.substring(0, 8)}...</div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {customer.email || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {customer.phoneNumber || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {customer.age || 'N/A'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Services Table */}
          <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-amber-950">Services</h2>
                <p className="text-sm text-amber-700">Total: {services.length}</p>
              </div>
              <button
                onClick={fetchServices}
                disabled={loading.services}
                className="px-3 py-1 text-sm border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-md transition-colors flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading.services ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-amber-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">Duration</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase">ID</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-amber-100">
                  {loading.services ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                        Loading services...
                      </td>
                    </tr>
                  ) : error.services ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-red-600">
                        Error: {error.services}
                      </td>
                    </tr>
                  ) : services.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                        No services found
                      </td>
                    </tr>
                  ) : (
                    services.map((service) => (
                      <tr key={service.id} className="hover:bg-amber-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-amber-950">
                            {service.name || 'Unnamed Service'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          ${service.price?.toFixed(2) || '0.00'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-amber-900">
                          {service.durationInMinutes || 0} min
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-xs text-amber-600 font-mono">
                            {service.id?.substring(0, 8)}...
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Usage Instructions */}
        <div className="mt-8 bg-white border border-amber-200 rounded-lg p-6">
          <h3 className="text-lg font-bold text-amber-950 mb-4">How to Use These API Calls</h3>
          <div className="space-y-4 text-sm text-amber-900">
            <div>
              <h4 className="font-semibold mb-2">1. Import the API client:</h4>
              <pre className="bg-amber-50 p-3 rounded text-xs overflow-x-auto">
{`import api from '../api';`}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold mb-2">2. Fetch data in useEffect:</h4>
              <pre className="bg-amber-50 p-3 rounded text-xs overflow-x-auto">
{`useEffect(() => {
  const fetchData = async () => {
    try {
      const barbers = await api.barber.getAllBarbers();
      const customers = await api.customer.getAllCustomers();
      const services = await api.service.getAllServices();
      // Use the data...
    } catch (error) {
      console.error('Error:', error);
    }
  };
  fetchData();
}, []);`}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold mb-2">3. Available API methods:</h4>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><code className="bg-amber-100 px-1 rounded">api.barber.getAllBarbers()</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.barber.getBarberById(id)</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.customer.getAllCustomers()</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.customer.getCustomerById(id)</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.service.getAllServices()</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.service.getServiceById(id)</code></li>
                <li><code className="bg-amber-100 px-1 rounded">api.auth.login(credentials)</code></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


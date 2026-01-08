import { useState, useEffect } from 'react';
import { Clock, Heart } from 'lucide-react';
import api from '../api';

export function ServicesSection({ onBookService, toggleFavorite, isFavorite }) {
  const [sortBy, setSortBy] = useState('popular');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch services from API
  useEffect(() => {
    const fetchServices = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.service.getAllServices({ Page: 1, Size: 100 });
        
        // Handle different response structures
        let servicesList = [];
        
        if (Array.isArray(response)) {
          // Direct array response
          servicesList = response;
        } else if (response?.data) {
          // Wrapped in data property
          servicesList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
        } else if (response?.items) {
          // Has items property
          servicesList = response.items;
        } else if (response?.result) {
          // Has result property
          servicesList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
        } else {
          // Try to find any array property
          const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
          if (arrayKeys.length > 0) {
            servicesList = response[arrayKeys[0]];
          }
        }
        
        console.log('ServicesSection - Services API Response:', response);
        console.log('ServicesSection - Extracted Services List:', servicesList);
        console.log('ServicesSection - Services Count:', servicesList.length);
        
        // Transform API data to match component format
        const transformedServices = servicesList.map((s, index) => ({
          id: s.id || s.serviceId || `service-${index}-${Date.now()}`,
          name: s.name || 'Service',
          description: s.description || '',
          duration: s.durationInMinutes || 30,
          price: s.price || 0,
          popular: s.popular || false
        }));
        
        console.log('ServicesSection - Transformed Services:', transformedServices);
        setServices(transformedServices);
      } catch (err) {
        console.error('Error fetching services from API:', err);
        const errorMessage = err.message || 'Failed to load services. Please try again.';
        const errorDetails = err.status ? ` (Status: ${err.status})` : '';
        setError(`${errorMessage}${errorDetails}. Make sure the API server is running on http://localhost:5232`);
        setServices([]);
      } finally {
        setLoading(false);
      }
    };
    fetchServices();
  }, []);

  const filteredServices = services
    .sort((a, b) => {
      if (sortBy === 'popular') return b.popular - a.popular;
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      if (sortBy === 'duration') return a.duration - b.duration;
      return 0;
    });

  return (
    <section className="py-16 bg-white" id="services">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl mb-4 text-amber-950">Our Services</h2>
          <p className="text-amber-800 max-w-2xl mx-auto">
            Choose from our range of premium grooming services
          </p>
          {loading && <p className="text-sm text-amber-700 mt-2">Loading services...</p>}
          {error && (
            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md max-w-md mx-auto">
              <p className="text-sm text-red-700 font-medium">Error: {error}</p>
              <p className="text-xs text-red-600 mt-1">Check browser console for details.</p>
            </div>
          )}
          {!loading && !error && services.length === 0 && (
            <p className="text-sm text-amber-700 mt-2">No Services</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2">
            <span className="text-sm text-amber-700">Sort by:</span>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)}
              className="border border-amber-300 rounded-md px-3 py-1 text-sm bg-white text-amber-900"
            >
              <option value="popular">Popular</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="duration">Duration</option>
            </select>
          </div>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <div key={service.id} className="flex flex-col border border-amber-200 rounded-lg bg-white hover:shadow-lg transition-shadow p-6">
              <div className="mb-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-amber-950 mb-2">{service.name}</h3>
                    {service.popular && (
                      <span className="inline-block px-2 py-1 text-xs bg-amber-600 hover:bg-amber-700 text-white rounded-md">Popular</span>
                    )}
                  </div>
                  <button
                    onClick={() => toggleFavorite(service.id, 'service')}
                    className="p-2 text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                  >
                    <Heart 
                      className={`w-5 h-5 ${isFavorite(service.id, 'service') ? 'fill-amber-600 text-amber-600' : ''}`}
                    />
                  </button>
                </div>
                <p className="text-amber-700 text-sm mb-4">{service.description}</p>
              </div>
              <div className="flex-1 mb-4">
                <div className="flex items-center gap-2 text-sm text-amber-700">
                  <Clock className="w-4 h-4" />
                  <span>{service.duration} min</span>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-amber-100 pt-4">
                <span className="text-2xl text-amber-900">${service.price}</span>
                <button 
                  onClick={() => onBookService(service.id)} 
                  className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors"
                >
                  Book Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

import { useState, useEffect } from 'react';
import { X, Heart } from 'lucide-react';
import api from '../api';

export function FavoritesPanel({ show, onClose, favorites, onBook, toggleFavorite }) {
  const [services, setServices] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch services and barbers from API
  useEffect(() => {
    const fetchData = async () => {
      if (!show) return;
      
      setLoading(true);
      try {
        // Fetch services
        const servicesResponse = await api.service.getAllServices({ Page: 1, Size: 100 });
        let servicesList = [];
        
        if (Array.isArray(servicesResponse)) {
          servicesList = servicesResponse;
        } else if (servicesResponse?.data) {
          servicesList = Array.isArray(servicesResponse.data) ? servicesResponse.data : (servicesResponse.data?.items || []);
        } else if (servicesResponse?.items) {
          servicesList = servicesResponse.items;
        } else if (servicesResponse?.result) {
          servicesList = Array.isArray(servicesResponse.result) ? servicesResponse.result : (servicesResponse.result?.items || []);
        } else {
          const arrayKeys = Object.keys(servicesResponse || {}).filter(key => Array.isArray(servicesResponse[key]));
          if (arrayKeys.length > 0) {
            servicesList = servicesResponse[arrayKeys[0]];
          }
        }
        
        const transformedServices = servicesList.map((s, index) => ({
          id: s.id || s.serviceId || `service-${index}-${Date.now()}`,
          name: s.name || 'Service',
          description: s.description || '',
          duration: s.durationInMinutes || 30,
          price: s.price || 0,
          popular: s.popular || false
        }));
        
        setServices(transformedServices);

        // Fetch barbers
        const barbersResponse = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
        let barbersList = [];
        
        if (Array.isArray(barbersResponse)) {
          barbersList = barbersResponse;
        } else if (barbersResponse?.data) {
          barbersList = Array.isArray(barbersResponse.data) ? barbersResponse.data : (barbersResponse.data?.items || []);
        } else if (barbersResponse?.items) {
          barbersList = barbersResponse.items;
        } else if (barbersResponse?.result) {
          barbersList = Array.isArray(barbersResponse.result) ? barbersResponse.result : (barbersResponse.result?.items || []);
        } else {
          const arrayKeys = Object.keys(barbersResponse || {}).filter(key => Array.isArray(barbersResponse[key]));
          if (arrayKeys.length > 0) {
            barbersList = barbersResponse[arrayKeys[0]];
          }
        }
        
        const transformedBarbers = barbersList.map((b, index) => ({
          id: b.id || b.barberId || `barber-${index}-${Date.now()}`,
          name: `${b.firstName || ''} ${b.lastName || ''}`.trim() || 'Unknown Barber',
          specialty: b.description || 'Professional Barber',
          rating: b.rating || 4.5,
          reviews: 0,
          image: b.imageUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop',
          experience: b.age ? `${b.age} years` : 'Experienced',
          available: true
        }));
        
        setBarbers(transformedBarbers);
      } catch (err) {
        console.error('Error fetching data for favorites:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [show]);

  const favoriteServices = favorites
    .filter(fav => fav.type === 'service')
    .map(fav => services.find(s => s.id === fav.id))
    .filter(Boolean);

  const favoriteBarbers = favorites
    .filter(fav => fav.type === 'barber')
    .map(fav => barbers.find(b => b.id === fav.id))
    .filter(Boolean);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-amber-200">
          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6 fill-amber-600 text-amber-600" />
            <h2 className="text-2xl text-amber-950">Your Favorites</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-amber-50 rounded-md transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-amber-700">Loading favorites...</p>
            </div>
          ) : favorites.length === 0 ? (
            <div className="text-center py-12">
              <Heart className="w-16 h-16 mx-auto mb-4 text-amber-300" />
              <p className="text-amber-700">No favorites yet. Start adding your preferred services and barbers!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {favoriteServices.length > 0 && (
                <div>
                  <h3 className="text-xl mb-4 text-amber-950">Favorite Services</h3>
                  <div className="grid gap-4">
                    {favoriteServices.map((service) => (
                      <div key={service.id} className="border border-amber-200 rounded-lg bg-white p-6">
                        <div className="mb-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h3 className="text-xl font-semibold text-amber-950 mb-1">{service.name}</h3>
                              <p className="text-sm text-amber-700">{service.description}</p>
                            </div>
                            <button
                              onClick={() => toggleFavorite(service.id, 'service')}
                              className="p-2 text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                            >
                              <Heart className="w-5 h-5 fill-amber-600" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-amber-100 pt-4">
                          <span className="text-xl text-amber-900">${service.price}</span>
                          <button
                            onClick={() => {
                              onBook(service.id);
                              onClose();
                            }}
                            className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors"
                          >
                            Book Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {favoriteBarbers.length > 0 && (
                <div>
                  <h3 className="text-xl mb-4 text-amber-950">Favorite Barbers</h3>
                  <div className="grid gap-4">
                    {favoriteBarbers.map((barber) => (
                      <div key={barber.id} className="border border-amber-200 rounded-lg bg-white p-6">
                        <div className="flex items-center gap-4">
                          <img 
                            src={barber.image} 
                            alt={barber.name}
                            className="w-16 h-16 rounded-full object-cover"
                          />
                          <div className="flex-1">
                            <h4 className="text-amber-950 font-semibold">{barber.name}</h4>
                            <p className="text-sm text-amber-700">{barber.specialty}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => toggleFavorite(barber.id, 'barber')}
                              className="p-2 text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                            >
                              <Heart className="w-5 h-5 fill-amber-600" />
                            </button>
                            <button
                              onClick={() => {
                                onBook(null, barber.id);
                                onClose();
                              }}
                              className={`px-4 py-2 rounded-md transition-colors ${
                                barber.available
                                  ? 'bg-amber-700 hover:bg-amber-800 text-white'
                                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              }`}
                              disabled={!barber.available}
                            >
                              Book
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

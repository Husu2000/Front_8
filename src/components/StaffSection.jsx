import { useState, useEffect } from 'react';
import { Star, Heart, Calendar, RefreshCw, MessageSquare } from 'lucide-react';
import api from '../api';
import { ReviewDialog } from './ReviewDialog';

export function StaffSection({ onBookBarber, toggleFavorite, isFavorite, user }) {
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(false);
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [selectedBarberForReview, setSelectedBarberForReview] = useState(null);

  // Fetch barbers from API
  const fetchBarbers = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch barbers first
      const barbersResponse = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
      
      // Handle different response structures for barbers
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
      
      if (import.meta.env.DEV) {
        console.log('StaffSection - Barbers API Response:', barbersResponse);
        console.log('StaffSection - Extracted Barbers List:', barbersList);
      }
      
      // Fetch reviews for each barber using GetReviewsByBarberId endpoint
      const barberRatingsMap = new Map();
      
      // Fetch reviews for all barbers in parallel
      const reviewPromises = barbersList.map(async (barber) => {
        const barberId = barber.id || barber.barberId;
        if (!barberId) return null;
        
        try {
          const reviewsResponse = await api.review.getReviewsByBarberId(barberId, { Page: 1, Size: 100 });
          
          // Handle different response structures
          let reviewsList = [];
          
          if (Array.isArray(reviewsResponse)) {
            reviewsList = reviewsResponse;
          } else if (reviewsResponse?.data) {
            reviewsList = Array.isArray(reviewsResponse.data) ? reviewsResponse.data : (reviewsResponse.data?.items || []);
          } else if (reviewsResponse?.items) {
            reviewsList = reviewsResponse.items;
          } else if (reviewsResponse?.result) {
            reviewsList = Array.isArray(reviewsResponse.result) ? reviewsResponse.result : (reviewsResponse.result?.items || []);
          } else {
            const arrayKeys = Object.keys(reviewsResponse || {}).filter(key => Array.isArray(reviewsResponse[key]));
            if (arrayKeys.length > 0) {
              reviewsList = reviewsResponse[arrayKeys[0]];
            }
          }
          
          // Calculate average rating for this barber
          if (reviewsList.length > 0) {
            const validRatings = reviewsList
              .map(r => {
                const rating = r.rating ? parseInt(r.rating) : 0;
                return (rating >= 1 && rating <= 5) ? rating : null;
              })
              .filter(r => r !== null);
            
            if (validRatings.length > 0) {
              const totalRating = validRatings.reduce((sum, r) => sum + r, 0);
              const averageRating = totalRating / validRatings.length;
              const roundedRating = Math.round(averageRating * 10) / 10; // Round to 1 decimal place
              
              return {
                barberId: barberId,
                rating: roundedRating,
                count: validRatings.length
              };
            }
          }
          
          return {
            barberId: barberId,
            rating: 0,
            count: 0
          };
        } catch (reviewErr) {
          // If GetReviewsByBarberId fails, try falling back to getAllReviews and filter
          console.warn(`Failed to fetch reviews for barber ${barberId}, falling back to getAllReviews:`, reviewErr);
          
          try {
            const allReviewsResponse = await api.review.getAllReviews({ Page: 1, Size: 100 });
            let allReviews = [];
            
            if (Array.isArray(allReviewsResponse)) {
              allReviews = allReviewsResponse;
            } else if (allReviewsResponse?.data) {
              allReviews = Array.isArray(allReviewsResponse.data) ? allReviewsResponse.data : (allReviewsResponse.data?.items || []);
            } else if (allReviewsResponse?.items) {
              allReviews = allReviewsResponse.items;
            }
            
            // Filter reviews for this barber
            const barberReviews = allReviews.filter(r => {
              const reviewBarberId = r.barberId || r.barber_id || (r.barber && r.barber.id);
              return reviewBarberId === barberId;
            });
            
            if (barberReviews.length > 0) {
              const validRatings = barberReviews
                .map(r => {
                  const rating = r.rating ? parseInt(r.rating) : 0;
                  return (rating >= 1 && rating <= 5) ? rating : null;
                })
                .filter(r => r !== null);
              
              if (validRatings.length > 0) {
                const totalRating = validRatings.reduce((sum, r) => sum + r, 0);
                const averageRating = totalRating / validRatings.length;
                const roundedRating = Math.round(averageRating * 10) / 10;
                
                return {
                  barberId: barberId,
                  rating: roundedRating,
                  count: validRatings.length
                };
              }
            }
          } catch (fallbackErr) {
            console.warn(`Failed to fetch reviews for barber ${barberId} using fallback method:`, fallbackErr);
          }
          
          return {
            barberId: barberId,
            rating: 0,
            count: 0
          };
        }
      });
      
      // Wait for all review fetches to complete
      const reviewResults = await Promise.all(reviewPromises);
      
      // Build the ratings map
      reviewResults.forEach(result => {
        if (result && result.barberId) {
          barberRatingsMap.set(result.barberId, {
            rating: result.rating,
            count: result.count
          });
        }
      });
      
      if (import.meta.env.DEV) {
        console.log('StaffSection - Barber Ratings Map:', barberRatingsMap);
      }
      
      // Transform API data to match component format
      const transformedBarbers = barbersList.map((b, index) => {
        // Check for image URL in multiple possible field names
        const defaultImage = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop';
        
        // Try different field names for image URL
        let imageUrl = b.imageUrl || 
                        b.ImageUrl || 
                        b.image || 
                        b.Image || 
                        b.photoUrl || 
                        b.PhotoUrl || 
                        b.photo || 
                        b.Photo ||
                        b.avatar ||
                        b.Avatar ||
                        '';
        
        // Validate image URL - be more lenient
        const hasImageUrl = imageUrl && 
                           imageUrl !== null && 
                           imageUrl !== undefined && 
                           typeof imageUrl === 'string' &&
                           imageUrl.trim() !== '' &&
                           imageUrl !== 'null' &&
                           imageUrl !== 'undefined';
        
        // Fix invalid URL format: if backend prepends base URL to data URI, extract the data URI
        if (hasImageUrl) {
          imageUrl = imageUrl.trim();
          
          // Check if it's an invalid format like "http://localhost:5232/data:image/..."
          // This happens when backend incorrectly prepends base URL to a data URI
          if (imageUrl.includes('data:image/') || imageUrl.includes('data:image%2F') || imageUrl.includes('/data:image/')) {
            // Find the start of the data URI (look for 'data:' after a slash or at the start)
            const dataUriIndex = imageUrl.indexOf('data:');
            if (dataUriIndex > 0) {
              // Extract everything from 'data:' onwards
              imageUrl = imageUrl.substring(dataUriIndex);
              if (import.meta.env.DEV) {
                console.log(`✅ Fixed invalid data URI format for ${b.firstName} ${b.lastName} - extracted data URI`);
              }
            } else if (dataUriIndex === 0) {
              // Already a proper data URI
              if (import.meta.env.DEV) {
                console.log(`✅ Valid data URI for ${b.firstName} ${b.lastName}`);
              }
            }
          }
          // If it's a data URI, use it directly
          else if (imageUrl.startsWith('data:')) {
            // Data URI - use as-is
            // No changes needed
          }
          // If imageUrl is a relative path, convert it to absolute URL
          else if (imageUrl.startsWith('/')) {
            // Relative path - prepend backend URL
            const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5232';
            imageUrl = `${backendUrl}${imageUrl}`;
          } else if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
            // Relative path without leading slash - prepend backend URL with slash
            const backendUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5232';
            imageUrl = `${backendUrl}/${imageUrl}`;
          }
        }
        
        // Use the imageUrl if it exists, otherwise use default
        const barberImage = hasImageUrl ? imageUrl : defaultImage;
        
        // Always log in development to debug
        if (import.meta.env.DEV) {
          console.log(`Barber ${b.firstName} ${b.lastName}:`, {
            rawImageUrl: b.imageUrl,
            foundImageUrl: imageUrl,
            hasImageUrl: hasImageUrl,
            barberImage: barberImage,
            imageUrlType: typeof imageUrl,
            imageUrlLength: imageUrl?.length,
            allBarberFields: Object.keys(b),
            imageRelatedFields: Object.keys(b).filter(k => 
              k.toLowerCase().includes('image') || 
              k.toLowerCase().includes('photo') || 
              k.toLowerCase().includes('avatar') ||
              k.toLowerCase().includes('url')
            ),
            fullBarberObject: b
          });
          
          if (!hasImageUrl) {
            console.warn(`⚠️ No valid imageUrl found for ${b.firstName} ${b.lastName}. Using default image.`);
          } else {
            console.log(`✅ Using imageUrl for ${b.firstName} ${b.lastName}:`, barberImage);
          }
        }
        
        const barberId = b.id || b.barberId || `barber-${index}-${Date.now()}`;
        
        // Get rating and review count from reviews fetched by barber ID
        const reviewData = barberRatingsMap.get(barberId);
        const calculatedRating = reviewData && reviewData.rating > 0 ? reviewData.rating : (b.rating || 0);
        const reviewCount = reviewData ? reviewData.count : 0;
        
        return {
          id: barberId,
          name: `${b.firstName || ''} ${b.lastName || ''}`.trim() || 'Unknown Barber',
          specialty: b.description || 'Professional Barber',
          rating: calculatedRating,
          reviews: reviewCount,
          image: barberImage,
          imageUrl: imageUrl, // Store the found imageUrl (from any field name)
          experience: b.age ? `${b.age} years` : 'Experienced',
          available: true // Default to available
        };
      });
      
      console.log('StaffSection - Transformed Barbers:', transformedBarbers);
      setBarbers(transformedBarbers);
    } catch (err) {
      console.error('Error fetching barbers:', err);
      const errorMessage = err.message || 'Failed to load barbers. Please try again.';
      const errorDetails = err.status ? ` (Status: ${err.status})` : '';
      setError(`${errorMessage}${errorDetails}. Make sure the API server is running on http://localhost:5232`);
      setBarbers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBarbers();
  }, []);

  const filteredBarbers = showOnlyAvailable 
    ? barbers.filter(b => b.available)
    : barbers;

  const handleGiveReview = (barber) => {
    setSelectedBarberForReview({
      id: barber.id,
      name: barber.name
    });
    setReviewDialogOpen(true);
  };

  const handleReviewSubmitted = () => {
    // Optionally refresh reviews or show a message
    // The ReviewsSection will automatically show the new review on next fetch
  };

  return (
    <section className="py-16 bg-amber-50" id="staff">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl mb-4 text-amber-950">Meet Our Team</h2>
          <p className="text-amber-800 max-w-2xl mx-auto">
            Our experienced barbers are dedicated to delivering exceptional service
          </p>
          <div className="flex items-center justify-center gap-3 mt-4">
            <button
              onClick={fetchBarbers}
              disabled={loading}
              className="px-3 py-1 text-sm border border-amber-300 text-amber-900 rounded hover:bg-amber-50 flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          {loading && <p className="text-sm text-amber-700 mt-2">Loading barbers...</p>}
          {error && (
            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md max-w-md mx-auto">
              <p className="text-sm text-red-700 font-medium">Error: {error}</p>
              <p className="text-xs text-red-600 mt-1">Check browser console for details.</p>
            </div>
          )}
          {!loading && !error && barbers.length === 0 && (
            <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-md max-w-md mx-auto">
              <p className="text-sm text-amber-700">No barbers found in database.</p>
              <p className="text-xs text-amber-600 mt-1">Add barbers in the Admin Panel.</p>
            </div>
          )}
        </div>

        <div className="flex justify-center mb-8">
          <button
            onClick={() => setShowOnlyAvailable(!showOnlyAvailable)}
            className={`px-4 py-2 rounded-md transition-colors flex items-center ${
              showOnlyAvailable 
                ? 'bg-amber-700 hover:bg-amber-800 text-white' 
                : 'border border-amber-300 text-amber-900 hover:bg-amber-50'
            }`}
          >
            <Calendar className="w-4 h-4 mr-2" />
            {showOnlyAvailable ? 'Showing Available' : 'Show Available Only'}
          </button>
        </div>
        
        {loading && barbers.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-amber-700">Loading barbers...</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredBarbers.map((barber) => (
            <div key={barber.id} className="border border-amber-200 rounded-lg bg-white hover:shadow-lg transition-shadow p-6">
              <div className="relative aspect-square rounded-lg overflow-hidden mb-4">
                <img 
                  src={barber.image}
                  alt={barber.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // If image fails to load, use default image
                    const defaultImg = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop';
                    if (e.target.src !== defaultImg) {
                      if (import.meta.env.DEV) {
                        console.warn(`Image failed to load for ${barber.name}:`, {
                          attemptedUrl: e.target.src,
                          barberImage: barber.image,
                          barberImageUrl: barber.imageUrl,
                          fallingBackTo: defaultImg
                        });
                      }
                      e.target.src = defaultImg;
                    }
                  }}
                  onLoad={() => {
                    if (import.meta.env.DEV) {
                      console.log(`Image loaded successfully for ${barber.name}:`, barber.image);
                    }
                  }}
                />
                {barber.available ? (
                  <span className="absolute top-2 right-2 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded-md">
                    Available
                  </span>
                ) : (
                  <span className="absolute top-2 right-2 px-2 py-1 bg-gray-500 hover:bg-gray-600 text-white text-xs rounded-md">
                    Busy
                  </span>
                )}
                <button
                  onClick={() => toggleFavorite(barber.id, 'barber')}
                  className="absolute top-2 left-2 p-2 bg-white/80 hover:bg-white text-amber-700 rounded-md transition-colors"
                >
                  <Heart 
                    className={`w-5 h-5 ${isFavorite(barber.id, 'barber') ? 'fill-amber-600 text-amber-600' : ''}`}
                  />
                </button>
              </div>
              <h3 className="text-xl mb-1 text-amber-950">{barber.name}</h3>
              <p className="text-sm text-amber-700 mb-2">{barber.specialty}</p>
              <p className="text-xs text-amber-600 mb-3">{barber.experience} experience</p>
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span className="text-sm text-amber-900">{barber.rating} ({barber.reviews} reviews)</span>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleGiveReview(barber)}
                  className="flex-1 px-4 py-2 border border-amber-300 text-amber-900 rounded-md hover:bg-amber-50 transition-colors flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  Review
                </button>
                <button 
                  onClick={() => onBookBarber(null, barber.id)}
                  className={`flex-1 px-4 py-2 rounded-md transition-colors ${
                    barber.available 
                      ? 'bg-amber-700 hover:bg-amber-800 text-white' 
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                  disabled={!barber.available}
                >
                  {barber.available ? 'Book Now' : 'Not Available'}
                </button>
              </div>
            </div>
          ))}
          </div>
        )}
      </div>

      <ReviewDialog
        open={reviewDialogOpen}
        onOpenChange={setReviewDialogOpen}
        barberId={selectedBarberForReview?.id}
        barberName={selectedBarberForReview?.name}
        user={user}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </section>
  );
}

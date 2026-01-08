import { useState, useEffect } from 'react';
import { Star, RefreshCw } from 'lucide-react';
import api from '../api';

export function ReviewsSection() {
  const [reviews, setReviews] = useState([]);
  const [filterRating, setFilterRating] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Format date to relative time
  const formatRelativeDate = (dateString) => {
    if (!dateString) return 'Recently';
    
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now - date);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) return 'Today';
      if (diffDays === 1) return '1 day ago';
      if (diffDays < 7) return `${diffDays} days ago`;
      if (diffDays < 14) return '1 week ago';
      if (diffDays < 21) return '2 weeks ago';
      if (diffDays < 30) return '3 weeks ago';
      if (diffDays < 60) return '1 month ago';
      if (diffDays < 90) return '2 months ago';
      if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
      return `${Math.floor(diffDays / 365)} year${Math.floor(diffDays / 365) > 1 ? 's' : ''} ago`;
    } catch (e) {
      return 'Recently';
    }
  };

  // Fetch reviews from API
  const fetchReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.review.getAllReviews({ Page: 1, Size: 100 });
      
      // Handle different response structures
      let reviewsList = [];
      
      if (Array.isArray(response)) {
        reviewsList = response;
      } else if (response?.data) {
        reviewsList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      } else if (response?.items) {
        reviewsList = response.items;
      } else if (response?.result) {
        reviewsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      } else {
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          reviewsList = response[arrayKeys[0]];
        }
      }
      
      if (import.meta.env.DEV) {
        console.log('ReviewsSection - Reviews API Response:', response);
        console.log('ReviewsSection - Extracted Reviews List:', reviewsList);
        console.log('ReviewsSection - Reviews Count:', reviewsList.length);
      }
      
      // First pass: extract barber IDs that need to be fetched
      const barberIdsToFetch = new Set();
      reviewsList.forEach(r => {
        const barberId = r.barberId || r.barber_id || (r.barber && r.barber.id);
        // If we have barberId but no barber name info, we need to fetch it
        if (barberId && !r.barberName && !r.barber_name && !r.barberFirstName && !r.barber_firstName && (!r.barber || typeof r.barber !== 'object')) {
          barberIdsToFetch.add(barberId);
        }
      });
      
      // Fetch barber details if needed
      const barberMap = new Map();
      if (barberIdsToFetch.size > 0) {
        try {
          const barbersResponse = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
          let barbersList = [];
          
          if (Array.isArray(barbersResponse)) {
            barbersList = barbersResponse;
          } else if (barbersResponse?.data) {
            barbersList = Array.isArray(barbersResponse.data) ? barbersResponse.data : (barbersResponse.data?.items || []);
          } else if (barbersResponse?.items) {
            barbersList = barbersResponse.items;
          }
          
          barbersList.forEach(b => {
            const barberId = b.id || b.barberId;
            if (barberId) {
              const barberFirstName = b.firstName || b.first_name || '';
              const barberLastName = b.lastName || b.last_name || '';
              const barberName = barberFirstName && barberLastName
                ? `${barberFirstName} ${barberLastName}`
                : (b.name || barberFirstName || barberLastName || 'Barber');
              barberMap.set(barberId, barberName);
            }
          });
        } catch (barberErr) {
          console.warn('Failed to fetch barber details:', barberErr);
          // Continue without barber names if fetch fails
        }
      }
      
      // Transform API data to match component format
      const transformedReviews = reviewsList.map((r, index) => {
        // Get customer name - could be firstName/lastName, name, customerName, etc.
        const firstName = r.customerFirstName || r.firstName || r.customerName || '';
        const lastName = r.customerLastName || r.lastName || '';
        const author = firstName && lastName 
          ? `${firstName} ${lastName}` 
          : (r.customerName || r.author || r.customerFirstName || r.firstName || `Customer ${index + 1}`);
        
        // Get barber name - handle different possible structures
        let barberName = '';
        const barberId = r.barberId || r.barber_id || (r.barber && r.barber.id) || null;
        
        if (r.barber && typeof r.barber === 'object') {
          // Full barber object
          const barberFirstName = r.barber.firstName || r.barber.first_name || '';
          const barberLastName = r.barber.lastName || r.barber.last_name || '';
          barberName = barberFirstName && barberLastName
            ? `${barberFirstName} ${barberLastName}`
            : (r.barber.name || r.barber.fullName || '');
        } else if (r.barberName || r.barber_name) {
          // Direct barberName field
          barberName = r.barberName || r.barber_name;
        } else if (r.barberFirstName || r.barber_firstName) {
          // Barber first and last name as separate fields
          const barberFirst = r.barberFirstName || r.barber_firstName || '';
          const barberLast = r.barberLastName || r.barber_lastName || '';
          barberName = barberFirst && barberLast
            ? `${barberFirst} ${barberLast}`
            : barberFirst || barberLast;
        } else if (barberId && barberMap.has(barberId)) {
          // Use fetched barber name from map
          barberName = barberMap.get(barberId);
        } else if (barberId) {
          // Only barberId available but couldn't fetch
          barberName = 'Barber';
        }
        
        // Get rating (ensure it's a number between 1-5)
        const rating = r.rating 
          ? Math.max(1, Math.min(5, parseInt(r.rating) || 5))
          : 5;
        
        // Get verified status
        const verified = r.verified !== undefined ? r.verified : (r.isVerified || true);
        
        if (import.meta.env.DEV && reviewsList.length > 0 && index === 0) {
          console.log('Review barber info (first review):', {
            reviewId: r.id || r.reviewId,
            barber: r.barber,
            barberName: r.barberName,
            barberFirstName: r.barberFirstName,
            barberLastName: r.barberLastName,
            barberId: barberId,
            extractedBarberName: barberName,
            barberMapSize: barberMap.size
          });
        }
        
        return {
          id: r.id || r.reviewId || `review-${index}-${Date.now()}`,
          author: author,
          rating: rating,
          date: formatRelativeDate(r.createdDate || r.date || r.reviewDate),
          comment: r.comment || r.reviewText || r.text || r.description || 'No comment provided.',
          barber: barberName,
          barberId: barberId,
          verified: verified
        };
      });
      
      setReviews(transformedReviews);
    } catch (err) {
      console.error('Error fetching reviews:', err);
      const errorMessage = err.message || 'Failed to load reviews. Please try again.';
      const errorDetails = err.status ? ` (Status: ${err.status})` : '';
      setError(`${errorMessage}${errorDetails}`);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const filteredReviews = reviews.filter(review => {
    if (filterRating === 'all') return true;
    return review.rating === parseInt(filterRating);
  });

  const averageRating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '0.0';

  return (
    <section className="py-16 bg-white" id="reviews">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl mb-4 text-amber-950">What Our Clients Say</h2>
          <p className="text-amber-800 max-w-2xl mx-auto mb-6">
            Read reviews from our satisfied customers
          </p>
          
          <div className="flex items-center justify-center gap-3 mb-4">
            <button
              onClick={fetchReviews}
              disabled={loading}
              className="px-3 py-1 text-sm border border-amber-300 text-amber-900 rounded hover:bg-amber-50 flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          
          {loading && reviews.length === 0 && (
            <p className="text-sm text-amber-700 mb-4">Loading reviews...</p>
          )}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md max-w-md mx-auto">
              <p className="text-sm text-red-700 font-medium">Error: {error}</p>
              <p className="text-xs text-red-600 mt-1">Check browser console for details.</p>
            </div>
          )}
          
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="text-center">
              <div className="text-4xl text-amber-900">{averageRating}</div>
              <div className="flex justify-center my-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-5 h-5 fill-amber-500 text-amber-500" />
                ))}
              </div>
              <p className="text-sm text-amber-700">Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-sm text-amber-700">Filter:</span>
            {['all', '5', '4'].map(rating => (
              <button
                key={rating}
                onClick={() => setFilterRating(rating)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  filterRating === rating 
                    ? 'bg-amber-700 hover:bg-amber-800 text-white' 
                    : 'border border-amber-300 text-amber-900 hover:bg-amber-50'
                }`}
              >
                {rating === 'all' ? 'All' : `${rating} Stars`}
              </button>
            ))}
          </div>
        </div>
        
        {loading && reviews.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-amber-700">Loading reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-amber-700">No reviews found.</p>
            {error && (
              <p className="text-sm text-amber-600 mt-2">Please check your connection and try again.</p>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((review) => (
            <div key={review.id} className="border border-amber-200 rounded-lg bg-white hover:shadow-lg transition-shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-amber-900">{review.author}</p>
                    {review.verified && (
                      <span className="text-xs border border-green-600 text-green-700 px-2 py-0.5 rounded-md">
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-amber-600">{review.date}</p>
                </div>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star} 
                      className={`w-4 h-4 ${star <= review.rating ? 'fill-amber-500 text-amber-500' : 'text-gray-300'}`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm mb-3 text-amber-900">{review.comment}</p>
              {review.barber && (
                <p className="text-xs text-amber-700">
                  <span className="font-semibold">Barber:</span> {review.barber}
                </p>
              )}
            </div>
          ))}
          </div>
        )}
      </div>
    </section>
  );
}

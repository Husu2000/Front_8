import { useState, useEffect } from 'react';
import { Star, X, CheckCircle2 } from 'lucide-react';
import api from '../api';

export function ReviewDialog({ open, onOpenChange, barberId, barberName, user, onReviewSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [customerId, setCustomerId] = useState(null);

  // Reset form when dialog opens/closes or barber changes
  useEffect(() => {
    if (open) {
      setRating(5);
      setComment('');
      setError(null);
      setIsSubmitted(false);
    }
  }, [open, barberId]);

  // Get customer ID from user token
  useEffect(() => {
    if (user && user.token) {
      try {
        const token = user.token;
        const payload = JSON.parse(atob(token.split('.')[1]));
        const id = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
          payload.nameid ||
          payload.sub;
        setCustomerId(id);
      } catch (err) {
        console.error('Error parsing token:', err);
      }
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!customerId) {
      setError('Please log in to submit a review.');
      return;
    }

    if (!barberId) {
      setError('Barber information is missing.');
      return;
    }

    if (!comment.trim()) {
      setError('Please enter a comment.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const reviewData = {
        customerId: customerId,
        barberId: barberId,
        rating: rating,
        comment: comment.trim(),
        Author: user?.email // Sending user email as Author
      };

      // Submit the review
      await api.review.addReview(reviewData);

      // Update barber rating based on all reviews
      // Note: The backend UpdateBarber endpoint doesn't accept rating field,
      // so ideally the backend should calculate this automatically when a review is added.
      // However, we'll calculate it here and attempt to update it.
      try {
        // Fetch all reviews for this barber
        const reviewsResponse = await api.review.getAllReviews({ Page: 1, Size: 100 });
        let allReviews = [];

        // Handle different response structures
        if (Array.isArray(reviewsResponse)) {
          allReviews = reviewsResponse;
        } else if (reviewsResponse?.data) {
          allReviews = Array.isArray(reviewsResponse.data) ? reviewsResponse.data : (reviewsResponse.data?.items || []);
        } else if (reviewsResponse?.items) {
          allReviews = reviewsResponse.items;
        } else if (reviewsResponse?.result) {
          allReviews = Array.isArray(reviewsResponse.result) ? reviewsResponse.result : (reviewsResponse.result?.items || []);
        }

        // Filter reviews for this barber
        const barberReviews = allReviews.filter(r => {
          const reviewBarberId = r.barberId || r.barber_id || (r.barber && r.barber.id);
          return reviewBarberId === barberId;
        });

        // Calculate average rating
        if (barberReviews.length > 0) {
          const totalRating = barberReviews.reduce((sum, r) => {
            const reviewRating = r.rating ? parseInt(r.rating) : 0;
            return sum + (reviewRating >= 1 && reviewRating <= 5 ? reviewRating : 0);
          }, 0);

          const averageRating = totalRating / barberReviews.length;
          const roundedRating = Math.round(averageRating * 10) / 10; // Round to 1 decimal place

          if (import.meta.env.DEV) {
            console.log(`Calculated average rating for barber ${barberId}: ${roundedRating} from ${barberReviews.length} reviews`);
          }

          // Get current barber data to preserve other fields
          try {
            const barberResponse = await api.barber.getBarberById(barberId);
            const currentBarber = barberResponse?.data || barberResponse;

            if (currentBarber) {
              // Note: The UpdateBarber endpoint schema doesn't include rating,
              // but we'll try to include it anyway as some backends may accept it.
              // If it fails, the backend should ideally calculate the rating automatically when a review is added.

              const updateData = {
                id: barberId,
                firstName: currentBarber.firstName || null,
                lastName: currentBarber.lastName || null,
                email: currentBarber.email || null,
                phoneNumber: currentBarber.phoneNumber || null,
                age: currentBarber.age || null,
                imageUrl: currentBarber.imageUrl || null,
                description: currentBarber.description || null,
                rating: roundedRating, // Try to include rating - backend may accept it even if not in schema
              };

              // Attempt to update barber with calculated rating
              try {
                await api.barber.updateBarber(updateData);
                if (import.meta.env.DEV) {
                  console.log(`Barber rating updated successfully: ${roundedRating}`);
                }
              } catch (updateErr) {
                // If update fails due to rating field, try without it
                if (import.meta.env.DEV) {
                  console.warn('Update with rating failed, trying without rating field:', updateErr);
                }

                const updateDataWithoutRating = {
                  id: barberId,
                  firstName: currentBarber.firstName || null,
                  lastName: currentBarber.lastName || null,
                  email: currentBarber.email || null,
                  phoneNumber: currentBarber.phoneNumber || null,
                  age: currentBarber.age || null,
                  imageUrl: currentBarber.imageUrl || null,
                  description: currentBarber.description || null,
                };

                await api.barber.updateBarber(updateDataWithoutRating);

                if (import.meta.env.DEV) {
                  console.warn(`Barber rating calculated: ${roundedRating}, but backend doesn't accept rating field. Backend should handle this automatically when reviews are added.`);
                }
              }
            }
          } catch (barberErr) {
            console.warn('Could not update barber after review:', barberErr);
            // Continue even if barber update fails - review is still submitted
          }
        }
      } catch (ratingErr) {
        console.warn('Could not calculate barber rating:', ratingErr);
        // Continue even if rating calculation fails - review is still submitted
      }

      setIsSubmitted(true);

      // Call callback if provided
      if (onReviewSubmitted) {
        onReviewSubmitted();
      }

      // Close dialog after 2 seconds
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.message || 'Failed to submit review. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setIsSubmitted(false);
      onOpenChange(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div
        className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-amber-200 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-amber-950">Write a Review</h2>
          <button
            onClick={handleClose}
            disabled={loading}
            className="text-amber-600 hover:text-amber-800 transition-colors disabled:opacity-50"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {!user || !user.token ? (
            <div className="text-center py-8">
              <p className="text-amber-900 mb-4">Please log in to write a review.</p>
              <button
                onClick={handleClose}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors"
              >
                Close
              </button>
            </div>
          ) : isSubmitted ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-amber-950 mb-2">Thank You!</h3>
              <p className="text-amber-700">Your review has been submitted successfully.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {barberName && (
                <div>
                  <p className="text-sm text-amber-600 mb-1">Reviewing</p>
                  <p className="text-lg font-semibold text-amber-950">{barberName}</p>
                </div>
              )}

              <div>
                <label className="block text-amber-900 font-medium mb-2">
                  Rating <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${star <= rating
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-gray-300'
                          }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-sm text-amber-600 mt-1">{rating} out of 5 stars</p>
              </div>

              <div>
                <label htmlFor="comment" className="block text-amber-900 font-medium mb-2">
                  Your Review <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with this barber..."
                  rows={5}
                  required
                  className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <p className="text-xs text-amber-600 mt-1">
                  {comment.length} characters
                </p>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={loading}
                  className="flex-1 px-4 py-2 border border-amber-300 text-amber-900 rounded-md hover:bg-amber-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !comment.trim()}
                  className="flex-1 px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

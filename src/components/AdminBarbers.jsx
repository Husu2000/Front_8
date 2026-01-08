import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X, Save, RefreshCw } from 'lucide-react';
import api from '../api';

export function AdminBarbers() {
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phoneNumber: '',
    age: 30,
    imageUrl: '',
    description: ''
  });

  // Fetch barbers from API
  const fetchBarbers = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch barbers
      let barbersList = [];
      try {
        const barbersResponse = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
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
      } catch (err) {
        console.error('Failed to fetch barbers:', err);
        setError('Failed to load barbers.');
        // If barbers fail, we can't do much
        return;
      }

      // Fetch reviews (optional - for ratings)
      let reviewsList = [];
      try {
        const reviewsResponse = await api.review.getAllReviews({ Page: 1, Size: 100 });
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
      } catch (err) {
        console.warn('Failed to fetch reviews (ratings will be unavailable):', err);
        // Continue without reviews
      }

      // Create a map of barberId -> reviews for quick lookup
      const barberReviewsMap = new Map();
      reviewsList.forEach(review => {
        const barberId = review.barberId || review.barber_id || (review.barber && review.barber.id);
        if (barberId) {
          if (!barberReviewsMap.has(barberId)) {
            barberReviewsMap.set(barberId, []);
          }
          barberReviewsMap.get(barberId).push(review);
        }
      });

      // Calculate average rating for each barber
      const barberRatingsMap = new Map();
      barberReviewsMap.forEach((reviews, barberId) => {
        if (reviews.length > 0) {
          const validRatings = reviews
            .map(r => {
              const rating = r.rating ? parseInt(r.rating) : 0;
              return (rating >= 1 && rating <= 5) ? rating : null;
            })
            .filter(r => r !== null);

          if (validRatings.length > 0) {
            const totalRating = validRatings.reduce((sum, r) => sum + r, 0);
            const averageRating = totalRating / validRatings.length;
            const roundedRating = Math.round(averageRating * 10) / 10; // Round to 1 decimal place
            barberRatingsMap.set(barberId, {
              rating: roundedRating,
              count: validRatings.length
            });
          }
        }
      });

      // Normalize field names to handle different case variations and calculate ratings
      const normalizedBarbers = barbersList.map(barber => {
        const barberId = barber.id || barber.barberId;
        const reviewData = barberRatingsMap.get(barberId);
        const calculatedRating = reviewData && reviewData.rating > 0 ? reviewData.rating : (barber.rating !== undefined && barber.rating !== null ? barber.rating : (barber.Rating !== undefined && barber.Rating !== null ? barber.Rating : 0));

        return {
          ...barber,
          phoneNumber: barber.phoneNumber || barber.PhoneNumber || barber.phone || barber.Phone || null,
          age: barber.age !== undefined ? barber.age : (barber.Age !== undefined ? barber.Age : null),
          description: barber.description || barber.Description || barber.desc || barber.Desc || null,
          rating: calculatedRating,
          reviewCount: reviewData ? reviewData.count : 0
        };
      });

      setBarbers(normalizedBarbers);
    } catch (err) {
      console.error('Error in fetchBarbers:', err);
      setError('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBarbers();
  }, []);

  const handleAdd = () => {
    setIsAdding(true);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      phoneNumber: '',
      age: 30,
      imageUrl: '',
      description: ''
    });
  };

  const handleEdit = (barber) => {
    setEditingId(barber.id);
    setFormData({
      firstName: barber.firstName || '',
      lastName: barber.lastName || '',
      email: barber.email || '',
      password: '', // Don't show password
      phoneNumber: barber.phoneNumber || '',
      age: barber.age || 30,
      imageUrl: barber.imageUrl || '',
      description: barber.description || ''
    });
    setIsAdding(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this barber?')) {
      return;
    }

    setDeleting(id);
    setError(null);
    setSuccess(null);

    try {
      console.log('Deleting barber with ID:', id);
      const token = localStorage.getItem('token');
      console.log('Token available:', !!token);
      console.log('Token preview:', token ? token.substring(0, 20) + '...' : 'No token');

      const response = await api.barber.deleteBarber(id);
      console.log('Delete response:', response);
      console.log('Barber deleted successfully');
      setSuccess('Barber deleted successfully');
      await fetchBarbers(); // Refresh list
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error deleting barber:', err);
      console.error('Error details:', {
        message: err.message,
        status: err.status,
        details: err.details
      });
      const errorMsg = err.message || 'Failed to delete barber. Please try again.';
      console.error('Error deleting barber:', errorMsg, err);
    } finally {
      setDeleting(null);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!formData.firstName || !formData.lastName || !formData.email) {
      console.error('Validation error: Please fill in all required fields (First Name, Last Name, Email)');
      return;
    }

    if (isAdding && !formData.password) {
      console.error('Validation error: Password is required when adding a new barber');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (isAdding) {
        console.log('Adding new barber:', formData);
        await api.barber.addBarber(formData);
        console.log('Barber added successfully');
        setSuccess('Barber added successfully');
        setIsAdding(false);
      } else if (editingId) {
        // UpdateBarberCommandRequest includes: id, firstName, lastName, email, phoneNumber, age, imageUrl, description, password
        const updateData = {
          id: editingId,
          firstName: formData.firstName || null,
          lastName: formData.lastName || null,
          email: formData.email || null,
          phoneNumber: formData.phoneNumber || null,
          age: formData.age || null,
          imageUrl: formData.imageUrl || null,
          description: formData.description || null
        };

        // Only include password if it was provided (for password updates)
        if (formData.password && formData.password.trim()) {
          updateData.password = formData.password;
        }

        console.log('Updating barber with data:', updateData);
        console.log('Token available:', !!localStorage.getItem('token'));

        const response = await api.barber.updateBarber(updateData);
        console.log('Update response:', response);
        console.log('Barber updated successfully');
        setSuccess('Barber updated successfully');
        setEditingId(null);
      }

      await fetchBarbers(); // Refresh list
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        phoneNumber: '',
        age: 30,
        imageUrl: '',
        description: ''
      });
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error saving barber:', err);
      const errorMsg = err.message || 'Failed to save barber. Please try again.';
      console.error('Error saving barber:', errorMsg, err);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      phoneNumber: '',
      age: 30,
      imageUrl: '',
      description: ''
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-amber-950">Barbers Management</h2>
          <p className="text-amber-700 mt-1">Manage your barber team</p>
          {success && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-700 font-medium">{success}</p>
            </div>
          )}
          {!loading && (
            <p className="text-sm text-amber-600 mt-1">
              {barbers.length === 0
                ? 'No barbers found. Click "Add Barber" to create one.'
                : `Total: ${barbers.length} barber${barbers.length !== 1 ? 's' : ''}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isAdding && !editingId && (
            <>
              <button
                onClick={fetchBarbers}
                disabled={loading}
                className="px-4 py-2 border border-amber-300 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={handleAdd}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Barber
              </button>
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Form */}
      {(isAdding || editingId) && (
        <div className="bg-white border border-amber-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-amber-950">
              {isAdding ? 'Add New Barber' : 'Edit Barber'}
            </h3>
            <button
              onClick={handleCancel}
              className="p-2 hover:bg-amber-50 rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">First Name *</label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="First name"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Last Name *</label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Last name"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="email@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">{isAdding ? 'Password *' : 'Password (leave blank to keep current)'}</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Password"
                required={isAdding}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Phone Number</label>
              <input
                type="tel"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="(214) 555-0123"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Age</label>
              <input
                type="number"
                min="18"
                max="100"
                value={formData.age}
                onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 30 })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Image URL</label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="block text-amber-900 font-medium">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Barber specialty and experience..."
                rows="3"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={handleCancel}
              className="px-4 py-2 border border-amber-300 text-amber-900 hover:bg-amber-50 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Barbers List */}
      <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-amber-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Barber</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Rating</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-amber-900 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-amber-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-amber-700">
                    Loading barbers...
                  </td>
                </tr>
              ) : barbers.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-amber-700">
                    No barbers found. Add your first barber!
                  </td>
                </tr>
              ) : (
                barbers.map((barber) => (
                  <tr key={barber.id} className="hover:bg-amber-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        {barber.imageUrl && (
                          <img
                            src={barber.imageUrl}
                            alt={`${barber.firstName} ${barber.lastName}`}
                            className="w-10 h-10 rounded-full object-cover"
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        )}
                        <div>
                          <div className="text-base font-medium text-amber-950">
                            {barber.firstName} {barber.lastName}
                          </div>
                          <div className="text-xs text-amber-600">ID: {barber.id?.substring(0, 8)}...</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-base text-amber-900">{barber.email}</div>
                      <div className="text-sm text-amber-600">{barber.phoneNumber || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-base text-amber-900 max-w-xs truncate">{barber.description || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base font-medium text-amber-900">
                        {barber.rating !== null && barber.rating !== undefined && barber.rating > 0
                          ? `${barber.rating} ⭐`
                          : 'N/A'}
                      </div>
                      {barber.reviewCount > 0 && (
                        <div className="text-xs text-amber-600">({barber.reviewCount} reviews)</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base text-amber-900">{barber.age || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('Edit button clicked for barber:', barber);
                            handleEdit(barber);
                          }}
                          className="p-2 text-amber-700 hover:bg-amber-100 rounded-md transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('Delete button clicked for barber ID:', barber.id);
                            handleDelete(barber.id);
                          }}
                          disabled={deleting === barber.id}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete"
                        >
                          {deleting === barber.id ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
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
  );
}


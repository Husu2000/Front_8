import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X, Save, RefreshCw, Star, MessageSquare } from 'lucide-react';
import api from '../api';

export function AdminReviews() {
    const [reviews, setReviews] = useState([]);
    const [barbers, setBarbers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        authorName: '',
        barberId: '',
        rating: 5,
        comment: ''
    });

    // Fetch reviews and barbers
    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch Barbers first (independent)
            let barbersResponse = [];
            try {
                barbersResponse = await api.barber.getAllBarbers({ Page: 1, Size: 100 });
            } catch (e) { console.warn('Barber fetch failed', e); }

            // Fetch Reviews (independent)
            let reviewsResponse = [];
            try {
                reviewsResponse = await api.review.getAllReviews({ Page: 1, Size: 100 });
            } catch (e) {
                console.error('Review fetch failed', e);
                throw e; // We still want to catch this in the main block to set error
            }

            // Process Barbers
            let barbersList = [];
            if (Array.isArray(barbersResponse)) {
                barbersList = barbersResponse;
            } else if (barbersResponse?.data) {
                barbersList = Array.isArray(barbersResponse.data) ? barbersResponse.data : (barbersResponse.data?.items || []);
            } else if (barbersResponse?.items) {
                barbersList = barbersResponse.items;
            } else if (barbersResponse?.result) {
                barbersList = Array.isArray(barbersResponse.result) ? barbersResponse.result : (barbersResponse.result?.items || []);
            }
            setBarbers(barbersList);

            const barberMap = new Map();
            barbersList.forEach(b => {
                barberMap.set(b.id, `${b.firstName} ${b.lastName}`);
            });

            // Process Reviews
            let reviewsList = [];
            if (Array.isArray(reviewsResponse)) {
                reviewsList = reviewsResponse;
            } else if (reviewsResponse?.data) {
                reviewsList = Array.isArray(reviewsResponse.data) ? reviewsResponse.data : (reviewsResponse.data?.items || []);
            } else if (reviewsResponse?.items) {
                reviewsList = reviewsResponse.items;
            } else if (reviewsResponse?.result) {
                reviewsList = Array.isArray(reviewsResponse.result) ? reviewsResponse.result : (reviewsResponse.result?.items || []);
            }

            const transformedReviews = reviewsList.map(r => {
                // Resolve Barber Name
                let barberName = 'Unknown Barber';
                const barberId = r.barberId || r.barber_id || (r.barber && r.barber.id);

                if (barberId && barberMap.has(barberId)) {
                    barberName = barberMap.get(barberId);
                } else if (r.barberName) {
                    barberName = r.barberName;
                } else if (r.barber && (r.barber.firstName || r.barber.lastName)) {
                    barberName = `${r.barber.firstName || ''} ${r.barber.lastName || ''}`;
                }

                // Resolve Author Name
                let authorName = 'Anonymous';
                if (r.customerName) authorName = r.customerName;
                else if (r.customerFirstName || r.customerLastName) authorName = `${r.customerFirstName || ''} ${r.customerLastName || ''}`;
                else if (r.author) authorName = r.author;

                return {
                    id: r.id || r.reviewId,
                    author: authorName,
                    barberId: barberId,
                    barberName: barberName,
                    rating: r.rating || 5,
                    comment: r.comment || r.text || r.reviewText || '',
                    date: r.createdDate || r.date || r.reviewDate
                };
            });

            setReviews(transformedReviews);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError('Failed to load reviews.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = () => {
        setIsAdding(true);
        setFormData({
            authorName: '',
            barberId: '',
            rating: 5,
            comment: ''
        });
    };

    const handleEdit = (review) => {
        setEditingId(review.id);
        setFormData({
            authorName: review.author,
            barberId: review.barberId || '',
            rating: review.rating,
            comment: review.comment
        });
        setIsAdding(false);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this review?')) return;

        setDeleting(id);
        try {
            await api.review.deleteReview(id);
            setSuccess('Review deleted successfully');
            fetchData();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Error deleting review:', err);
            setError('Failed to delete review');
        } finally {
            setDeleting(null);
        }
    };

    const handleSave = async () => {
        if (!formData.barberId || !formData.comment || !formData.authorName) {
            setError('Please fill in all required fields (Customer Email, Barber, Comment)');
            return;
        }

        setSaving(true);
        setError(null);

        try {
            if (isAdding) {
                // Note: Author name might be ignored by backend if it relies on token, 
                // but passing it in case backend supports "external" reviews.
                await api.review.addReview({
                    barberId: formData.barberId,
                    rating: parseInt(formData.rating),
                    comment: formData.comment,
                    Author: formData.authorName // Sending email as Author (Capitalized to match backend validation)
                });
                setSuccess('Review added successfully');
            } else {
                await api.review.updateReview({
                    id: editingId,
                    barberId: formData.barberId,
                    rating: parseInt(formData.rating),
                    comment: formData.comment,
                    // Maybe other fields
                });
                setSuccess('Review updated successfully');
            }

            setIsAdding(false);
            setEditingId(null);
            fetchData();
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Error saving review:', err);
            setError('Failed to save review. Ensure you are logged in and fields are valid.');
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        setIsAdding(false);
        setEditingId(null);
        setError(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-amber-950">Reviews Management</h2>
                    <p className="text-amber-700 mt-1">Manage customer reviews</p>
                    {success && (
                        <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
                            <p className="text-sm text-green-700 font-medium">{success}</p>
                        </div>
                    )}
                    {error && (
                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md">
                            <p className="text-sm text-red-700 font-medium">{error}</p>
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    {!isAdding && !editingId && (
                        <>
                            <button
                                onClick={fetchData}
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
                                Add Review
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
                            {isAdding ? 'Add New Review' : 'Edit Review'}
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
                            <label className="block text-amber-900 font-medium">Customer Email *</label>
                            <input
                                type="email"
                                value={formData.authorName}
                                onChange={(e) => setFormData({ ...formData, authorName: e.target.value })}
                                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                                placeholder="customer@example.com"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="block text-amber-900 font-medium">Barber *</label>
                            <select
                                value={formData.barberId}
                                onChange={(e) => setFormData({ ...formData, barberId: e.target.value })}
                                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                            >
                                <option value="">Select a Barber</option>
                                {barbers.map(b => (
                                    <option key={b.id} value={b.id}>{b.firstName} {b.lastName}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="block text-amber-900 font-medium">Rating *</label>
                            <div className="flex gap-2">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, rating: star })}
                                        className="focus:outline-none"
                                    >
                                        <Star
                                            className={`w-8 h-8 ${star <= formData.rating
                                                ? 'fill-amber-500 text-amber-500'
                                                : 'text-gray-300'
                                                }`}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <label className="block text-amber-900 font-medium">Comment *</label>
                            <textarea
                                value={formData.comment}
                                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                                placeholder="Review comment..."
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
                            className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2 disabled:opacity-50"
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

            {/* Reviews List */}
            <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-amber-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Author</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Barber</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Rating</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Comment</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-amber-900 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-amber-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-amber-700">Loading...</td>
                                </tr>
                            ) : reviews.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-amber-700">No reviews found.</td>
                                </tr>
                            ) : (
                                reviews.map((review) => (
                                    <tr key={review.id} className="hover:bg-amber-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-base font-medium text-amber-950">{review.author}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-amber-900">{review.barberName}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <span className="text-amber-900 font-medium mr-1">{review.rating}</span>
                                                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="text-sm text-amber-900 max-w-xs truncate" title={review.comment}>
                                                {review.comment}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-amber-600">
                                                {review.date ? new Date(review.date).toLocaleDateString() : 'N/A'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => handleEdit(review)}
                                                    className="p-2 text-amber-700 hover:bg-amber-100 rounded-md transition-colors"
                                                    title="Edit"
                                                    disabled={isAdding || editingId}
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(review.id)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                                    title="Delete"
                                                    disabled={deleting === review.id}
                                                >
                                                    {deleting === review.id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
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

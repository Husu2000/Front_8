import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X, Save, RefreshCw, Clock } from 'lucide-react';
import api from '../api';

export function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 0,
    durationInMinutes: 30,
    popular: false
  });

  // Fetch services from API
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

      console.log('Services API Response:', response);
      console.log('Extracted Services List:', servicesList);
      console.log('Services Count:', servicesList.length);

      setServices(servicesList);
    } catch (err) {
      console.error('Error fetching services:', err);
      console.error('Error fetching services:', err.message || 'Failed to load services. Please try again.', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleAdd = () => {
    setIsAdding(true);
    setFormData({
      name: '',
      description: '',
      price: 0,
      durationInMinutes: 30,
      popular: false
    });
  };

  const handleEdit = (service) => {
    setEditingId(service.id);
    setFormData({
      name: service.name || '',
      description: service.description || '',
      price: service.price || 0,
      durationInMinutes: service.durationInMinutes || 30,
      popular: service.popular || false
    });
    setIsAdding(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this service?')) {
      return;
    }

    setDeleting(id);
    setError(null);
    setSuccess(null);

    try {
      console.log('Deleting service with ID:', id);
      const token = localStorage.getItem('token');
      console.log('Token available:', !!token);
      console.log('Token preview:', token ? token.substring(0, 20) + '...' : 'No token');

      const response = await api.service.deleteService(id);
      console.log('Delete response:', response);
      console.log('Service deleted successfully');
      setSuccess('Service deleted successfully');
      await fetchServices(); // Refresh list
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error deleting service:', err);
      console.error('Error details:', {
        message: err.message,
        status: err.status,
        details: err.details
      });
      const errorMsg = err.message || 'Failed to delete service. Please try again.';
      console.error('Error deleting service:', errorMsg, err);
    } finally {
      setDeleting(null);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!formData.name || formData.price <= 0 || formData.durationInMinutes <= 0) {
      console.error('Validation error: Please fill in all required fields (Name, Price > 0, Duration > 0)');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (isAdding) {
        // For adding, only include required fields based on API
        const addData = {
          name: formData.name,
          price: formData.price,
          durationInMinutes: formData.durationInMinutes
        };

        // Include optional fields if provided
        if (formData.description) addData.description = formData.description;
        if (formData.popular !== undefined) addData.popular = formData.popular;

        console.log('Adding new service:', addData);
        await api.service.addService(addData);
        console.log('Service added successfully');
        setSuccess('Service added successfully');
        setIsAdding(false);
      } else if (editingId) {
        // For updating, include ID and all fields
        const updateData = {
          id: editingId,
          name: formData.name || null,
          price: formData.price || null,
          durationInMinutes: formData.durationInMinutes || null
        };

        // Include optional fields if provided
        if (formData.description !== undefined) updateData.description = formData.description || null;
        if (formData.popular !== undefined) updateData.popular = formData.popular;

        console.log('Updating service with data:', updateData);
        console.log('Token available:', !!localStorage.getItem('token'));

        const response = await api.service.updateService(updateData);
        console.log('Update response:', response);
        console.log('Service updated successfully');
        setSuccess('Service updated successfully');
        setEditingId(null);
      }

      await fetchServices(); // Refresh list
      setFormData({
        name: '',
        description: '',
        price: 0,
        durationInMinutes: 30,
        popular: false
      });
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      const errorMsg = err.message || 'Failed to save service. Please try again.';
      console.error('Error saving service:', errorMsg, err);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({
      name: '',
      description: '',
      price: 0,
      durationInMinutes: 30,
      popular: false
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-amber-950">Services Management</h2>
          <p className="text-amber-700 mt-1">Manage your service offerings</p>
          {success && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-700 font-medium">{success}</p>
            </div>
          )}
          {!loading && (
            <p className="text-sm text-amber-600 mt-1">
              {services.length === 0
                ? 'No services found. Click "Add Service" to create one.'
                : `Total: ${services.length} service${services.length !== 1 ? 's' : ''}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isAdding && !editingId && (
            <>
              <button
                onClick={fetchServices}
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
                Add Service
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
              {isAdding ? 'Add New Service' : 'Edit Service'}
            </h3>
            <button
              onClick={handleCancel}
              className="p-2 hover:bg-amber-50 rounded-md transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <label className="block text-amber-900 font-medium">Service Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="e.g., Classic Haircut"
                required
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="block text-amber-900 font-medium">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Service description..."
                rows="3"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Price ($) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Duration (minutes) *</label>
              <input
                type="number"
                min="1"
                value={formData.durationInMinutes}
                onChange={(e) => setFormData({ ...formData, durationInMinutes: parseInt(e.target.value) || 30 })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="30"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">Popular Service</label>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.popular}
                  onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                  className="w-4 h-4 text-amber-700 border-amber-300 rounded focus:ring-amber-500"
                />
                <span className="text-sm text-amber-700">Mark as popular</span>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-12">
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

      {/* Services List */}
      <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-amber-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Service</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Duration</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-amber-900 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-amber-100">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                    Loading services...
                  </td>
                </tr>
              ) : services.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                    No services found. Add your first service!
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id} className="hover:bg-amber-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="text-base font-medium text-amber-950">
                            {service.name}
                            {service.popular && (
                              <span className="ml-2 px-2 py-0.5 text-xs bg-amber-600 text-white rounded">Popular</span>
                            )}
                          </div>
                          <div className="text-xs text-amber-600">ID: {service.id?.substring(0, 8)}...</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-base font-medium text-amber-900">${service.price?.toFixed(2) || '0.00'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-base text-amber-900">
                        <Clock className="w-4 h-4" />
                        {service.durationInMinutes || service.duration || 'N/A'} min
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('Edit button clicked for service:', service);
                            handleEdit(service);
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
                            console.log('Delete button clicked for service ID:', service.id);
                            handleDelete(service.id);
                          }}
                          disabled={deleting === service.id}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete"
                        >
                          {deleting === service.id ? (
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

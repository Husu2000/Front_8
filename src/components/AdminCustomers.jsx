import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, X, Save, Mail, Phone, Calendar, RefreshCw } from 'lucide-react';
import api from '../api';

export function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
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
    passwordHash: '',
    phoneNumber: '',
    age: 25
  });

  // Fetch customers from API
  const fetchCustomers = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.customer.getAllCustomers({ Page: 1, Size: 100 });
      
      // Handle different response structures
      // ResponseModel might wrap data in { data: [...] } or { items: [...] }
      let customersList = [];
      
      if (Array.isArray(response)) {
        // Direct array response
        customersList = response;
      } else if (response?.data) {
        // Wrapped in data property
        customersList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
      } else if (response?.items) {
        // Has items property
        customersList = response.items;
      } else if (response?.result) {
        // Has result property
        customersList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
      } else {
        // Try to find any array property
        const arrayKeys = Object.keys(response || {}).filter(key => Array.isArray(response[key]));
        if (arrayKeys.length > 0) {
          customersList = response[arrayKeys[0]];
        }
      }
      
      console.log('Customers API Response:', response);
      console.log('Extracted Customers List:', customersList);
      console.log('Customers Count:', customersList.length);
      
      // Log first customer to see field names
      if (customersList.length > 0) {
        console.log('First Customer Object:', customersList[0]);
        console.log('First Customer Keys:', Object.keys(customersList[0]));
        console.log('First Customer age:', customersList[0].age, 'Age:', customersList[0].Age);
      }
      
      // Normalize field names to handle different case variations
      const normalizedCustomers = customersList.map(customer => ({
        ...customer,
        phoneNumber: customer.phoneNumber || customer.PhoneNumber || customer.phone || customer.Phone || null,
        age: customer.age !== undefined && customer.age !== null ? customer.age : (customer.Age !== undefined && customer.Age !== null ? customer.Age : null),
        imageUrl: customer.imageUrl || customer.image_url || customer.image || customer.ImageUrl || null
      }));
      
      setCustomers(normalizedCustomers);
    } catch (err) {
      console.error('Error fetching customers:', err);
      console.error('Error fetching customers:', err.message || 'Failed to load customers. Please try again.', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleAdd = () => {
    setIsAdding(true);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      passwordHash: '',
      phoneNumber: '',
      age: 25
    });
  };

  const handleEdit = (customer) => {
    setEditingId(customer.id);
    setFormData({
      firstName: customer.firstName || '',
      lastName: customer.lastName || '',
      email: customer.email || '',
      passwordHash: '', // Don't show password hash
      phoneNumber: customer.phoneNumber || '',
      age: customer.age || 25
    });
    setIsAdding(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) {
      return;
    }
    
    setDeleting(id);
    setError(null);
    setSuccess(null);
    
    try {
      console.log('Deleting customer with ID:', id);
      const token = localStorage.getItem('token');
      console.log('Token available:', !!token);
      console.log('Token preview:', token ? token.substring(0, 20) + '...' : 'No token');
      
      const response = await api.customer.deleteCustomer(id);
      console.log('Delete response:', response);
      console.log('Customer deleted successfully');
      setSuccess('Customer deleted successfully');
      await fetchCustomers(); // Refresh list
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error deleting customer:', err);
      console.error('Error details:', {
        message: err.message,
        status: err.status,
        details: err.details
      });
      const errorMsg = err.message || 'Failed to delete customer. Please try again.';
      console.error('Error deleting customer:', errorMsg, err);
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
    
    if (isAdding && !formData.passwordHash) {
      console.error('Validation error: Password hash is required when adding a new customer');
      return;
    }
    
    setSaving(true);
    setError(null);
    setSuccess(null);
    
    try {
      if (isAdding) {
        // AddCustomerCommandRequest includes: firstName, lastName, email, passwordHash, phoneNumber, age, imageUrl
        const addData = {
          firstName: formData.firstName || null,
          lastName: formData.lastName || null,
          email: formData.email || null,
          passwordHash: formData.passwordHash || null,
          phoneNumber: formData.phoneNumber || null,
          age: formData.age || null,
          imageUrl: formData.imageUrl || null
        };
        console.log('Adding new customer:', addData);
        await api.customer.addCustomer(addData);
        console.log('Customer added successfully');
        setSuccess('Customer added successfully');
        setIsAdding(false);
      } else if (editingId) {
        // UpdateCustomerCommandRequest includes: id, firstName, lastName, email, password, phoneNumber, age
        // Note: API expects "password" not "passwordHash"
        const updateData = {
          id: editingId,
          firstName: formData.firstName || null,
          lastName: formData.lastName || null,
          email: formData.email || null,
          phoneNumber: formData.phoneNumber || null,
          age: formData.age || null
        };
        
        // Only include password if it was provided (for password updates)
        // API expects "password" field, not "passwordHash"
        if (formData.passwordHash && formData.passwordHash.trim()) {
          updateData.password = formData.passwordHash;
        }
        
        console.log('Updating customer with data:', updateData);
        console.log('Token available:', !!localStorage.getItem('token'));
        
        const response = await api.customer.updateCustomer(updateData);
        console.log('Update response:', response);
        console.log('Customer updated successfully');
        setSuccess('Customer updated successfully');
        setEditingId(null);
      }
      
      await fetchCustomers(); // Refresh list
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        passwordHash: '',
        phoneNumber: '',
        age: 25
      });
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error saving customer:', err);
      const errorMsg = err.message || 'Failed to save customer. Please try again.';
      console.error('Error saving customer:', errorMsg, err);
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
      passwordHash: '',
      phoneNumber: '',
      age: 25
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-amber-950">Customers Management</h2>
          <p className="text-amber-700 mt-1">Manage your customer database</p>
          {success && (
            <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-700 font-medium">{success}</p>
            </div>
          )}
          {!loading && (
            <p className="text-sm text-amber-600 mt-1">
              {customers.length === 0 
                ? 'No customers found. Click "Add Customer" to create one.' 
                : `Total: ${customers.length} customer${customers.length !== 1 ? 's' : ''}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!isAdding && !editingId && (
            <>
              <button
                onClick={fetchCustomers}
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
                Add Customer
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
              {isAdding ? 'Add New Customer' : 'Edit Customer'}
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
                placeholder="customer@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="block text-amber-900 font-medium">{isAdding ? 'Password Hash *' : 'Password Hash (leave blank to keep current)'}</label>
              <input
                type="text"
                value={formData.passwordHash}
                onChange={(e) => setFormData({ ...formData, passwordHash: e.target.value })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="Password hash"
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
                onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 25 })}
                className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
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

      {/* Customers List */}
      <div className="bg-white border border-amber-200 rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-amber-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-amber-900 uppercase tracking-wider">Age</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-amber-900 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-amber-100">
              {loading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-amber-700">
                    No customers found. Add your first customer!
                  </td>
                </tr>
              ) : (
                customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-amber-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        {customer.imageUrl && (
                          <img
                            src={customer.imageUrl}
                            alt={`${customer.firstName} ${customer.lastName}`}
                            className="w-10 h-10 rounded-full object-cover"
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                        )}
                        <div>
                          <div className="text-base font-medium text-amber-950">
                            {customer.firstName} {customer.lastName}
                          </div>
                          <div className="text-xs text-amber-600">ID: {customer.id?.substring(0, 8)}...</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-base text-amber-900">
                          <Mail className="w-4 h-4" />
                          {customer.email}
                        </div>
                        {customer.phoneNumber && (
                          <div className="flex items-center gap-2 text-base text-amber-900">
                            <Phone className="w-4 h-4" />
                            {customer.phoneNumber}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-base text-amber-900">
                        <Calendar className="w-4 h-4 text-amber-600" />
                        {customer.age !== null && customer.age !== undefined 
                          ? `${customer.age} years old` 
                          : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('Edit button clicked for customer:', customer);
                            handleEdit(customer);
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
                            console.log('Delete button clicked for customer ID:', customer.id);
                            handleDelete(customer.id);
                          }}
                          disabled={deleting === customer.id}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Delete"
                        >
                          {deleting === customer.id ? (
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


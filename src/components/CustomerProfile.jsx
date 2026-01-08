import { useState, useEffect } from 'react';
import { User, Mail, Phone, Calendar, Edit2, Save, X, ArrowLeft, Lock } from 'lucide-react';
import api from '../api';

export function CustomerProfile({ user, onBack, onUpdateUser }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [oldPasswordHash, setOldPasswordHash] = useState(null); // Store old password hash
  const [age, setAge] = useState('');

  // Get customer ID from token
  const getCustomerId = () => {
    if (!user || !user.token) return null;
    try {
      const payload = JSON.parse(atob(user.token.split('.')[1]));
      return payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
        payload.nameid ||
        payload.sub;
    } catch (err) {
      console.error('Error parsing token:', err);
      return null;
    }
  };

  // Fetch customer profile
  const fetchProfile = async () => {
    const customerId = getCustomerId();
    if (!customerId) {
      setError('Unable to identify customer');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await api.customer.getCustomerById(customerId);
      // Handle response structure: { data: { id, firstName, lastName, email, phoneNumber, age } }
      const customerData = response?.data || response;
      
      if (customerData) {
        // Handle different possible field name variations
        const firstNameValue = customerData.firstName || customerData.first_name || '';
        const lastNameValue = customerData.lastName || customerData.last_name || '';
        const emailValue = customerData.email || customerData.Email || '';
        const phoneNumberValue = customerData.phoneNumber || customerData.phone_number || customerData.phone || '';
        const ageValue = customerData.age || '';
        
        // Log the raw data for debugging
        if (import.meta.env.DEV) {
          console.log('CustomerProfile - Raw API Response:', response);
          console.log('CustomerProfile - Extracted Customer Data:', customerData);
          console.log('CustomerProfile - Extracted Fields:', {
            firstName: firstNameValue,
            lastName: lastNameValue,
            email: emailValue,
            phoneNumber: phoneNumberValue,
            age: ageValue
          });
        }
        
        // Store old password hash if available (for preserving password when not changed)
        // Note: Password hash might not be available in response for security reasons
        const passwordHashValue = customerData.passwordHash || customerData.password_hash || customerData.password || null;
        
        setProfile(customerData);
        setFirstName(firstNameValue);
        setLastName(lastNameValue);
        setEmail(emailValue);
        setPhoneNumber(phoneNumberValue);
        setAge(ageValue);
        setOldPasswordHash(passwordHashValue);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const handleEdit = () => {
    setEditing(true);
    setError(null);
    setSuccess(null);
  };

  const handleCancel = () => {
    setEditing(false);
    // Reset form fields to original profile data
    if (profile) {
      // Handle different field name variations
      setFirstName(profile.firstName || profile.first_name || '');
      setLastName(profile.lastName || profile.last_name || '');
      setEmail(profile.email || profile.Email || '');
      setPhoneNumber(profile.phoneNumber || profile.phone_number || profile.phone || '');
      setAge(profile.age || '');
      setPassword(''); // Clear password field
    }
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    const customerId = getCustomerId();
    if (!customerId) {
      setError('Unable to identify customer');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Build update data object matching the UpdateCustomer request schema
      // Schema: { id, firstName, lastName, email, password, phoneNumber, age }
      const updateData = {
        id: customerId,
        firstName: firstName.trim() || profile?.firstName || profile?.first_name || null,
        lastName: lastName.trim() || profile?.lastName || profile?.last_name || null,
        email: email.trim() || profile?.email || profile?.Email || null,
        phoneNumber: phoneNumber.trim() || profile?.phoneNumber || profile?.phone_number || profile?.phone || null
      };

      // Handle age - can be a string from input or number from profile
      const ageValue = typeof age === 'string' && age.trim() 
        ? (parseInt(age) || null)
        : (typeof age === 'number' ? age : (profile?.age || null));
      
      if (ageValue !== null && !isNaN(ageValue)) {
        updateData.age = ageValue;
      } else if (profile?.age !== null && profile?.age !== undefined) {
        updateData.age = profile.age;
      }

      // Password handling: if new password is provided, use it; otherwise use old password hash
      // The backend expects the password field, so we always include it
      if (password && password.trim()) {
        // User is changing password - use new password (backend will hash it)
        updateData.password = password.trim();
      } else if (oldPasswordHash) {
        // User is NOT changing password - use old password hash
        // Note: This assumes the backend can accept the existing password hash
        // If backend only accepts plain password, we might need to fetch it differently
        updateData.password = oldPasswordHash;
      } else {
        // Fallback: Try to get password hash from profile if available
        // Most APIs don't return password hash, so this might be null
        const profilePasswordHash = profile?.passwordHash || profile?.password_hash || profile?.password || null;
        if (profilePasswordHash) {
          updateData.password = profilePasswordHash;
        }
        // If still no password, backend should handle null/empty gracefully
      }

      // Log the request to debug
      if (import.meta.env.DEV) {
        console.log('CustomerProfile - Update Request:', JSON.stringify(updateData, null, 2));
        console.log('CustomerProfile - Fields being sent:', Object.keys(updateData));
        console.log('CustomerProfile - Password handling:', {
          newPasswordProvided: !!(password && password.trim()),
          usingOldPassword: !!(password && password.trim()) ? false : !!updateData.password,
          oldPasswordHashAvailable: !!oldPasswordHash
        });
      }

      await api.customer.updateCustomer(updateData);
      
      setSuccess('Profile updated successfully!');
      setEditing(false);
      // Clear password field after successful update
      setPassword('');
      // Refresh profile data
      await fetchProfile();
      // Notify parent component of update if callback provided
      if (onUpdateUser) {
        // Optionally refresh user data in parent
        const updatedResponse = await api.customer.getCustomerById(customerId);
        const updatedCustomer = updatedResponse?.data || updatedResponse;
        if (updatedCustomer) {
          onUpdateUser({ ...user, ...updatedCustomer });
        }
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-amber-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-amber-900">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-amber-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2 text-amber-700 hover:bg-amber-100 rounded-md transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <h1 className="text-3xl font-bold text-amber-950">My Profile</h1>
            </div>
            {!editing && profile && (
              <button
                onClick={handleEdit}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            )}
          </div>

          {/* Error/Success Messages */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-700">{success}</p>
            </div>
          )}

          {/* Profile Card */}
          {profile && (
            <div className="bg-white rounded-lg shadow-md p-6">
              {!editing ? (
                // View Mode
                <div className="space-y-6">
                  <div className="flex items-center gap-6 pb-6 border-b border-amber-200">
                    <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center">
                      <User className="w-12 h-12 text-amber-700" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-amber-950">
                        {profile.firstName} {profile.lastName}
                      </h2>
                      <p className="text-amber-600 mt-1">Customer</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="flex items-start gap-3">
                      <Mail className="w-5 h-5 text-amber-700 mt-1" />
                      <div>
                        <p className="text-sm text-amber-600">Email</p>
                        <p className="text-amber-900 font-medium">
                          {profile.email || profile.Email || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="w-5 h-5 text-amber-700 mt-1" />
                      <div>
                        <p className="text-sm text-amber-600">Phone Number</p>
                        <p className="text-amber-900 font-medium">
                          {profile.phoneNumber || profile.phone_number || profile.phone || 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-5 h-5 text-amber-700 mt-1" />
                      <div>
                        <p className="text-sm text-amber-600">Age</p>
                        <p className="text-amber-900 font-medium">
                          {profile.age ? `${profile.age} years old` : 'Not provided'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <User className="w-5 h-5 text-amber-700 mt-1" />
                      <div>
                        <p className="text-sm text-amber-600">Full Name</p>
                        <p className="text-amber-900 font-medium">
                          {profile.firstName || profile.first_name || ''} {profile.lastName || profile.last_name || ''}
                          {!profile.firstName && !profile.lastName && !profile.first_name && !profile.last_name && 'Not provided'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                // Edit Mode
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-amber-950 mb-4">Edit Profile</h2>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="First Name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="Last Name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="Email"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="Phone Number"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2 flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password
                        <span className="text-xs text-amber-600 font-normal">(leave blank to keep current)</span>
                      </label>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="New password (optional)"
                      />
                      <p className="text-xs text-amber-600 mt-1">
                        Only fill this if you want to change your password
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        Age
                      </label>
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="Age"
                        min="1"
                        max="120"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-amber-200">
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="px-6 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      onClick={handleCancel}
                      disabled={saving}
                      className="px-6 py-2 border border-amber-300 text-amber-900 rounded-md hover:bg-amber-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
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

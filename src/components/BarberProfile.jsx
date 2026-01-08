import { useState, useEffect } from 'react';
import { User, Mail, Phone, Calendar, Edit2, Save, X, ArrowLeft, Image as ImageIcon, Lock } from 'lucide-react';
import api from '../api';

export function BarberProfile({ user, onBack, onUpdateUser }) {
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
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // Get barber ID from token
  const getBarberId = () => {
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

  // Fetch barber profile
  const fetchProfile = async () => {
    const barberId = getBarberId();
    if (!barberId) {
      setError('Unable to identify barber');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await api.barber.getBarberById(barberId);
      const barberData = response?.data || response;
      
      if (barberData) {
        // Handle different possible field name variations
        const firstNameValue = barberData.firstName || barberData.first_name || '';
        const lastNameValue = barberData.lastName || barberData.last_name || '';
        const emailValue = barberData.email || '';
        const phoneNumberValue = barberData.phoneNumber || barberData.phone_number || barberData.phone || '';
        const ageValue = barberData.age || '';
        const descriptionValue = barberData.description || '';
        const imageUrlValue = barberData.imageUrl || barberData.image_url || barberData.image || '';
        const passwordHashValue = barberData.passwordHash || barberData.password_hash || barberData.password || null;
        
        // Log the raw data for debugging
        if (import.meta.env.DEV) {
          console.log('BarberProfile - Raw API Response:', barberData);
          console.log('BarberProfile - Extracted Fields:', {
            firstName: firstNameValue,
            lastName: lastNameValue,
            email: emailValue,
            phoneNumber: phoneNumberValue,
            age: ageValue,
            description: descriptionValue,
            imageUrl: imageUrlValue
          });
        }
        
        setProfile(barberData);
        setFirstName(firstNameValue);
        setLastName(lastNameValue);
        setEmail(emailValue);
        setPhoneNumber(phoneNumberValue);
        setAge(ageValue);
        setDescription(descriptionValue);
        setImageUrl(imageUrlValue);
        // Store old password hash if available (for preserving password when not changed)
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
      setDescription(profile.description || profile.Description || '');
      setImageUrl(profile.imageUrl || profile.image_url || profile.image || '');
      setPassword(''); // Clear password field
    }
    setError(null);
    setSuccess(null);
  };

  const handleSave = async () => {
    const barberId = getBarberId();
    if (!barberId) {
      setError('Unable to identify barber');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Build update data object matching the UpdateBarber request schema
      // Schema: { id, firstName, lastName, email, phoneNumber, password, age, imageUrl, description }
      const updateData = {
        id: barberId,
        firstName: firstName.trim() || profile?.firstName || null,
        lastName: lastName.trim() || profile?.lastName || null,
        email: email.trim() || profile?.email || null,
        phoneNumber: phoneNumber.trim() || profile?.phoneNumber || null,
        age: age && age.trim() ? (parseInt(age) || profile?.age || null) : (profile?.age || null),
        description: description.trim() || profile?.description || null,
        imageUrl: imageUrl.trim() || profile?.imageUrl || null
      };

      // Password handling: if new password is provided, use it; otherwise keep old password
      // Since the backend expects a password field and will hash it, we need to handle this carefully
      // Option 1: If password is provided, use it (backend will hash it)
      // Option 2: If password is NOT provided, we'll include the password field but backend should preserve existing
      // However, the backend UpdateBarberCommandHandler tries to hash null, so we need to handle this
      
      // If user provided a new password, use it
      if (password && password.trim()) {
        updateData.password = password.trim();
      } else {
        // Password not changed - backend should preserve existing password
        // We'll include password field with the existing password hash if available
        // If backend returns password hash in profile, use it; otherwise let backend handle it
        if (oldPasswordHash) {
          // Use old password hash (backend might need to check if it's already hashed)
          updateData.password = oldPasswordHash;
        } else {
          // Try to get password hash from current profile
          const currentPasswordHash = profile?.passwordHash || profile?.password || null;
          if (currentPasswordHash) {
            updateData.password = currentPasswordHash;
          } else {
            // If we don't have the old password hash, we'll send empty string
            // Backend should ideally check if password is null/empty and skip updating it
            // But since backend tries to hash null, we might need to send a placeholder
            // For now, we'll omit it and let the backend handle it
            // TODO: Backend should be fixed to not hash password if field is null/empty
            updateData.password = ''; // Empty string - backend should preserve existing
          }
        }
      }

      // Log the request to debug
      if (import.meta.env.DEV) {
        console.log('BarberProfile - Update Request:', JSON.stringify(updateData, null, 2));
        console.log('BarberProfile - Fields being sent:', Object.keys(updateData));
        console.log('BarberProfile - Password handling:', {
          newPasswordProvided: !!(password && password.trim()),
          usingOldPassword: !!(password && password.trim()) ? false : !!updateData.password,
          oldPasswordHashAvailable: !!oldPasswordHash
        });
      }

      await api.barber.updateBarber(updateData);
      
      setSuccess('Profile updated successfully!');
      setEditing(false);
      // Clear password field after successful update
      setPassword('');
      // Refresh profile data
      await fetchProfile();
      // Notify parent component of update if callback provided
      if (onUpdateUser) {
        // Optionally refresh user data in parent
        const updatedResponse = await api.barber.getBarberById(barberId);
        const updatedBarber = updatedResponse?.data || updatedResponse;
        if (updatedBarber) {
          onUpdateUser({ ...user, ...updatedBarber });
        }
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const defaultImage = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop';
  const profileImage = profile?.imageUrl && profile.imageUrl !== 'null' && profile.imageUrl !== 'undefined' 
    ? profile.imageUrl 
    : defaultImage;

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
                    <div className="relative">
                      <img
                        src={profileImage}
                        alt={`${profile.firstName} ${profile.lastName}`}
                        className="w-24 h-24 rounded-full object-cover border-4 border-amber-200"
                        onError={(e) => {
                          e.target.src = defaultImage;
                        }}
                      />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-amber-950">
                        {profile.firstName} {profile.lastName}
                      </h2>
                      <p className="text-amber-600 mt-1">Barber</p>
                      {profile.rating && (
                        <p className="text-amber-700 mt-1">Rating: {profile.rating} ⭐</p>
                      )}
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
                          {profile.phoneNumber || profile.phone_number || profile.phone || profile.PhoneNumber || 'Not provided'}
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

                  <div className="pt-6 border-t border-amber-200">
                    <p className="text-sm text-amber-600 mb-2">Description</p>
                    <p className="text-amber-900">
                      {profile.description || profile.Description || 'Not provided'}
                    </p>
                  </div>

                  {profile.imageUrl && (
                    <div className="pt-6 border-t border-amber-200">
                      <p className="text-sm text-amber-600 mb-2">Image URL</p>
                      <p className="text-amber-900 text-sm break-all">
                        {profile.imageUrl || profile.image_url || profile.image || profile.ImageUrl || 'Not provided'}
                      </p>
                    </div>
                  )}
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

                    <div>
                      <label className="block text-sm font-medium text-amber-900 mb-2">
                        Image URL
                      </label>
                      <input
                        type="url"
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                        placeholder="Image URL"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-amber-900 mb-2">
                      Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500"
                      placeholder="Tell customers about yourself..."
                    />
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

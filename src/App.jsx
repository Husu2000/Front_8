import { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ServicesSection } from './components/ServicesSection';
import { StaffSection } from './components/StaffSection';
import { ReviewsSection } from './components/ReviewsSection';
import { BookingDialog } from './components/BookingDialog';
import { FavoritesPanel } from './components/FavoritesPanel';
import { CustomerAppointmentsPanel } from './components/CustomerAppointmentsPanel';
import { CustomerProfile } from './components/CustomerProfile';
import { BarberProfile } from './components/BarberProfile';
import { Login } from './components/Login';
import { AdminPanel } from './components/AdminPanel';
import { BarberPanel } from './components/BarberPanel';
import api from './api';
import { ROLES, normalizeRole, isAdmin, isBarber, extractRoleFromToken } from './utils/roleHelper';

export default function App() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showAppointments, setShowAppointments] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const handleBookNow = (serviceId, barberId) => {
    if (serviceId) {
      setSelectedService(serviceId);
    }
    if (barberId) {
      setSelectedBarber(barberId);
    }
    setIsBookingOpen(true);
  };

  const toggleFavorite = (id, type) => {
    setFavorites(prev => {
      const exists = prev.find(fav => fav.id === id && fav.type === type);
      if (exists) {
        return prev.filter(fav => !(fav.id === id && fav.type === type));
      }
      return [...prev, { id, type }];
    });
  };

  const isFavorite = (id, type) => {
    return favorites.some(fav => fav.id === id && fav.type === type);
  };

  const handleLogin = (userData) => {
    setUser(userData);
    // Token is already set in Login component, but ensure it's stored
    if (userData.token) {
      localStorage.setItem('token', userData.token);
      api.setToken(userData.token);
    }
  };

  const handleRegister = async (registerData) => {
    try {
      // Parse name into firstName and lastName
      const nameParts = registerData.name.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      // Call register API
      const response = await api.auth.register({
        firstName: firstName,
        lastName: lastName,
        email: registerData.email.trim(),
        password: registerData.password,
        phoneNumber: '', // Optional - can be added to form later
        userType: 3 // 3 = Customer (1=Admin, 2=Barber, 3=Customer)
      });

      // If registration successful, automatically log in
      if (response) {
        // Try to login with the new credentials
        try {
          const loginResponse = await api.auth.login({
            email: registerData.email.trim(),
            password: registerData.password
          });

          let responseData = loginResponse?.data || loginResponse;
          let token = responseData?.Token || responseData?.token;
          let userRole = ROLES.CUSTOMER;
          let userEmail = registerData.email.trim();

          if (token) {
            api.setToken(token);
            localStorage.setItem('token', token);

            const roleFromToken = extractRoleFromToken(token);
            if (roleFromToken) userRole = normalizeRole(roleFromToken);

            try {
              const payload = JSON.parse(atob(token.split('.')[1]));
              userEmail =
                payload.email ||
                payload.Email ||
                payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
                userEmail;
            } catch { }

            setUser({ email: userEmail, role: userRole, token });
          }
        } catch (loginErr) {
          // Registration successful but auto-login failed - user can manually login
          console.warn('Registration successful but auto-login failed:', loginErr);
          throw new Error('Registration successful! Please log in with your credentials.');
        }
      }
    } catch (err) {
      console.error('Registration error:', err);
      throw err;
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('token');
    api.clearToken();
  };

  // Restore user session from token on app load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.setToken(token);
      
      // Extract user information from token
      try {
        let userRole = ROLES.CUSTOMER;
        let userEmail = '';
        
        const roleFromToken = extractRoleFromToken(token);
        if (roleFromToken) {
          userRole = normalizeRole(roleFromToken);
        }
        
        // Extract email from token payload
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          userEmail =
            payload.email ||
            payload.Email ||
            payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
            '';
        } catch (e) {
          console.warn('Could not extract email from token:', e);
        }
        
        // Restore user state if we have at least a role
        if (userRole) {
          setUser({ 
            email: userEmail, 
            role: userRole, 
            token 
          });
        }
      } catch (error) {
        console.error('Error restoring user session:', error);
        // If token is invalid, clear it
        localStorage.removeItem('token');
        api.clearToken();
      }
    }
    setIsLoading(false);
  }, []);

  const handleBackToSite = () => {
    setUser(null);
  };

  // Show loading state while checking for stored token
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-amber-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-stone-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Login View - if not logged in
  if (!user) {
    return <Login onLogin={handleLogin} onRegister={handleRegister} />;
  }

  // Normalize role to handle any variations
  const normalizedRole = normalizeRole(user.role);
  
  // Debug: Log user role for troubleshooting
  console.log('Current user role (raw):', user.role);
  console.log('Normalized role:', normalizedRole);
  console.log('Is Admin?', isAdmin(user.role));
  console.log('Is Barber?', isBarber(user.role));

  // Admin Panel View
  if (isAdmin(user.role)) {
    console.log('Rendering Admin Panel');
    return (
      <AdminPanel 
        onLogout={handleLogout}
        onBackToSite={handleBackToSite}
      />
    );
  }

  // Barber Panel View
  if (isBarber(user.role)) {
    console.log('Rendering Barber Panel');
    
    // Show profile if requested
    if (showProfile) {
      return (
        <BarberProfile
          user={user}
          onBack={() => setShowProfile(false)}
          onLogout={handleLogout}
        />
      );
    }
    
    return (
      <BarberPanel 
        onLogout={handleLogout}
        onBackToSite={handleBackToSite}
        onShowProfile={() => setShowProfile(true)}
        user={user}
      />
    );
  }
  
  // Customer View - Main Site (default fallback)
  console.log('Rendering Customer View (default)');

  // Show profile if requested
  if (showProfile) {
    return (
      <CustomerProfile
        user={user}
        onBack={() => setShowProfile(false)}
        onLogout={handleLogout}
      />
    );
  }

  // Customer View - Main Site (default fallback)
  return (
    <div className="min-h-screen bg-amber-50">
      <Header 
        onBookNow={() => handleBookNow()} 
        onToggleFavorites={() => setShowFavorites(!showFavorites)}
        favoritesCount={favorites.length}
        onLogout={handleLogout}
        onShowAppointments={() => setShowAppointments(true)}
        onShowProfile={() => setShowProfile(true)}
        user={user}
      />
      <HeroSection onBookNow={() => handleBookNow()} />
      <ServicesSection 
        onBookService={handleBookNow} 
        toggleFavorite={toggleFavorite}
        isFavorite={isFavorite}
      />
      <StaffSection 
        onBookBarber={handleBookNow}
        toggleFavorite={toggleFavorite}
        isFavorite={isFavorite}
        user={user}
      />
      <ReviewsSection />
      
      <BookingDialog 
        open={isBookingOpen} 
        onOpenChange={setIsBookingOpen}
        selectedServiceId={selectedService}
        selectedBarberId={selectedBarber}
        user={user}
      />

      <FavoritesPanel 
        show={showFavorites}
        onClose={() => setShowFavorites(false)}
        favorites={favorites}
        onBook={handleBookNow}
        toggleFavorite={toggleFavorite}
      />

      <CustomerAppointmentsPanel 
        show={showAppointments}
        onClose={() => setShowAppointments(false)}
        user={user}
      />
    </div>
  );
}

import { MapPin, Phone, Clock, Heart, LogOut, Calendar, User } from 'lucide-react';

export function Header({ onBookNow, onToggleFavorites, favoritesCount, onLogout, onShowAppointments, onShowProfile, user }) {
  return (
    <header className="border-b border-amber-200 sticky top-0 bg-white z-50 shadow-sm">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl text-amber-900">TrioCut Barber Shop</h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-amber-700">
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>Baku</span>
                </div>
                <div className="flex items-center gap-1">
                  <Phone className="w-4 h-4" />
                  <span>( +994 ) 51-595-97-57</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>9:00 AM - 7:00 PM</span>
                </div>
              </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={onToggleFavorites} 
              className="relative px-4 py-2 border border-amber-600 text-amber-900 hover:bg-amber-50 rounded-md transition-colors"
            >
              <Heart className="w-5 h-5" />
              {favoritesCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-amber-600 hover:bg-amber-700 h-5 w-5 flex items-center justify-center p-0 rounded-full text-white text-xs">
                  {favoritesCount}
                </span>
              )}
            </button>
            {user && onShowAppointments && (
              <button 
                onClick={onShowAppointments} 
                className="px-4 py-2 border border-amber-600 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
                title="View My Appointments"
              >
                <Calendar className="w-5 h-5" />
                <span>My Appointments</span>
              </button>
            )}
            {user && onShowProfile && (
              <button 
                onClick={onShowProfile} 
                className="px-4 py-2 border border-amber-600 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
                title="View My Profile"
              >
                <User className="w-5 h-5" />
                <span>Profile</span>
              </button>
            )}
            <button onClick={onBookNow} className="px-6 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors">
              Book Appointment
            </button>
            {onLogout && (
              <button 
                onClick={onLogout} 
                className="group px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 font-medium"
                title="Logout"
              >
                <LogOut className="w-4 h-4 transition-transform group-hover:rotate-12" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

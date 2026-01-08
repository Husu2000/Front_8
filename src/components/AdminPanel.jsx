import { useState } from 'react';
import { Users, Scissors, LogOut, Home, Sparkles, MessageSquare, DollarSign } from 'lucide-react';
import { AdminBarbers } from './AdminBarbers';
import { AdminCustomers } from './AdminCustomers';
import { AdminServices } from './AdminServices';
import { AdminReviews } from './AdminReviews';
import { AdminIncome } from './AdminIncome';

export function AdminPanel({ onLogout, onBackToSite }) {
  const [activeTab, setActiveTab] = useState('barbers');

  return (
    <div className="min-h-screen bg-amber-50">
      {/* Header */}
      <header className="bg-white border-b border-amber-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-amber-950">Admin Panel</h1>
              <p className="text-sm text-amber-700">TrioCut Barber Shop Management</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={onBackToSite}
                className="px-4 py-2 border border-amber-300 text-amber-900 hover:bg-amber-50 rounded-md transition-colors flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                Back to Site
              </button>
              <button
                onClick={onLogout}
                className="group px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-lg transition-all duration-200 flex items-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 font-medium"
              >
                <LogOut className="w-4 h-4 transition-transform group-hover:rotate-12" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b border-amber-200">
        <div className="container mx-auto px-4">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('barbers')}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'barbers'
                ? 'border-amber-700 text-amber-950'
                : 'border-transparent text-amber-700 hover:text-amber-950'
                }`}
            >
              <div className="flex items-center gap-2">
                <Scissors className="w-5 h-5" />
                <span>Barbers</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'customers'
                ? 'border-amber-700 text-amber-950'
                : 'border-transparent text-amber-700 hover:text-amber-950'
                }`}
            >
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                <span>Customers</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'services'
                ? 'border-amber-700 text-amber-950'
                : 'border-transparent text-amber-700 hover:text-amber-950'
                }`}
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span>Services</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'reviews'
                ? 'border-amber-700 text-amber-950'
                : 'border-transparent text-amber-700 hover:text-amber-950'
                }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <span>Reviews</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('income')}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'income'
                ? 'border-amber-700 text-amber-950'
                : 'border-transparent text-amber-700 hover:text-amber-950'
                }`}
            >
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                <span>Income</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        {activeTab === 'barbers' && <AdminBarbers />}
        {activeTab === 'customers' && <AdminCustomers />}
        {activeTab === 'services' && <AdminServices />}
        {activeTab === 'reviews' && <AdminReviews />}
        {activeTab === 'income' && <AdminIncome />}
      </div>
    </div>
  );
}


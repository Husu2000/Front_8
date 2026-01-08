import { Star, Award, Users, Clock } from 'lucide-react';

export function HeroSection({ onBookNow }) {
  const stats = [
    { icon: Users, label: 'Happy Clients', value: '2500+' },
    { icon: Award, label: 'Years Experience', value: '15+' },
    { icon: Clock, label: 'Open Daily', value: '9AM-7PM' }
  ];

  return (
    <div className="bg-gradient-to-br from-amber-100 to-amber-50 py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-5 h-5 fill-amber-500 text-amber-500" />
                ))}
              </div>
              <span className="text-sm text-amber-900">4.9 (287 reviews)</span>
            </div>
            <h2 className="text-4xl mb-4 text-amber-950">Premium Grooming Experience</h2>
            <p className="text-amber-800 mb-6">
              Experience the finest in men&apos;s grooming with our expert barbers. From classic cuts to modern styles, we deliver precision and style every time.
            </p>
            
            <div className="grid grid-cols-3 gap-4 mb-6">
              {stats.map((stat, index) => (
                <div key={index} className="text-center bg-white/60 backdrop-blur-sm rounded-lg p-3">
                  <stat.icon className="w-6 h-6 mx-auto mb-2 text-amber-700" />
                  <div className="text-xl text-amber-900">{stat.value}</div>
                  <div className="text-xs text-amber-700">{stat.label}</div>
                </div>
              ))}
            </div>

            <button onClick={onBookNow} className="px-6 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors">
              Book Your Appointment
            </button>
          </div>
          <div className="relative h-96 rounded-lg overflow-hidden shadow-xl">
            <img 
              src="https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&h=600&fit=crop"
              alt="Barber shop interior"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

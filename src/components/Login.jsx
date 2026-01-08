import { useState } from 'react';
import { Lock, Mail, Loader2, User } from 'lucide-react';
import api from '../api';
import { ROLES, normalizeRole, extractRoleFromToken } from '../utils/roleHelper';

export function Login({ onLogin, onRegister }) {
  const [activeTab, setActiveTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    repeatPassword: ''
  });
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  /* ===================== LOGIN ===================== */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !password) {
        console.error('Login error: Please enter both email and password.');
        setLoading(false);
        return;
      }

      const response = await api.auth.login({
        email: trimmedEmail,
        password
      });

      let responseData = response?.data || response;
      let token = responseData?.Token || responseData?.token;
      let userRole = ROLES.CUSTOMER;
      let userEmail = trimmedEmail;

      if (token) {
        api.setToken(token);
        localStorage.setItem('token', token);

        const roleFromToken = extractRoleFromToken(token);
        if (roleFromToken) userRole = normalizeRole(roleFromToken);

        // Check response body first (as user added it there), then token, then input
        userEmail = responseData?.email || responseData?.Email || userEmail;

        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          // Only override if not found in response body
          if (!responseData?.email && !responseData?.Email) {
            userEmail =
              payload.email ||
              payload.Email ||
              payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ||
              userEmail;
          }
        } catch { }
      }

      onLogin({ email: userEmail, role: userRole, token });
    } catch (err) {
      console.error('Login error:', err.message || 'Login failed.', err);
    } finally {
      setLoading(false);
    }
  };

  /* ===================== REGISTER ===================== */
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError('');

    if (!registerData.name || !registerData.email || !registerData.password || !registerData.repeatPassword) {
      console.error('Registration error: Please fill in all required fields.');
      return;
    }

    if (registerData.password !== registerData.repeatPassword) {
      console.error('Registration error: Passwords do not match.');
      return;
    }

    if (!agreeToTerms) {
      console.error('Registration error: Please agree to the terms.');
      return;
    }

    setRegisterLoading(true);
    try {
      await onRegister(registerData);
      setActiveTab('login');
      setRegisterData({ name: '', email: '', password: '', repeatPassword: '' });
    } catch (err) {
      console.error('Registration error:', err.message || 'Registration failed.', err);
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleRegisterInputChange = (field, value) =>
    setRegisterData((p) => ({ ...p, [field]: value }));

  /* ===================== UI CLASSES ===================== */
  const labelCls = 'block text-amber-900 font-medium mb-2';

  const fieldWrap = 'flex items-center gap-3'; // <-- əsas fərq budur (relative yox)
  const iconWrap =
    'w-12 h-12 rounded-xl border-2 border-stone-200 bg-stone-50 flex items-center justify-center shrink-0';
  const iconCls = 'w-5 h-5 text-stone-400';

  const inputCls =
    'w-full px-3 py-2 border border-amber-300 rounded-md bg-white text-amber-900 ' +
    'focus:outline-none focus:ring-2 focus:ring-amber-500';

  const alertCls = 'bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm';

  const btnCls =
    'w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold' +
    'shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2';

  return (
    <section className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-amber-50 via-amber-100 to-amber-50">
      <div className="w-full max-w-md bg-amber-100/90 backdrop-blur-sm rounded-3xl shadow-2xl p-8">

        {/* Tabs */}
        <div className="flex mb-8 gap-3">
          {['login', 'register'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setActiveTab(t);
                setError('');
                setRegisterError('');
              }}
              className={`flex-1 py-2 px-6 border rounded-md font-semibold text-sm transition ${activeTab === t
                  ? 'border-amber-700 bg-amber-700 text-white hover:bg-amber-800'
                  : 'border-amber-700 text-amber-700 hover:bg-amber-50'
                }`}
            >
              {t === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-amber-100 flex items-center justify-center">
            <Lock className="w-7 h-7 text-amber-600" />
          </div>
          <h1 className="text-3xl font-bold text-stone-900">
            {activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
          </h1>
        </div>

        {/* LOGIN */}
        {activeTab === 'login' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className={labelCls}>Email</label>
              <input
                type="email"
                className={inputCls}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
              />
            </div>

            <div className="space-y-2">
              <label className={labelCls}>Password</label>
              <input
                type="password"
                className={inputCls}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>


            <button className="w-full px-6 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" disabled={loading}>
              {loading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Sign In'}
            </button>
          </form>
        )}

        {/* REGISTER */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-6">
            {[
              ['Full Name', 'name', 'text', 'Enter your full name'],
              ['Email', 'email', 'email', 'Enter your email'],
              ['Password', 'password', 'password', 'Enter your password'],
              ['Confirm Password', 'repeatPassword', 'password', 'Confirm your password']
            ].map(([label, field, type, placeholder]) => (
              <div key={field} className="space-y-2">
                <label className={labelCls}>{label}</label>
                <input
                  type={type}
                  className={inputCls}
                  value={registerData[field]}
                  onChange={(e) => handleRegisterInputChange(field, e.target.value)}
                  placeholder={placeholder}
                />
              </div>
            ))}

            <div className="flex gap-2 items-start text-sm">
              <input type="checkbox" checked={agreeToTerms} onChange={(e) => setAgreeToTerms(e.target.checked)} />
              <span>I agree to the terms</span>
            </div>


            <button className="w-full px-6 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2" disabled={registerLoading}>
              {registerLoading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Create Account'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

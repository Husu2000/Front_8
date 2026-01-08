import { useState, useEffect } from 'react';
import { DollarSign, Calendar, TrendingUp, Loader2, RefreshCw } from 'lucide-react';
import api from '../api';

export function AdminIncome() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [stats, setStats] = useState({
        daily: { amount: 0, count: 0 },
        weekly: { amount: 0, count: 0 },
        monthly: { amount: 0, count: 0 }
    });

    const calculateStats = (appointments) => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        // Start of week (Sunday)
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay());

        // Start of month
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

        let daily = { amount: 0, count: 0 };
        let weekly = { amount: 0, count: 0 };
        let monthly = { amount: 0, count: 0 };

        appointments.forEach(appt => {
            // Check if status is Confirmed (1)
            // Note: API might return status as number or string, so use loose equality or parse
            if (appt.status != 1) return;

            const apptDate = new Date(appt.appointmentDate || apt.date);

            // Allow appointments from earlier today to count (expired means past time)
            // But usually "expired and confirmed" matches the user request.
            // If the user means "completed", that's usually past confirmed appointments.
            if (apptDate > now) return; // Skip future appointments

            // Extract price - Prioritize ServicePrice as requested
            const price = appt.ServicePrice || appt.servicePrice || appt.price || (appt.service && appt.service.price) || 0;

            // Daily (Matches today's date string)
            if (apptDate.toDateString() === today.toDateString()) {
                daily.amount += price;
                daily.count++;
            }

            // Weekly (>= Start of Week)
            if (apptDate >= startOfWeek) {
                weekly.amount += price;
                weekly.count++;
            }

            // Monthly (>= Start of Month)
            if (apptDate >= startOfMonth) {
                monthly.amount += price;
                monthly.count++;
            }
        });

        // Format to 2 decimal places
        /*
        daily.amount = parseFloat(daily.amount.toFixed(2));
        weekly.amount = parseFloat(weekly.amount.toFixed(2));
        monthly.amount = parseFloat(monthly.amount.toFixed(2));
        */

        setStats({ daily, weekly, monthly });
    };

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            // Fetch all appointments (large size to get everything for calcs)
            // Limitations: If there are thousands, this might need backend aggregation.
            // For now, fetching page 1 with 1000 items as per architecture.
            const response = await api.appointment.getAllAppointments({ Page: 1, Size: 1000 });

            let appointmentsList = [];
            if (Array.isArray(response)) {
                appointmentsList = response;
            } else if (response?.data) {
                appointmentsList = Array.isArray(response.data) ? response.data : (response.data?.items || []);
            } else if (response?.items) {
                appointmentsList = response.items;
            } else if (response?.result) {
                appointmentsList = Array.isArray(response.result) ? response.result : (response.result?.items || []);
            }

            calculateStats(appointmentsList);
        } catch (err) {
            console.error('Error fetching appointments for income:', err);
            setError('Failed to load income data.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const IncomeCard = ({ title, amount, count, icon: Icon, colorClass }) => (
        <div className="bg-white rounded-xl shadow-md p-6 border border-stone-100 flex items-center justify-between">
            <div>
                <p className="text-stone-500 font-medium mb-1">{title}</p>
                <h3 className="text-3xl font-bold text-stone-800">${amount.toLocaleString()}</h3>
                <p className="text-sm text-stone-400 mt-2">{count} appointments</p>
            </div>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${colorClass}`}>
                <Icon className="w-8 h-8 text-white" />
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-stone-800">Income Overview</h2>
                <button
                    onClick={fetchData}
                    className="p-2 text-amber-600 hover:bg-amber-50 rounded-full transition-colors"
                    title="Refresh Data"
                >
                    <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {error && (
                <div className="bg-red-50 text-red-700 p-4 rounded-lg border border-red-200">
                    {error}
                </div>
            )}

            {loading && !stats.daily.amount ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <IncomeCard
                        title="Daily Income"
                        amount={stats.daily.amount}
                        count={stats.daily.count}
                        icon={DollarSign}
                        colorClass="bg-green-500"
                    />
                    <IncomeCard
                        title="Weekly Income"
                        amount={stats.weekly.amount}
                        count={stats.weekly.count}
                        icon={Calendar}
                        colorClass="bg-blue-500"
                    />
                    <IncomeCard
                        title="Monthly Income"
                        amount={stats.monthly.amount}
                        count={stats.monthly.count}
                        icon={TrendingUp}
                        colorClass="bg-purple-500"
                    />
                </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
                <p><strong>Note:</strong> Income is calculated based on <strong>Expired</strong> (past) appointments that are marked as <strong>Confirmed</strong>.</p>
            </div>
        </div>
    );
}

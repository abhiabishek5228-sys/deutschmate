import { useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Receipt,
  TrendingUp,
  User,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { UserProfile } from '../lib/firestoreService';

interface TutorBooking {
  id: string;
  studentName: string;
  serviceType: string;
  grossAmountCents: number;
  platformFeeCents: number;
  netAmountCents: number;
  status: 'upcoming' | 'pending' | 'completed' | 'cancelled';
  sessionTimeLabel: string;
}

interface TutorPayout {
  id: string;
  amountCents: number;
  method: string;
  status: 'pending' | 'cleared' | 'paid_out';
  requestedAtLabel: string;
}

interface TutorDashboardViewProps {
  profile: UserProfile;
  onSignOut: () => void;
}

export function TutorDashboardView({ profile, onSignOut }: TutorDashboardViewProps) {
  const [isAcceptingStudents, setIsAcceptingStudents] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'payouts'>('dashboard');

  const [bookings, setBookings] = useState<TutorBooking[]>([
    {
      id: 'tb_1',
      studentName: 'Anjana Student',
      serviceType: '1-on-1 Speaking Practice Session',
      grossAmountCents: 3000,
      platformFeeCents: 450,
      netAmountCents: 2550,
      status: 'upcoming',
      sessionTimeLabel: 'Today, 19:30 CET',
    },
    {
      id: 'tb_2',
      studentName: 'Rahul V.',
      serviceType: 'Async Writing & Exam Review',
      grossAmountCents: 2500,
      platformFeeCents: 375,
      netAmountCents: 2125,
      status: 'pending',
      sessionTimeLabel: 'Due Tomorrow',
    },
    {
      id: 'tb_3',
      studentName: 'Priya M.',
      serviceType: '1-on-1 Doubt Clearing',
      grossAmountCents: 2000,
      platformFeeCents: 300,
      netAmountCents: 1700,
      status: 'completed',
      sessionTimeLabel: 'Yesterday, 15:00 CET',
    },
  ]);

  const [payouts, setPayouts] = useState<TutorPayout[]>([
    {
      id: 'tp_101',
      amountCents: 12500,
      method: 'Bank Transfer (SEPA)',
      status: 'paid_out',
      requestedAtLabel: '3 days ago',
    },
    {
      id: 'tp_102',
      amountCents: 4250,
      method: 'PayPal',
      status: 'cleared',
      requestedAtLabel: 'Yesterday',
    },
  ]);

  const [availableCents, setAvailableCents] = useState(18750); // $187.50
  const [selectedMethod, setSelectedMethod] = useState<'bank_transfer' | 'paypal' | 'upi'>('bank_transfer');
  const [accountInput, setAccountInput] = useState('DE89 3704 0044 0532 0130 00');
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const pendingClearanceCents = 4750;
  const monthlyGrossCents = 32000;

  const handleUpdateBooking = (id: string, newStatus: 'upcoming' | 'completed' | 'cancelled') => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: newStatus } : b)),
    );
  };

  const handleRequestPayout = () => {
    setPayoutError(null);
    setPayoutNotice(null);
    if (availableCents < 1000) {
      setPayoutError('Minimum payout threshold is $10.00 (1000 cents).');
      return;
    }
    const newPayout: TutorPayout = {
      id: `tp_${Date.now()}`,
      amountCents: availableCents,
      method: selectedMethod === 'paypal' ? 'PayPal' : selectedMethod === 'upi' ? 'UPI' : 'Bank Transfer (SEPA)',
      status: 'pending',
      requestedAtLabel: 'Just now',
    };
    setPayouts([newPayout, ...payouts]);
    setAvailableCents(0);
    setPayoutNotice('Withdrawal request submitted! Funds will be cleared within 24–48 hours.');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-[#39393A] bg-white dark:bg-[#1E1F20] rounded-3xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl brand-gradient text-white flex items-center justify-center font-bold shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold text-[#1F1F1F] dark:text-white flex items-center gap-2 flex-wrap">
              <span className="truncate">{profile.name}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-[#6DD58C]">
                B2+ Verified Tutor
              </span>
            </div>
            <div className="text-xs text-[#5F6368] dark:text-[#9AA0A6] truncate">
              DeutschMate Tutor Portal · {profile.level}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#F1F3F4] dark:bg-[#131314]">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#9AA0A6]'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payouts')}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                activeTab === 'payouts'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#5F6368] dark:text-[#9AA0A6]'
              }`}
            >
              Earnings &amp; Payouts
            </button>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[38px] py-1.5 px-3.5 rounded-full border border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#E3E3E3] text-xs font-bold hover:bg-slate-100 dark:hover:bg-[#282A2C] whitespace-nowrap"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Tutor Verification & Status Card */}
        <div className="border border-[#2563EB]/30 brand-gradient-soft rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#7DD3FC]">
              <Award className="w-3.5 h-3.5 shrink-0" />
              Verified German Tutor (B2, C1, C2 Level Qualified)
            </div>
            <h2 className="text-xl font-extrabold text-[#1F1F1F] dark:text-white">
              Tutor Console &amp; Student Sessions
            </h2>
            <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
              Keep your profile online to accept 1-on-1 doubt sessions and async Goethe/telc exam writing reviews.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white dark:bg-[#1E1F20] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#39393A] shadow-xs">
            <span className="text-xs font-bold text-[#1F1F1F] dark:text-white">
              {isAcceptingStudents ? 'Online · Accepting' : 'Offline · Paused'}
            </span>
            <input
              type="checkbox"
              checked={isAcceptingStudents}
              onChange={(e) => setIsAcceptingStudents(e.target.checked)}
              className="accent-emerald-600 w-4 h-4 cursor-pointer"
            />
          </div>
        </div>

        {/* Metrics Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-[#1E1F20] border border-emerald-500/40 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
              <span className="text-xs font-bold">Available Balance</span>
              <Wallet className="w-4 h-4" />
            </div>
            <div className="text-2xl font-extrabold text-[#1F1F1F] dark:text-white tracking-tight">
              ${(availableCents / 100).toFixed(2)}
            </div>
            <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Ready for immediate payout withdrawal
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E1F20] border border-amber-500/40 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
              <span className="text-xs font-bold">Pending Clearance</span>
              <Clock className="w-4 h-4" />
            </div>
            <div className="text-2xl font-extrabold text-[#1F1F1F] dark:text-white tracking-tight">
              ${(pendingClearanceCents / 100).toFixed(2)}
            </div>
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              From upcoming and active sessions
            </div>
          </div>

          <div className="bg-white dark:bg-[#1E1F20] border border-[#2563EB]/40 rounded-2xl p-5 space-y-2 shadow-xs">
            <div className="flex items-center justify-between text-[#2563EB] dark:text-[#7DD3FC]">
              <span className="text-xs font-bold">30-Day Gross Volume</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="text-2xl font-extrabold text-[#1F1F1F] dark:text-white tracking-tight">
              ${(monthlyGrossCents / 100).toFixed(2)}
            </div>
            <div className="text-[11px] font-semibold text-[#2563EB] dark:text-[#7DD3FC]">
              Net: ${((monthlyGrossCents * 0.85) / 100).toFixed(2)} after 15% platform fee
            </div>
          </div>
        </div>

        {activeTab === 'dashboard' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                Upcoming &amp; Pending Student Bookings
              </h3>
              <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                15% platform service fee deducted transparently on completion
              </span>
            </div>

            <div className="space-y-3">
              {bookings.map((booking) => {
                const isUpcoming = booking.status === 'upcoming';
                const isPending = booking.status === 'pending';
                const isCompleted = booking.status === 'completed';

                return (
                  <div
                    key={booking.id}
                    className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            isCompleted
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : isUpcoming
                                ? 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#7DD3FC]'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {booking.status}
                        </span>
                        <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                          {booking.sessionTimeLabel}
                        </span>
                      </div>
                      <div className="text-base font-bold text-[#1F1F1F] dark:text-white">
                        {booking.studentName} · {booking.serviceType}
                      </div>
                      <div className="text-xs font-semibold text-[#5F6368] dark:text-[#9AA0A6]">
                        Gross: ${(booking.grossAmountCents / 100).toFixed(2)} · Fee (15%): -$
                        {(booking.platformFeeCents / 100).toFixed(2)} · <span className="text-emerald-600 font-bold">Net Earnings: ${(booking.netAmountCents / 100).toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isPending && (
                        <button
                          type="button"
                          onClick={() => handleUpdateBooking(booking.id, 'upcoming')}
                          className="min-h-[40px] py-1.5 px-3.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          Accept
                        </button>
                      )}
                      {!isCompleted && (
                        <button
                          type="button"
                          onClick={() => handleUpdateBooking(booking.id, 'completed')}
                          className="min-h-[40px] py-1.5 px-3.5 rounded-full border border-slate-200 dark:border-[#39393A] text-xs font-bold hover:bg-slate-50 dark:hover:bg-[#282A2C]"
                        >
                          Mark Done
                        </button>
                      )}
                      {!isCompleted && (
                        <button
                          type="button"
                          onClick={() => handleUpdateBooking(booking.id, 'cancelled')}
                          className="min-h-[40px] py-1.5 px-3 rounded-full text-red-600 dark:text-red-400 text-xs font-bold hover:underline"
                        >
                          Decline
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-2xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                Request Payout Withdrawal
              </h3>
              <p className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                Withdraw your cleared tutoring earnings directly to your bank account, PayPal, or UPI. Minimum threshold: $10.00.
              </p>

              {payoutNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                  {payoutNotice}
                </div>
              )}

              {payoutError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                  {payoutError}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {(['bank_transfer', 'paypal', 'upi'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMethod(m)}
                      className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-bold transition-colors ${
                        selectedMethod === m
                          ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1D4ED8] dark:text-[#7DD3FC]'
                          : 'border-slate-200 dark:border-[#39393A] text-[#5F6368] dark:text-[#9AA0A6]'
                      }`}
                    >
                      {m === 'bank_transfer' ? 'SEPA Bank Transfer' : m === 'paypal' ? 'PayPal' : 'UPI / Instant'}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={accountInput}
                  onChange={(e) => setAccountInput(e.target.value)}
                  placeholder="IBAN / Account Number / PayPal ID"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#39393A] bg-[#F1F3F4] dark:bg-[#131314] text-sm text-[#1F1F1F] dark:text-white"
                />

                <button
                  type="button"
                  onClick={handleRequestPayout}
                  className="w-full py-2.5 px-5 rounded-full brand-gradient text-white text-xs font-bold shadow-xs hover:opacity-95"
                >
                  Withdraw ${(availableCents / 100).toFixed(2)} Now
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-bold text-[#1F1F1F] dark:text-white">
                Chronological Payout Ledger
              </h3>
              {payouts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#1E1F20] border border-slate-200 dark:border-[#39393A] rounded-xl p-4 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <Receipt className="w-5 h-5 text-emerald-600" />
                    <div>
                      <div className="font-bold text-sm text-[#1F1F1F] dark:text-white">
                        ${(p.amountCents / 100).toFixed(2)} · {p.method}
                      </div>
                      <div className="text-[#5F6368] dark:text-[#9AA0A6]">
                        {p.id} · {p.requestedAtLabel}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full font-bold uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

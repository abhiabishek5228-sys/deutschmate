import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/tutor_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import 'tutor_earnings_payouts_screen.dart';

class TutorDashboardScreen extends StatefulWidget {
  const TutorDashboardScreen({super.key});

  @override
  State<TutorDashboardScreen> createState() => _TutorDashboardScreenState();
}

class _TutorDashboardScreenState extends State<TutorDashboardScreen> {
  bool _isOnlineAccepting = true;
  List<TutorBooking> _bookings = [];
  bool _loadingBookings = true;

  @override
  void initState() {
    super.initState();
    _loadBookings();
  }

  Future<void> _loadBookings() async {
    final state = context.read<DeutschMateAppState>();
    final sample = TutorBooking.sampleBookings(state.profile.uid);
    await Future.delayed(const Duration(milliseconds: 300));
    if (!mounted) return;
    setState(() {
      _bookings = sample;
      _loadingBookings = false;
    });
  }

  void _updateBookingStatus(String id, String newStatus) {
    setState(() {
      _bookings = _bookings.map((b) {
        if (b.id == id) {
          return TutorBooking(
            id: b.id,
            tutorUid: b.tutorUid,
            studentUid: b.studentUid,
            studentName: b.studentName,
            serviceType: b.serviceType,
            grossAmountCents: b.grossAmountCents,
            platformFeeCents: b.platformFeeCents,
            netAmountCents: b.netAmountCents,
            status: newStatus,
            sessionTimeLabel: b.sessionTimeLabel,
            createdAtMs: b.createdAtMs,
            updatedAtMs: DateTime.now().millisecondsSinceEpoch,
          );
        }
        return b;
      }).toList();
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Session status updated to $newStatus.')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<DeutschMateAppState>();
    final profile = state.profile;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted = isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

    // Calculate earnings sums from bookings
    int availableCents = 14250; // $142.50
    int pendingCents = 4750;   // $47.50
    int monthlyCents = 32000;  // $320.00

    for (final b in _bookings) {
      if (b.status == 'completed') {
        availableCents += b.netAmountCents;
      } else if (b.status == 'upcoming' || b.status == 'pending') {
        pendingCents += b.netAmountCents;
      }
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 32),
      children: [
        // Tutor Verification Header Card
        Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: BorderSide(color: DeutschMateColors.crimson.withValues(alpha: 0.4)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.crimson.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.workspace_premium_rounded, color: DeutschMateColors.crimson, size: 30),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                profile.name,
                                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(
                                  color: DeutschMateColors.emerald.withValues(alpha: 0.15),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Text(
                                  '${profile.tutorCefrLevel.isEmpty ? "B2+" : profile.tutorCefrLevel} Verified',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: DeutschMateColors.emerald,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            profile.tutorCredentialNote.isNotEmpty
                                ? profile.tutorCredentialNote
                                : 'Verified German Tutor (B2, C1, C2 Level Certified)',
                            style: TextStyle(fontSize: 12.5, color: muted),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 24),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Accepting Student Sessions',
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800),
                          ),
                          Text(
                            _isOnlineAccepting ? 'Online & Discoverable' : 'Offline / Paused',
                            style: TextStyle(
                              fontSize: 12,
                              color: _isOnlineAccepting ? DeutschMateColors.emerald : Colors.grey,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Switch.adaptive(
                      value: _isOnlineAccepting,
                      activeColor: DeutschMateColors.emerald,
                      onChanged: (v) => setState(() => _isOnlineAccepting = v),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        // Earnings Summary Cards
        Row(
          children: [
            Expanded(
              child: _EarningsMetricCard(
                title: 'Available Balance',
                amount: '\$${(availableCents / 100).toStringAsFixed(2)}',
                subtitle: 'Ready for payout',
                icon: Icons.account_balance_wallet_rounded,
                color: DeutschMateColors.emerald,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const TutorEarningsPayoutsScreen()),
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _EarningsMetricCard(
                title: 'Pending Clearance',
                amount: '\$${(pendingCents / 100).toStringAsFixed(2)}',
                subtitle: 'Upcoming sessions',
                icon: Icons.hourglass_top_rounded,
                color: DeutschMateColors.amber,
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const TutorEarningsPayoutsScreen()),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: DeutschMateColors.royalBlue.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(Icons.trending_up_rounded, color: DeutschMateColors.royalBlue),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Monthly Gross Earnings (30 Days)',
                        style: TextStyle(fontSize: 12, color: Colors.grey, fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '\$${(monthlyCents / 100).toStringAsFixed(2)} (Net: \$${((monthlyCents * 0.85) / 100).toStringAsFixed(2)})',
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: DeutschMateColors.royalBlue,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const TutorEarningsPayoutsScreen()),
                  ),
                  child: const Text('Payouts →'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        // Student Bookings & Doubt Requests
        Row(
          children: [
            const Text(
              'Student Bookings & Doubt Requests',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            const Spacer(),
            TextButton(
              onPressed: _loadBookings,
              child: const Text('Refresh'),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (_loadingBookings)
          const Center(child: Padding(padding: EdgeInsets.all(30), child: CircularProgressIndicator()))
        else if (_bookings.isEmpty)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Center(
                child: Text(
                  'No student bookings yet. Turn on your online toggle to start receiving session requests.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: muted),
                ),
              ),
            ),
          )
        else
          ..._bookings.map((b) {
            Color statusColor = DeutschMateColors.amber;
            if (b.status == 'completed') statusColor = DeutschMateColors.emerald;
            if (b.status == 'cancelled') statusColor = DeutschMateColors.crimson;
            if (b.status == 'upcoming') statusColor = DeutschMateColors.royalBlue;

            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: statusColor.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            b.status.toUpperCase(),
                            style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: statusColor),
                          ),
                        ),
                        const Spacer(),
                        Text(
                          b.sessionTimeLabel,
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: muted),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Text(
                      b.studentName,
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      b.serviceTypeLabel,
                      style: TextStyle(fontSize: 13, color: muted, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Text(
                          'Gross: \$${(b.grossAmountCents / 100).toStringAsFixed(2)} · Fee (15%): -\$${(b.platformFeeCents / 100).toStringAsFixed(2)} · Net: \$${(b.netAmountCents / 100).toStringAsFixed(2)}',
                          style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        if (b.status != 'completed')
                          OutlinedButton(
                            onPressed: () => _updateBookingStatus(b.id, 'completed'),
                            child: const Text('Mark Completed'),
                          ),
                        const SizedBox(width: 8),
                        if (b.status == 'pending')
                          ElevatedButton(
                            style: ElevatedButton.styleFrom(backgroundColor: DeutschMateColors.emerald, foregroundColor: Colors.white),
                            onPressed: () => _updateBookingStatus(b.id, 'upcoming'),
                            child: const Text('Accept Session'),
                          ),
                        const Spacer(),
                        TextButton(
                          onPressed: () => _updateBookingStatus(b.id, 'cancelled'),
                          child: const Text('Decline', style: TextStyle(color: DeutschMateColors.crimson)),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }),
      ],
    );
  }
}

class _EarningsMetricCard extends StatelessWidget {
  final String title;
  final String amount;
  final String subtitle;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _EarningsMetricCard({
    required this.title,
    required this.amount,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: color.withValues(alpha: 0.35), width: 1.2),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(icon, color: color, size: 22),
                  const Spacer(),
                  Icon(Icons.arrow_forward_rounded, size: 16, color: color),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                title,
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Colors.grey),
              ),
              const SizedBox(height: 4),
              Text(
                amount,
                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, letterSpacing: -0.4),
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: color),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

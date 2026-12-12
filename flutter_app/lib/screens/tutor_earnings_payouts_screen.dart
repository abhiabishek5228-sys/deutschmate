import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/tutor_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';

class TutorEarningsPayoutsScreen extends StatefulWidget {
  const TutorEarningsPayoutsScreen({super.key});

  @override
  State<TutorEarningsPayoutsScreen> createState() => _TutorEarningsPayoutsScreenState();
}

class _TutorEarningsPayoutsScreenState extends State<TutorEarningsPayoutsScreen> {
  List<TutorPayout> _payouts = [];
  String _selectedMethod = 'bank_transfer';
  final _accountCtrl = TextEditingController(text: 'DE89 3704 0044 0532 0130 00');
  int _availableCents = 18750; // $187.50 available
  bool _isRequesting = false;
  String? _infoMessage;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    final state = context.read<DeutschMateAppState>();
    _payouts = TutorPayout.samplePayouts(state.profile.uid);
  }

  @override
  void dispose() {
    _accountCtrl.dispose();
    super.dispose();
  }

  Future<void> _requestWithdrawal() async {
    setState(() {
      _isRequesting = true;
      _infoMessage = null;
      _errorMessage = null;
    });

    await Future.delayed(const Duration(milliseconds: 500));

    // Minimum threshold validation ($10.00 / 1000 cents)
    if (_availableCents < 1000) {
      setState(() {
        _errorMessage = 'Minimum payout threshold is \$10.00 (1000 cents).';
        _isRequesting = false;
      });
      return;
    }

    final newPayout = TutorPayout(
      id: 'tp_${DateTime.now().millisecondsSinceEpoch}',
      tutorUid: context.read<DeutschMateAppState>().profile.uid,
      amountCents: _availableCents,
      method: _selectedMethod,
      status: 'pending',
      requestedAtMs: DateTime.now().millisecondsSinceEpoch,
    );

    setState(() {
      _payouts = [newPayout, ..._payouts];
      _availableCents = 0; // cleared
      _infoMessage = 'Withdrawal request submitted successfully! Funds will be cleared within 24–48 hours.';
      _isRequesting = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final muted = isDark ? DeutschMateColors.darkMuted : DeutschMateColors.lightMuted;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tutor Earnings & Payouts'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          // Balance Card
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(20),
              side: BorderSide(color: DeutschMateColors.emerald.withValues(alpha: 0.4)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Available for Withdrawal',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.grey),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '\$${(_availableCents / 100).toStringAsFixed(2)}',
                    style: const TextStyle(fontSize: 32, fontWeight: FontWeight.w800, letterSpacing: -0.8),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Minimum threshold: \$10.00 · 15% platform service fee already deducted',
                    style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: DeutschMateColors.emerald),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),
          // Withdrawal Request Section
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Request Payout Transfer',
                    style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Select Payout Method',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      ChoiceChip(
                        label: const Text('Bank Transfer (SEPA)'),
                        selected: _selectedMethod == 'bank_transfer',
                        onSelected: (_) => setState(() => _selectedMethod = 'bank_transfer'),
                      ),
                      ChoiceChip(
                        label: const Text('PayPal'),
                        selected: _selectedMethod == 'paypal',
                        onSelected: (_) => setState(() => _selectedMethod = 'paypal'),
                      ),
                      ChoiceChip(
                        label: const Text('UPI / Instant'),
                        selected: _selectedMethod == 'upi',
                        onSelected: (_) => setState(() => _selectedMethod = 'upi'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _accountCtrl,
                    decoration: InputDecoration(
                      labelText: _selectedMethod == 'paypal'
                          ? 'PayPal Email ID'
                          : (_selectedMethod == 'upi' ? 'UPI ID (e.g. name@upi)' : 'IBAN / Bank Account Number'),
                      prefixIcon: const Icon(Icons.account_balance_rounded),
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (_infoMessage != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.emerald.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _infoMessage!,
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: DeutschMateColors.emerald),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  if (_errorMessage != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.crimson.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _errorMessage!,
                        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: DeutschMateColors.crimson),
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: DeutschMateColors.royalBlue,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      ),
                      onPressed: _isRequesting ? null : _requestWithdrawal,
                      child: _isRequesting
                          ? const SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Text(
                              'Submit Payout Withdrawal Request',
                              style: TextStyle(fontWeight: FontWeight.w800),
                            ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          const Text(
            'Chronological Payout Ledger',
            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 10),
          ..._payouts.map((p) {
            Color color = DeutschMateColors.amber;
            if (p.status == 'paid_out') color = DeutschMateColors.emerald;
            if (p.status == 'cleared') color = DeutschMateColors.royalBlue;

            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                leading: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(Icons.receipt_long_rounded, color: color),
                ),
                title: Text(
                  '\$${(p.amountCents / 100).toStringAsFixed(2)} · ${p.methodLabel}',
                  style: const TextStyle(fontWeight: FontWeight.w800),
                ),
                subtitle: Text(
                  'Status: ${p.status.toUpperCase()} · Requested ID: ${p.id}',
                  style: TextStyle(fontSize: 12, color: muted),
                ),
                trailing: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    p.status.toUpperCase(),
                    style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: color),
                  ),
                ),
              ),
            );
          }),
        ],
      ),
    );
  }
}

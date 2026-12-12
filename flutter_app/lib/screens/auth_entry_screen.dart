import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

class AuthEntryScreen extends StatefulWidget {
  const AuthEntryScreen({super.key});

  @override
  State<AuthEntryScreen> createState() => _AuthEntryScreenState();
}

class _AuthEntryScreenState extends State<AuthEntryScreen> {
  bool _isSignUp = true;
  bool _isPhoneMode = false;
  bool _obscurePassword = true;
  String? _localError;
  String? _localInfo;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _phoneCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  Future<void> _submitEmailFlow(DeutschMateAppState state) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    final name = _nameCtrl.text.trim();

    if (email.isEmpty || !email.contains('@')) {
      setState(() => _localError = 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setState(() => _localError = 'Password must be at least 6 characters.');
      return;
    }
    if (_isSignUp) {
      await state.signUpEmail(
        name: name.isEmpty ? 'Anjana' : name,
        email: email,
        password: password,
      );
    } else {
      await state.signInEmail(email: email, password: password);
    }
  }

  Future<void> _handleForgotPassword(DeutschMateAppState state) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });
    final email = _emailCtrl.text.trim();
    final err = await state.sendPasswordResetEmail(email);
    if (!mounted) return;
    if (err != null) {
      setState(() => _localError = err);
    } else {
      setState(
        () => _localInfo =
            'Password reset email sent to $email. Check your inbox or spam folder.',
      );
    }
  }

  Future<void> _submitPhoneFlow(DeutschMateAppState state) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });
    if (state.phoneVerificationId == null) {
      final phone = _phoneCtrl.text.trim();
      if (phone.length < 8) {
        setState(
          () => _localError =
              'Enter your mobile number with country code (e.g. +919876543210).',
        );
        return;
      }
      await state.startPhoneOtp(phone);
    } else {
      final otp = _otpCtrl.text.trim();
      if (otp.length < 4) {
        setState(() => _localError = 'Enter the SMS verification code.');
        return;
      }
      await state.confirmPhoneOtp(otp);
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeError = _localError ?? appState.authErrorMessage;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 480),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          const BrandLogo(size: 40),
                          const Spacer(),
                          TextButton.icon(
                            onPressed: () =>
                                appState.selectOnboardingRole(null),
                            icon: const Icon(Icons.swap_horiz_rounded, size: 18),
                            label: const Text('Switch Role'),
                          ),
                          IconButton(
                            tooltip: 'Toggle Light / Dark theme',
                            onPressed: appState.toggleTheme,
                            icon: Icon(
                              isDark
                                  ? Icons.light_mode_rounded
                                  : Icons.dark_mode_rounded,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      Align(
                        alignment: Alignment.centerLeft,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 10, vertical: 5),
                          decoration: BoxDecoration(
                            color: DeutschMateColors.royalBlue
                                .withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Text(
                            'STUDENT PORTAL · A1 TO C2',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Master German A1 to C2',
                        style: TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Learn with Klara (instant streaming conversation), Hannah (4-case grammar tutor), 38+ native languages, and official Goethe/telc 3-Teile mock exams.',
                        style: TextStyle(
                          fontSize: 13.5,
                          height: 1.45,
                          color: isDark
                              ? DeutschMateColors.darkMuted
                              : DeutschMateColors.lightMuted,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Row(
                        children: [
                          Expanded(
                            child: ChoiceChip(
                              label: const Center(child: Text('Email & Password')),
                              selected: !_isPhoneMode,
                              onSelected: (_) => setState(() {
                                _isPhoneMode = false;
                                _localError = null;
                                _localInfo = null;
                              }),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: ChoiceChip(
                              label: const Center(child: Text('Phone (SMS OTP)')),
                              selected: _isPhoneMode,
                              onSelected: (_) => setState(() {
                                _isPhoneMode = true;
                                _localError = null;
                                _localInfo = null;
                              }),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (!_isPhoneMode) ...[
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  backgroundColor: _isSignUp
                                      ? DeutschMateColors.crimson
                                          .withValues(alpha: 0.14)
                                      : null,
                                  side: BorderSide(
                                    color: _isSignUp
                                        ? DeutschMateColors.crimson
                                        : Colors.grey.withValues(alpha: 0.35),
                                  ),
                                ),
                                onPressed: () =>
                                    setState(() => _isSignUp = true),
                                child: const Text('Create Account'),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  backgroundColor: !_isSignUp
                                      ? DeutschMateColors.royalBlue
                                          .withValues(alpha: 0.14)
                                      : null,
                                  side: BorderSide(
                                    color: !_isSignUp
                                        ? DeutschMateColors.royalBlue
                                        : Colors.grey.withValues(alpha: 0.35),
                                  ),
                                ),
                                onPressed: () =>
                                    setState(() => _isSignUp = false),
                                child: const Text('Sign In'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        if (_isSignUp) ...[
                          TextField(
                            controller: _nameCtrl,
                            textInputAction: TextInputAction.next,
                            decoration: const InputDecoration(
                              labelText: 'Your Name',
                              hintText: 'e.g. Anjana',
                              prefixIcon: Icon(Icons.person_outline_rounded),
                            ),
                          ),
                          const SizedBox(height: 12),
                        ],
                        TextField(
                          controller: _emailCtrl,
                          keyboardType: TextInputType.emailAddress,
                          textInputAction: TextInputAction.next,
                          decoration: const InputDecoration(
                            labelText: 'Email Address',
                            hintText: 'anjana@example.com',
                            prefixIcon: Icon(Icons.mail_outline_rounded),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _passwordCtrl,
                          obscureText: _obscurePassword,
                          decoration: InputDecoration(
                            labelText: 'Password',
                            hintText: 'At least 6 characters',
                            prefixIcon: const Icon(Icons.lock_outline_rounded),
                            suffixIcon: IconButton(
                              onPressed: () => setState(
                                  () => _obscurePassword = !_obscurePassword),
                              icon: Icon(
                                _obscurePassword
                                    ? Icons.visibility_rounded
                                    : Icons.visibility_off_rounded,
                              ),
                            ),
                          ),
                          onSubmitted: (_) => _submitEmailFlow(appState),
                        ),
                        if (!_isSignUp)
                          Align(
                            alignment: Alignment.centerRight,
                            child: TextButton(
                              onPressed: appState.isAuthLoading
                                  ? null
                                  : () => _handleForgotPassword(appState),
                              child: const Text(
                                'Forgot Password?',
                                style: TextStyle(
                                    fontSize: 12.5, fontWeight: FontWeight.w700),
                              ),
                            ),
                          )
                        else
                          const SizedBox(height: 14),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: DeutschMateColors.crimson,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: appState.isAuthLoading
                              ? null
                              : () => _submitEmailFlow(appState),
                          child: appState.isAuthLoading
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : Text(
                                  _isSignUp
                                      ? 'Create DeutschMate Account'
                                      : 'Sign In to DeutschMate',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800),
                                ),
                        ),
                      ] else ...[
                        TextField(
                          controller: _phoneCtrl,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(
                            labelText: 'Mobile Number (E.164)',
                            hintText: '+91 98765 43210',
                            prefixIcon: Icon(Icons.phone_android_rounded),
                          ),
                        ),
                        if (appState.phoneVerificationId != null) ...[
                          const SizedBox(height: 12),
                          TextField(
                            controller: _otpCtrl,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(
                              labelText: '6-Digit SMS Code',
                              hintText: '123456',
                              prefixIcon: Icon(Icons.sms_outlined),
                            ),
                          ),
                        ],
                        const SizedBox(height: 14),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: DeutschMateColors.royalBlue,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: appState.isAuthLoading
                              ? null
                              : () => _submitPhoneFlow(appState),
                          child: Text(
                            appState.phoneVerificationId == null
                                ? 'Send SMS Verification Code'
                                : 'Verify OTP & Sign In',
                            style: const TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                      if (_localInfo != null) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: DeutschMateColors.emerald
                                .withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: DeutschMateColors.emerald
                                  .withValues(alpha: 0.4),
                            ),
                          ),
                          child: Text(
                            _localInfo!,
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: DeutschMateColors.emerald,
                            ),
                          ),
                        ),
                      ],
                      if (activeError != null && activeError.isNotEmpty) ...[
                        const SizedBox(height: 12),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: DeutschMateColors.crimson
                                .withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: DeutschMateColors.crimson
                                  .withValues(alpha: 0.4),
                            ),
                          ),
                          child: Text(
                            activeError,
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                              color: DeutschMateColors.crimson,
                            ),
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                      Row(
                        children: const [
                          Expanded(child: Divider()),
                          Padding(
                            padding: EdgeInsets.symmetric(horizontal: 10),
                            child: Text('OR CONTINUE WITH',
                                style: TextStyle(
                                    fontSize: 11, fontWeight: FontWeight.w700)),
                          ),
                          Expanded(child: Divider()),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: appState.isAuthLoading
                                  ? null
                                  : appState.signInGoogle,
                              icon: const Icon(Icons.g_mobiledata_rounded,
                                  size: 22),
                              label: const Text('Google'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: appState.isAuthLoading
                                  ? null
                                  : appState.signInApple,
                              icon: const Icon(Icons.apple_rounded, size: 20),
                              label: const Text('Apple'),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      TextButton(
                        onPressed: () => appState.continueAsGuest(
                          name: _nameCtrl.text.trim().isEmpty
                              ? 'Anjana'
                              : _nameCtrl.text.trim(),
                        ),
                        child: const Text(
                          'Continue Immediately as Guest Learner →',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

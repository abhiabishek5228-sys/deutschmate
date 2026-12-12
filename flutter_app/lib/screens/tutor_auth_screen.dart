import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/course_models.dart';
import '../models/user_profile.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/brand_logo.dart';

class TutorAuthScreen extends StatefulWidget {
  const TutorAuthScreen({super.key});

  @override
  State<TutorAuthScreen> createState() => _TutorAuthScreenState();
}

class _TutorAuthScreenState extends State<TutorAuthScreen> {
  bool _isSignUp = true;
  bool _isPhoneMode = false;
  bool _obscurePassword = true;
  CourseLevelId _selectedLevel = CourseLevelId.b2;
  bool _confirmedB2Pass = false;
  String? _localError;
  String? _localInfo;

  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _credentialNoteCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _otpCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _credentialNoteCtrl.dispose();
    _phoneCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  ({bool ok, String? error}) _validateTutorRequirements() {
    final eligibility =
        UserProfile.validateTutorLevelEligibility(_selectedLevel);
    if (!eligibility.eligible) {
      return (ok: false, error: eligibility.message);
    }
    if (_isSignUp && !_confirmedB2Pass) {
      return (
        ok: false,
        error:
            'Please confirm that you have passed at least CEFR B2 (B2, C1, or C2) before signing up as a Tutor.',
      );
    }
    return (ok: true, error: null);
  }

  Future<void> _submitEmailFlow(DeutschMateAppState state) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });

    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    final name = _nameCtrl.text.trim();
    final credentialNote = _credentialNoteCtrl.text.trim();

    if (_isSignUp) {
      final gate = _validateTutorRequirements();
      if (!gate.ok) {
        setState(() => _localError = gate.error);
        return;
      }
      if (name.isEmpty) {
        setState(() => _localError = 'Please enter your Tutor display name.');
        return;
      }
    }

    if (email.isEmpty || !email.contains('@')) {
      setState(() => _localError = 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setState(() => _localError = 'Password must be at least 6 characters.');
      return;
    }

    if (_isSignUp) {
      await state.signUpTutorEmail(
        name: name,
        email: email,
        password: password,
        passedLevel: _selectedLevel,
        credentialNote: credentialNote,
      );
    } else {
      await state.signInTutorEmail(email: email, password: password);
    }
  }

  Future<void> _submitPhoneFlow(DeutschMateAppState state) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });

    if (_isSignUp) {
      final gate = _validateTutorRequirements();
      if (!gate.ok) {
        setState(() => _localError = gate.error);
        return;
      }
    }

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
      await state.confirmTutorPhoneOtp(
        code: otp,
        name: _nameCtrl.text.trim(),
        passedLevel: _selectedLevel,
        credentialNote: _credentialNoteCtrl.text.trim(),
      );
    }
  }

  Future<void> _submitSocialTutorFlow({
    required DeutschMateAppState state,
    required bool isApple,
  }) async {
    setState(() {
      _localError = null;
      _localInfo = null;
    });
    if (_isSignUp) {
      final gate = _validateTutorRequirements();
      if (!gate.ok) {
        setState(() => _localError = gate.error);
        return;
      }
    }
    if (isApple) {
      await state.signInTutorApple(
        isSignUp: _isSignUp,
        passedLevel: _selectedLevel,
        credentialNote: _credentialNoteCtrl.text.trim(),
      );
    } else {
      await state.signInTutorGoogle(
        isSignUp: _isSignUp,
        passedLevel: _selectedLevel,
        credentialNote: _credentialNoteCtrl.text.trim(),
      );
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

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final eligibility =
        UserProfile.validateTutorLevelEligibility(_selectedLevel);
    final activeError = _localError ?? appState.authErrorMessage;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 500),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          const BrandLogo(size: 38),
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
                            color: DeutschMateColors.crimson
                                .withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Text(
                            'TUTOR PORTAL · MINIMUM CEFR B2 REQUIRED',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: DeutschMateColors.crimson,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        _isSignUp ? 'Tutor Registration (B2+)' : 'Tutor Login',
                        style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.4,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _isSignUp
                            ? 'Only learners/speakers who have passed CEFR B2, C1, or C2 can create a Tutor account.'
                            : 'Sign in with your verified DeutschMate Tutor account.',
                        style: TextStyle(
                          fontSize: 13.5,
                          height: 1.4,
                          color: isDark
                              ? DeutschMateColors.darkMuted
                              : DeutschMateColors.lightMuted,
                        ),
                      ),
                      const SizedBox(height: 16),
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
                              onPressed: () => setState(() {
                                _isSignUp = true;
                                _localError = null;
                              }),
                              child: const Text('Tutor Sign Up'),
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
                              onPressed: () => setState(() {
                                _isSignUp = false;
                                _localError = null;
                              }),
                              child: const Text('Tutor Login'),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: ChoiceChip(
                              label:
                                  const Center(child: Text('Email & Password')),
                              selected: !_isPhoneMode,
                              onSelected: (_) => setState(() {
                                _isPhoneMode = false;
                                _localError = null;
                              }),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: ChoiceChip(
                              label: const Center(child: Text('Phone (OTP)')),
                              selected: _isPhoneMode,
                              onSelected: (_) => setState(() {
                                _isPhoneMode = true;
                                _localError = null;
                              }),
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
                            labelText: 'Tutor Name',
                            hintText: 'e.g. Anjana',
                            prefixIcon: Icon(Icons.person_outline_rounded),
                          ),
                        ),
                        const SizedBox(height: 14),
                        const Text(
                          'Highest German CEFR Level Passed',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: CourseLevelId.values.map((lvl) {
                            final selected = _selectedLevel == lvl;
                            final isEligible =
                                UserProfile.validateTutorLevelEligibility(lvl)
                                    .eligible;
                            return ChoiceChip(
                              label: Text(
                                isEligible
                                    ? '${lvl.code} (Eligible)'
                                    : lvl.code,
                              ),
                              selected: selected,
                              selectedColor: isEligible
                                  ? DeutschMateColors.emerald
                                      .withValues(alpha: 0.24)
                                  : DeutschMateColors.crimson
                                      .withValues(alpha: 0.24),
                              onSelected: (_) => setState(() {
                                _selectedLevel = lvl;
                                _localError = null;
                              }),
                            );
                          }).toList(),
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: (eligibility.eligible
                                    ? DeutschMateColors.emerald
                                    : DeutschMateColors.crimson)
                                .withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: (eligibility.eligible
                                      ? DeutschMateColors.emerald
                                      : DeutschMateColors.crimson)
                                  .withValues(alpha: 0.4),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(
                                    eligibility.eligible
                                        ? Icons.verified_rounded
                                        : Icons.block_rounded,
                                    size: 18,
                                    color: eligibility.eligible
                                        ? DeutschMateColors.emerald
                                        : DeutschMateColors.crimson,
                                  ),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text(
                                      eligibility.message,
                                      style: TextStyle(
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w700,
                                        color: eligibility.eligible
                                            ? DeutschMateColors.emerald
                                            : DeutschMateColors.crimson,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              if (!eligibility.eligible) ...[
                                const SizedBox(height: 8),
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: TextButton(
                                    onPressed: () => appState
                                        .selectOnboardingRole(UserRole.student),
                                    child: const Text(
                                      'Switch to Student Track →',
                                      style: TextStyle(
                                          fontWeight: FontWeight.w800),
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(height: 10),
                        CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          controlAffinity: ListTileControlAffinity.leading,
                          value: _confirmedB2Pass,
                          onChanged: (v) =>
                              setState(() => _confirmedB2Pass = v ?? false),
                          title: const Text(
                            'I confirm I have passed at least CEFR B2 (B2, C1, or C2) in German.',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        TextField(
                          controller: _credentialNoteCtrl,
                          maxLength: 200,
                          decoration: InputDecoration(
                            labelText:
                                'Optional B2+ Certificate / Credential Note',
                            hintText:
                                'e.g. Goethe-Zertifikat B2 (2025) or TestDaF C1',
                            prefixIcon:
                                const Icon(Icons.badge_outlined),
                            suffixIcon: IconButton(
                              tooltip: 'Insert certificate reference placeholder',
                              onPressed: () {
                                _credentialNoteCtrl.text =
                                    'Goethe-Zertifikat ${_selectedLevel.code} Verified Reference';
                              },
                              icon: const Icon(Icons.upload_file_rounded),
                            ),
                          ),
                        ),
                        const SizedBox(height: 8),
                      ],
                      if (!_isPhoneMode) ...[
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
                            backgroundColor: (_isSignUp && !eligibility.eligible)
                                ? Colors.grey
                                : DeutschMateColors.crimson,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                          onPressed: appState.isAuthLoading ||
                                  (_isSignUp && !eligibility.eligible)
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
                                      ? 'Create Tutor Account (${_selectedLevel.code})'
                                      : 'Sign In as Tutor',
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
                          onPressed: appState.isAuthLoading ||
                                  (_isSignUp && !eligibility.eligible)
                              ? null
                              : () => _submitPhoneFlow(appState),
                          child: Text(
                            appState.phoneVerificationId == null
                                ? 'Send SMS Verification Code'
                                : 'Verify OTP & Enter Tutor Account',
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
                      const Row(
                        children: [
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
                              onPressed: appState.isAuthLoading ||
                                      (_isSignUp && !eligibility.eligible)
                                  ? null
                                  : () => _submitSocialTutorFlow(
                                        state: appState,
                                        isApple: false,
                                      ),
                              icon: const Icon(Icons.g_mobiledata_rounded,
                                  size: 22),
                              label: const Text('Google'),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: appState.isAuthLoading ||
                                      (_isSignUp && !eligibility.eligible)
                                  ? null
                                  : () => _submitSocialTutorFlow(
                                        state: appState,
                                        isApple: true,
                                      ),
                              icon: const Icon(Icons.apple_rounded, size: 20),
                              label: const Text('Apple'),
                            ),
                          ),
                        ],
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

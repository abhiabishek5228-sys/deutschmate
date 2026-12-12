import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/languages_data.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/language_picker_modal.dart';
import '../widgets/user_avatar_badge.dart';

class ProfileSettingsScreen extends StatefulWidget {
  const ProfileSettingsScreen({super.key});

  @override
  State<ProfileSettingsScreen> createState() => _ProfileSettingsScreenState();
}

class _ProfileSettingsScreenState extends State<ProfileSettingsScreen> {
  final _nameCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();
  final _stateCtrl = TextEditingController();
  bool _seeded = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _countryCtrl.dispose();
    _stateCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final profile = appState.profile;
    final lang = appState.nativeLanguage;

    if (!_seeded) {
      _nameCtrl.text = profile.name;
      _countryCtrl.text = profile.country;
      _stateCtrl.text = profile.stateRegion;
      _seeded = true;
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // Profile Header Card: Native Language displayed cleanly beside CEFR badge
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                UserAvatarBadge(
                  avatarId: profile.avatarId,
                  userName: profile.name,
                  size: 64,
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        profile.name,
                        style: const TextStyle(
                            fontSize: 20, fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 6),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: (profile.isTutor
                                      ? DeutschMateColors.crimson
                                      : DeutschMateColors.indigo)
                                  .withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              profile.isTutor
                                  ? 'Tutor (${profile.tutorCefrLevel.isEmpty ? "B2+" : profile.tutorCefrLevel})'
                                  : 'Student Track',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: profile.isTutor
                                    ? DeutschMateColors.crimson
                                    : DeutschMateColors.indigo,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: DeutschMateColors.royalBlue
                                  .withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(
                              profile.level,
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: DeutschMateColors.royalBlue,
                              ),
                            ),
                          ),
                          InkWell(
                            borderRadius: BorderRadius.circular(10),
                            onTap: () => showNativeLanguagePickerModal(
                              context,
                              currentCode: lang.code,
                              onSelected: appState.setNativeLanguage,
                            ),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: DeutschMateColors.emerald
                                    .withValues(alpha: 0.14),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                '${lang.flag} ${lang.name}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.emerald,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (profile.isTutor &&
                          profile.tutorCredentialNote.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Text(
                          'Credential: ${profile.tutorCredentialNote}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        if (appState.needsEmailVerification) ...[
          const SizedBox(height: 10),
          Card(
            color: DeutschMateColors.amber.withValues(alpha: 0.12),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Verify Email to Enable Cloud Backup',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Check your inbox for the verification link. Your progress stays safely saved on-device meanwhile.',
                    style: TextStyle(fontSize: 12.5),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      OutlinedButton(
                        onPressed: () async {
                          final err = await appState.resendVerificationEmail();
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(err ??
                                  'Verification email sent to ${profile.email}'),
                            ),
                          );
                        },
                        child: const Text('Resend Email'),
                      ),
                      ElevatedButton(
                        onPressed: () async {
                          final ok =
                              await appState.refreshEmailVerificationStatus();
                          if (!context.mounted) return;
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(ok
                                  ? 'Email verified! Cloud sync enabled.'
                                  : 'Not verified yet — click the link in your inbox first.'),
                            ),
                          );
                        },
                        child: const Text("I've Verified"),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
        const SizedBox(height: 12),
        // Curated Avatar Picker (10 Options)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Choose Profile Avatar',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 10,
                  runSpacing: 10,
                  children: curatedAvatars.map((opt) {
                    final selected = opt.id == profile.avatarId;
                    return InkWell(
                      borderRadius: BorderRadius.circular(999),
                      onTap: () =>
                          appState.updateProfileDetails(avatarId: opt.id),
                      child: Container(
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: selected
                                ? DeutschMateColors.crimson
                                : Colors.transparent,
                            width: 2.5,
                          ),
                        ),
                        child: UserAvatarBadge(
                          avatarId: opt.id,
                          userName: profile.name,
                          size: 46,
                        ),
                      ),
                    );
                  }).toList(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Learner Profile, Goals & Speech Rate',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _nameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Display Name',
                    isDense: true,
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _countryCtrl,
                        decoration: const InputDecoration(
                          labelText: 'Country',
                          hintText: 'e.g. India / Germany',
                          isDense: true,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: TextField(
                        controller: _stateCtrl,
                        decoration: const InputDecoration(
                          labelText: 'State / City',
                          hintText: 'e.g. Kerala / Berlin',
                          isDense: true,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Align(
                  alignment: Alignment.centerRight,
                  child: ElevatedButton(
                    onPressed: () {
                      appState.updateProfileDetails(
                        name: _nameCtrl.text.trim().isEmpty
                            ? 'Anjana'
                            : _nameCtrl.text.trim(),
                        country: _countryCtrl.text.trim(),
                        stateRegion: _stateCtrl.text.trim(),
                      );
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Profile details saved')),
                      );
                    },
                    child: const Text('Save Profile'),
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'Daily Study Goal: ${profile.dailyGoalMinutes} min/day',
                  style: const TextStyle(
                      fontSize: 13, fontWeight: FontWeight.w700),
                ),
                Slider(
                  value: profile.dailyGoalMinutes.toDouble().clamp(5, 180),
                  min: 5,
                  max: 180,
                  divisions: 35,
                  label: '${profile.dailyGoalMinutes}m',
                  onChanged: (val) => appState.updateProfileDetails(
                    dailyGoalMinutes: val.round(),
                  ),
                ),
                const SizedBox(height: 6),
                const Text('Voice Playback Speed',
                    style:
                        TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                const AudioSpeedBar(),
                const Divider(height: 24),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.translate_rounded),
                  title: const Text('Native Explanation Language'),
                  subtitle: Text('${lang.flag} ${lang.name} (${lang.nativeName})'),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => showNativeLanguagePickerModal(
                    context,
                    currentCode: lang.code,
                    onSelected: appState.setNativeLanguage,
                  ),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.alarm_rounded),
                  title: Text(
                    'Daily 2-Hour Study Alarm (${appState.alarmHour.toString().padLeft(2, '0')}:${appState.alarmMinute.toString().padLeft(2, '0')})',
                  ),
                  subtitle: Text(
                      appState.alarmEnabled ? 'Enabled' : 'Tap to schedule'),
                  trailing: Switch.adaptive(
                    value: appState.alarmEnabled,
                    onChanged: (v) => appState.setCourseAlarm(enabled: v),
                  ),
                  onTap: () async {
                    final picked = await showTimePicker(
                      context: context,
                      initialTime: TimeOfDay(
                        hour: appState.alarmHour,
                        minute: appState.alarmMinute,
                      ),
                    );
                    if (picked != null) {
                      appState.setCourseAlarm(
                        enabled: true,
                        hour: picked.hour,
                        minute: picked.minute,
                      );
                    }
                  },
                ),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Dark Mode'),
                  value: appState.isDarkMode,
                  onChanged: (_) => appState.toggleTheme(),
                ),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Malayalam Manglish Transliteration'),
                  value: profile.useManglishTransliteration,
                  onChanged: (v) => appState.updateProfileDetails(
                    useManglishTransliteration: v,
                  ),
                ),
                if (!profile.isTutor)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: const Icon(Icons.explore_rounded,
                        color: DeutschMateColors.royalBlue),
                    title: const Text('Replay Student Feature Tour'),
                    subtitle: const Text(
                        'View step-by-step walkthrough of all DeutschMate studios'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: appState.replayStudentOnboarding,
                  ),
                const SizedBox(height: 10),
                TextButton.icon(
                  onPressed: () async {
                    await appState.clearAllLocalData();
                    if (!context.mounted) return;
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Local progress cache reset to defaults.'),
                      ),
                    );
                  },
                  icon: const Icon(Icons.cleaning_services_outlined, size: 18),
                  label: const Text('Reset Local Progress Cache'),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: DeutschMateColors.crimson,
                      side: const BorderSide(color: DeutschMateColors.crimson),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                    ),
                    onPressed: appState.signOut,
                    icon: const Icon(Icons.logout_rounded),
                    label: const Text('Switch Role / Sign Out',
                        style: TextStyle(fontWeight: FontWeight.w800)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

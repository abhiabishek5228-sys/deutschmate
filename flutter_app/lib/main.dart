import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'models/user_profile.dart';
import 'screens/auth_entry_screen.dart';
import 'screens/main_shell_screen.dart';
import 'screens/master_language_welcome_screen.dart';
import 'screens/student_onboarding_walkthrough_screen.dart';
import 'screens/tutor_auth_screen.dart';
import 'state/app_state.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final appState = DeutschMateAppState();
  await appState.initialize();
  runApp(
    ChangeNotifierProvider<DeutschMateAppState>.value(
      value: appState,
      child: const DeutschMateApp(),
    ),
  );
}

class DeutschMateApp extends StatelessWidget {
  const DeutschMateApp({super.key});

  Widget _resolveHome(DeutschMateAppState appState) {
    if (!appState.isAuthenticated) {
      if (appState.selectedOnboardingRole == UserRole.tutor) {
        return const TutorAuthScreen();
      }
      if (appState.selectedOnboardingRole == UserRole.student) {
        if (!appState.hasCompletedStudentOnboarding) {
          return const StudentOnboardingWalkthroughScreen();
        }
        return const AuthEntryScreen();
      }
      return const MasterLanguageWelcomeScreen();
    }
    if (!appState.profile.isTutor && appState.shouldShowStudentOnboarding) {
      return const StudentOnboardingWalkthroughScreen();
    }
    return const MainShellScreen();
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    return MaterialApp(
      title: 'DeutschMate · A1–C2 German Studio',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: appState.isDarkMode ? ThemeMode.dark : ThemeMode.light,
      home: _resolveHome(appState),
    );
  }
}

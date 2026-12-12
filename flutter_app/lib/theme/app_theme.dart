import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class DeutschMateColors {
  DeutschMateColors._();

  // Brand & Semantic Accents
  static const Color crimson = Color(0xFFDD0000);
  static const Color crimsonDark = Color(0xFFB91C1C);
  static const Color royalBlue = Color(0xFF2563EB);
  static const Color indigo = Color(0xFF4F46E5);
  static const Color emerald = Color(0xFF059669);
  static const Color emeraldLight = Color(0xFF34D399);
  static const Color amber = Color(0xFFD97706);
  static const Color amberLight = Color(0xFFFBBF24);

  // Light Mode Surface Tokens
  static const Color lightCanvas = Color(0xFFF8F9FC);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSubtle = Color(0xFFF1F5F9);
  static const Color lightBorder = Color(0xFFE2E8F0);
  static const Color lightText = Color(0xFF101828);
  static const Color lightSecondary = Color(0xFF475569);
  static const Color lightMuted = Color(0xFF64748B);

  // Dark Mode Surface Tokens
  static const Color darkCanvas = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF1E293B);
  static const Color darkNested = Color(0xFF0B1120);
  static const Color darkBorder = Color(0xFF334155);
  static const Color darkText = Color(0xFFF1F5F9);
  static const Color darkSecondary = Color(0xFFCBD5E1);
  static const Color darkMuted = Color(0xFF94A3B8);

  // Dedicated Vocabs Neon Red, Black & Violet Tokens
  static const Color vocabBlack = Color(0xFF09090B);
  static const Color vocabCard = Color(0xFF111118);
  static const Color vocabNeonRed = Color(0xFFFF1744);
  static const Color vocabViolet = Color(0xFF7C3AED);
  static const Color vocabVioletSoft = Color(0xFFA855F7);
  static const Color vocabVioletText = Color(0xFFD8B4FE);
}

class AppTheme {
  AppTheme._();

  static const TextStyle tabularStyle = TextStyle(
    fontFeatures: [FontFeature.tabularFigures()],
  );

  static ThemeData light() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: DeutschMateColors.lightCanvas,
      colorScheme: ColorScheme.fromSeed(
        seedColor: DeutschMateColors.crimson,
        brightness: Brightness.light,
        primary: DeutschMateColors.crimson,
        secondary: DeutschMateColors.royalBlue,
        surface: DeutschMateColors.lightSurface,
      ),
    );
    return base.copyWith(
      textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme).apply(
        bodyColor: DeutschMateColors.lightText,
        displayColor: DeutschMateColors.lightText,
      ),
      appBarTheme: const AppBarTheme(
        scrolledUnderElevation: 0,
        centerTitle: false,
      ),
      navigationBarTheme: NavigationBarThemeData(
        indicatorColor: DeutschMateColors.crimson.withValues(alpha: 0.14),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
      ),
      cardTheme: CardThemeData(
        color: DeutschMateColors.lightSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: DeutschMateColors.lightBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: DeutschMateColors.lightSubtle,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.royalBlue, width: 1.5),
        ),
      ),
    );
  }

  static ThemeData dark() {
    final base = ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: DeutschMateColors.darkCanvas,
      colorScheme: ColorScheme.fromSeed(
        seedColor: DeutschMateColors.crimson,
        brightness: Brightness.dark,
        primary: DeutschMateColors.crimson,
        secondary: DeutschMateColors.royalBlue,
        surface: DeutschMateColors.darkSurface,
      ),
    );
    return base.copyWith(
      textTheme: GoogleFonts.plusJakartaSansTextTheme(base.textTheme).apply(
        bodyColor: DeutschMateColors.darkText,
        displayColor: DeutschMateColors.darkText,
      ),
      appBarTheme: const AppBarTheme(
        scrolledUnderElevation: 0,
        centerTitle: false,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: DeutschMateColors.darkSurface,
        indicatorColor: DeutschMateColors.crimson.withValues(alpha: 0.22),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
      snackBarTheme: const SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
      ),
      cardTheme: CardThemeData(
        color: DeutschMateColors.darkSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: DeutschMateColors.darkBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: DeutschMateColors.darkNested,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.darkBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.darkBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: DeutschMateColors.royalBlue, width: 1.5),
        ),
      ),
    );
  }
}

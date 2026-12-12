import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_tutors.dart';
import '../services/gemini_api_service.dart';
import '../services/voice_recorder_service.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../utils/pronunciation_utils.dart';
import '../widgets/audio_speed_bar.dart';

enum _PracticePhase {
  idle,
  recording,
  recordedReview,
  submitting,
  assessed,
  permissionDenied,
  error,
}

class PronunciationPracticeScreen extends StatefulWidget {
  const PronunciationPracticeScreen({super.key});

  @override
  State<PronunciationPracticeScreen> createState() =>
      _PronunciationPracticeScreenState();
}

class _PronunciationPracticeScreenState
    extends State<PronunciationPracticeScreen> {
  final VoiceRecorderService _recorder = VoiceRecorderService();
  final TextEditingController _customPhraseCtrl = TextEditingController();
  final TextEditingController _transcriptCheckCtrl = TextEditingController();

  int _idx = 0;
  bool _useCustom = false;
  bool _isPlayingReview = false;
  int _elapsedSec = 0;
  _PracticePhase _phase = _PracticePhase.idle;
  String? _errorMessage;

  List<double> _waveformBars = createIdleWaveform();
  VoiceRecordingResult? _recorded;
  PronunciationAssessResponse? _result;

  @override
  void dispose() {
    unawaited(_recorder.dispose());
    _customPhraseCtrl.dispose();
    _transcriptCheckCtrl.dispose();
    super.dispose();
  }

  String _activeGermanText(PronunciationPromptItem prompt) {
    if (_useCustom) {
      final custom = _customPhraseCtrl.text.trim();
      return custom.isEmpty ? prompt.german : custom;
    }
    return prompt.german;
  }

  String _formatElapsed(int totalSeconds) {
    final s = totalSeconds.clamp(0, 3599);
    final mins = (s ~/ 60).toString().padLeft(2, '0');
    final secs = (s % 60).toString().padLeft(2, '0');
    return '$mins:$secs';
  }

  Future<void> _resetAttempt({bool deleteAudio = true}) async {
    await _recorder.stopPlayback();
    if (deleteAudio && _recorded != null) {
      await _recorder.deleteRecordingFile(_recorded!.filePath);
    }
    if (!mounted) return;
    setState(() {
      _isPlayingReview = false;
      _elapsedSec = 0;
      _recorded = null;
      _result = null;
      _errorMessage = null;
      _waveformBars = createIdleWaveform();
      _phase = _PracticePhase.idle;
    });
  }

  Future<void> _startRecording() async {
    await _resetAttempt();
    try {
      await _recorder.startRecording(
        onAmplitude: (level01) {
          if (!mounted) return;
          setState(() {
            _waveformBars = pushRollingWaveformSample(_waveformBars, level01);
          });
        },
        onElapsedSeconds: (secs) {
          if (!mounted) return;
          setState(() {
            _elapsedSec = secs;
          });
        },
      );
      if (!mounted) return;
      setState(() {
        _phase = _PracticePhase.recording;
      });
    } on VoiceRecorderException catch (e) {
      if (!mounted) return;
      setState(() {
        _phase = (e.kind == VoiceRecorderFailureKind.permissionDenied ||
                e.kind == VoiceRecorderFailureKind.noMicrophone)
            ? _PracticePhase.permissionDenied
            : _PracticePhase.error;
        _errorMessage = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _phase = _PracticePhase.error;
        _errorMessage = e.toString();
      });
    }
  }

  Future<void> _stopRecording() async {
    try {
      final res = await _recorder.stopRecording();
      if (!mounted) return;
      setState(() {
        _recorded = res;
        _waveformBars = createIdleWaveform();
        _phase = _PracticePhase.recordedReview;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _waveformBars = createIdleWaveform();
        _phase = _PracticePhase.error;
        _errorMessage = e.toString();
      });
    }
  }

  Future<void> _cancelRecording() async {
    await _recorder.cancelRecording();
    await _resetAttempt();
  }

  Future<void> _togglePlayRecorded() async {
    final rec = _recorded;
    if (rec == null) return;
    if (_isPlayingReview) {
      await _recorder.stopPlayback();
      if (mounted) setState(() => _isPlayingReview = false);
      return;
    }
    setState(() => _isPlayingReview = true);
    try {
      await _recorder.playFile(
        rec.filePath,
        onCompleted: () {
          if (mounted) setState(() => _isPlayingReview = false);
        },
      );
    } catch (e) {
      if (mounted) {
        setState(() => _isPlayingReview = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Unable to play recording: $e')),
        );
      }
    }
  }

  Future<void> _submitRecordingForAssessment(
    DeutschMateAppState appState,
    PronunciationPromptItem prompt,
  ) async {
    final targetGerman = _activeGermanText(prompt);
    final rec = _recorded;
    if (rec == null) return;

    setState(() {
      _phase = _PracticePhase.submitting;
      _errorMessage = null;
    });

    try {
      final res = await appState.apiService.assessPronunciation(
        referenceText: targetGerman,
        nativeLanguageCode: appState.profile.nativeLanguageCode,
        nativeLanguageName: appState.profile.nativeLanguageName,
        audioBase64: rec.base64Audio,
        recordingDurationMs: rec.durationMs,
        averageEnergy01: rec.averageEnergy01,
      );
      if (!mounted) return;
      setState(() {
        _result = res;
        _phase = _PracticePhase.assessed;
      });
      if (res.accuracyScore > 0) {
        appState.recordSpeakingScore(
          res.accuracyScore,
          examTitle: 'Pronunciation · ${_useCustom ? "Custom" : prompt.level}',
        );
      }
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _phase = _PracticePhase.error;
        _errorMessage = 'Pronunciation check failed: $e';
      });
    }
  }

  Future<void> _evaluateTypedCheck(
    DeutschMateAppState appState,
    PronunciationPromptItem prompt,
  ) async {
    final targetGerman = _activeGermanText(prompt);
    final spoken = _transcriptCheckCtrl.text.trim();
    if (spoken.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Enter what you spoke or use Record Voice above.'),
        ),
      );
      return;
    }

    setState(() {
      _phase = _PracticePhase.submitting;
      _errorMessage = null;
    });

    final res = await appState.apiService.assessPronunciation(
      referenceText: targetGerman,
      nativeLanguageCode: appState.profile.nativeLanguageCode,
      nativeLanguageName: appState.profile.nativeLanguageName,
      spokenTranscriptOverride: spoken,
    );
    if (!mounted) return;
    setState(() {
      _result = res;
      _phase = _PracticePhase.assessed;
    });
    if (res.accuracyScore > 0) {
      appState.recordSpeakingScore(
        res.accuracyScore,
        examTitle: 'Pronunciation · ${prompt.level}',
      );
    }
  }

  void _insertUmlaut(String ch) {
    final text = _customPhraseCtrl.text;
    final sel = _customPhraseCtrl.selection;
    final start = sel.isValid ? sel.start : text.length;
    final end = sel.isValid ? sel.end : text.length;
    final updated = text.replaceRange(start, end, ch);
    _customPhraseCtrl.value = TextEditingValue(
      text: updated,
      selection: TextSelection.collapsed(offset: start + ch.length),
    );
    setState(() {});
  }

  Widget _buildWaveform(bool isDark) {
    return Container(
      height: 74,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: isDark ? DeutschMateColors.darkNested : DeutschMateColors.lightSubtle,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isDark ? DeutschMateColors.darkBorder : DeutschMateColors.lightBorder,
        ),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: List.generate(_waveformBars.length, (i) {
          final v = _waveformBars[i].clamp(0.12, 1.0);
          final isHot = v > 0.35;
          return Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 1.5),
              child: Align(
                alignment: Alignment.center,
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 75),
                  height: 50 * v,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(99),
                    gradient: LinearGradient(
                      begin: Alignment.bottomCenter,
                      end: Alignment.topCenter,
                      colors: isHot
                          ? const [
                              DeutschMateColors.royalBlue,
                              DeutschMateColors.crimson,
                            ]
                          : [
                              DeutschMateColors.royalBlue.withValues(alpha: 0.45),
                              DeutschMateColors.indigo.withValues(alpha: 0.45),
                            ],
                    ),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }

  Widget _buildWordMatchChip(WordPronunciationMatch w, bool isDark) {
    Color bg;
    Color fg;
    Color border;
    String suffix = '';

    switch (w.status) {
      case WordMatchStatus.matched:
        bg = DeutschMateColors.emerald.withValues(alpha: isDark ? 0.18 : 0.10);
        fg = isDark ? DeutschMateColors.emeraldLight : DeutschMateColors.emerald;
        border = DeutschMateColors.emerald.withValues(alpha: 0.45);
      case WordMatchStatus.close:
        bg = DeutschMateColors.amber.withValues(alpha: isDark ? 0.18 : 0.12);
        fg = isDark ? DeutschMateColors.amberLight : DeutschMateColors.amber;
        border = DeutschMateColors.amber.withValues(alpha: 0.45);
        if ((w.heardWord ?? '').isNotEmpty) {
          suffix = ' (heard: ${w.heardWord})';
        }
      case WordMatchStatus.missing:
        bg = DeutschMateColors.crimson.withValues(alpha: isDark ? 0.18 : 0.10);
        fg = DeutschMateColors.crimson;
        border = DeutschMateColors.crimson.withValues(alpha: 0.45);
        suffix = ' (missed)';
      case WordMatchStatus.extra:
        bg = (isDark ? DeutschMateColors.darkNested : DeutschMateColors.lightSubtle);
        fg = isDark ? DeutschMateColors.darkSecondary : DeutschMateColors.lightSecondary;
        border = isDark ? DeutschMateColors.darkBorder : DeutschMateColors.lightBorder;
        suffix = ' (extra)';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: border),
      ),
      child: Text(
        '${w.word}$suffix',
        style: TextStyle(
          fontSize: 12.5,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final prompt = pronunciationPrompts[_idx % pronunciationPrompts.length];
    final targetGerman = _activeGermanText(prompt);
    final isNonEnglish = appState.nativeLanguage.code != 'en';

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
      children: [
        // Header + Mode toggle
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Wrap(
                  spacing: 10,
                  runSpacing: 8,
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Pronunciation & Voice Studio',
                          style: TextStyle(
                              fontSize: 18, fontWeight: FontWeight.w800),
                        ),
                        Text(
                          isNonEnglish
                              ? 'Feedback in English + ${appState.nativeLanguage.flag} ${appState.nativeLanguage.name}'
                              : 'Direct German voice capture, playback & feedback',
                          style: TextStyle(
                            fontSize: 12.5,
                            color: isDark
                                ? DeutschMateColors.darkMuted
                                : DeutschMateColors.lightMuted,
                          ),
                        ),
                      ],
                    ),
                    const AudioSpeedBar(),
                  ],
                ),
                const SizedBox(height: 14),
                // Preset vs Custom Switcher
                SegmentedButton<bool>(
                  segments: const [
                    ButtonSegment<bool>(
                      value: false,
                      icon: Icon(Icons.list_alt_rounded, size: 17),
                      label: Text('Preset Drills'),
                    ),
                    ButtonSegment<bool>(
                      value: true,
                      icon: Icon(Icons.edit_note_rounded, size: 17),
                      label: Text('Custom Phrase'),
                    ),
                  ],
                  selected: {_useCustom},
                  onSelectionChanged: (s) {
                    setState(() => _useCustom = s.first);
                    unawaited(_resetAttempt());
                  },
                ),
                const SizedBox(height: 14),
                if (_useCustom) ...[
                  TextField(
                    controller: _customPhraseCtrl,
                    minLines: 2,
                    maxLines: 3,
                    onChanged: (_) => setState(() {}),
                    decoration: const InputDecoration(
                      labelText: 'Custom German Sentence',
                      hintText: 'Type any German sentence you want to practice...',
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß']
                        .map(
                          (ch) => ActionChip(
                            label: Text(
                              ch,
                              style: const TextStyle(fontWeight: FontWeight.w800),
                            ),
                            onPressed: () => _insertUmlaut(ch),
                          ),
                        )
                        .toList(),
                  ),
                ] else ...[
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: List.generate(pronunciationPrompts.length, (i) {
                        final p = pronunciationPrompts[i];
                        final selected = i == (_idx % pronunciationPrompts.length);
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text('${p.level} · Drill ${i + 1}'),
                            selected: selected,
                            onSelected: (_) {
                              setState(() => _idx = i);
                              unawaited(_resetAttempt());
                            },
                          ),
                        );
                      }),
                    ),
                  ),
                ],
                const Divider(height: 24),
                // Active Target Phrase Display
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _useCustom
                                ? 'CUSTOM GERMAN PHRASE'
                                : '${prompt.level} TARGET GERMAN PHRASE',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.6,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            targetGerman,
                            style: const TextStyle(
                                fontSize: 20, fontWeight: FontWeight.w800),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _useCustom
                                ? GeminiApiService.estimateGermanIpa(targetGerman)
                                : prompt.phonetic,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: DeutschMateColors.royalBlue,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          if (!_useCustom) ...[
                            const SizedBox(height: 4),
                            Text(
                              prompt.english,
                              style: TextStyle(
                                fontSize: 13.5,
                                color: isDark
                                    ? DeutschMateColors.darkSecondary
                                    : DeutschMateColors.lightSecondary,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    SpeakButton(
                      text: targetGerman,
                      utteranceId: 'pron_${prompt.id}_${_useCustom ? "c" : "p"}',
                      label: 'Hear Model',
                    ),
                  ],
                ),
                if (!_useCustom) ...[
                  const SizedBox(height: 12),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.amber.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      'Articulation Tip: ${prompt.focusTip}',
                      style: const TextStyle(fontSize: 13),
                    ),
                  ),
                ],
                const SizedBox(height: 16),

                // Live Waveform Visualizer + Status Bar
                Row(
                  children: [
                    Icon(
                      _phase == _PracticePhase.recording
                          ? Icons.fiber_manual_record_rounded
                          : Icons.graphic_eq_rounded,
                      size: 18,
                      color: _phase == _PracticePhase.recording
                          ? DeutschMateColors.crimson
                          : DeutschMateColors.royalBlue,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      _phase == _PracticePhase.recording
                          ? 'Recording German WAV (16 kHz)...'
                          : (_recorded != null
                              ? 'Recorded ${(_recorded!.durationMs / 1000).toStringAsFixed(1)}s on-device'
                              : 'Ready to record your pronunciation'),
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const Spacer(),
                    Text(
                      _formatElapsed(_elapsedSec),
                      style: AppTheme.tabularStyle.copyWith(
                        fontWeight: FontWeight.w800,
                        fontSize: 13.5,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                _buildWaveform(isDark),
                const SizedBox(height: 14),

                // Phase Controls
                if (_phase == _PracticePhase.idle) ...[
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: DeutschMateColors.crimson,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(
                              horizontal: 18, vertical: 12),
                        ),
                        onPressed: _startRecording,
                        icon: const Icon(Icons.mic_rounded),
                        label: const Text('Record Pronunciation'),
                      ),
                      OutlinedButton.icon(
                        onPressed: () {
                          setState(() => _idx++);
                          unawaited(_resetAttempt());
                        },
                        icon: const Icon(Icons.skip_next_rounded),
                        label: const Text('Next Phrase'),
                      ),
                    ],
                  ),
                ] else if (_phase == _PracticePhase.recording) ...[
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: DeutschMateColors.royalBlue,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: _stopRecording,
                        icon: const Icon(Icons.stop_rounded),
                        label: const Text('Stop Recording'),
                      ),
                      OutlinedButton(
                        onPressed: _cancelRecording,
                        child: const Text('Cancel'),
                      ),
                    ],
                  ),
                ] else if (_phase == _PracticePhase.recordedReview ||
                    _phase == _PracticePhase.submitting) ...[
                  Wrap(
                    spacing: 10,
                    runSpacing: 8,
                    children: [
                      OutlinedButton.icon(
                        onPressed: _phase == _PracticePhase.submitting
                            ? null
                            : _togglePlayRecorded,
                        icon: Icon(_isPlayingReview
                            ? Icons.stop_circle_outlined
                            : Icons.play_arrow_rounded),
                        label: Text(
                            _isPlayingReview ? 'Stop Playback' : 'Play My Audio'),
                      ),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: DeutschMateColors.emerald,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: _phase == _PracticePhase.submitting
                            ? null
                            : () => _submitRecordingForAssessment(
                                appState, prompt),
                        icon: _phase == _PracticePhase.submitting
                            ? const SizedBox(
                                width: 16,
                                height: 16,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.auto_awesome_rounded),
                        label: Text(_phase == _PracticePhase.submitting
                            ? 'Assessing...'
                            : 'Evaluate Pronunciation'),
                      ),
                      TextButton.icon(
                        onPressed: _phase == _PracticePhase.submitting
                            ? null
                            : () => unawaited(_resetAttempt()),
                        icon: const Icon(Icons.refresh_rounded, size: 18),
                        label: const Text('Re-record'),
                      ),
                    ],
                  ),
                ] else if (_phase == _PracticePhase.permissionDenied ||
                    _phase == _PracticePhase.error) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: (_phase == _PracticePhase.permissionDenied
                              ? DeutschMateColors.amber
                              : DeutschMateColors.crimson)
                          .withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: (_phase == _PracticePhase.permissionDenied
                                ? DeutschMateColors.amber
                                : DeutschMateColors.crimson)
                            .withValues(alpha: 0.45),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _phase == _PracticePhase.permissionDenied
                              ? 'Microphone Permission / Input Notice'
                              : 'Recording Notice',
                          style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            fontSize: 13.5,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _errorMessage ?? 'Unable to access device microphone.',
                          style: const TextStyle(fontSize: 12.5),
                        ),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          children: [
                            FilledButton.tonalIcon(
                              onPressed: _startRecording,
                              icon: const Icon(Icons.refresh_rounded, size: 17),
                              label: const Text('Retry Mic'),
                            ),
                            OutlinedButton(
                              onPressed: () => unawaited(_resetAttempt()),
                              child: const Text('Reset'),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: 12),
                // Fallback / Quick Dictation Alignment Check (for headless tests or silent environments)
                ExpansionTile(
                  tilePadding: EdgeInsets.zero,
                  title: const Text(
                    'Word-Alignment Quick Check (Dictation / Text)',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  subtitle: const Text(
                    'Paste or dictate what your device heard to inspect word-by-word accuracy',
                    style: TextStyle(fontSize: 11.5),
                  ),
                  children: [
                    TextField(
                      controller: _transcriptCheckCtrl,
                      decoration: const InputDecoration(
                        hintText: 'e.g. Guten Morgen ich möchte einen Kaffee',
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Align(
                      alignment: Alignment.centerRight,
                      child: FilledButton.tonal(
                        onPressed: () => _evaluateTypedCheck(appState, prompt),
                        child: const Text('Compare Against Target'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(
                      Icons.verified_user_outlined,
                      size: 16,
                      color: DeutschMateColors.emerald,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        'Privacy: Recordings stay in temporary on-device cache only and are never saved to Firestore or Cloud Storage.',
                        style: TextStyle(
                          fontSize: 11.5,
                          color: isDark
                              ? DeutschMateColors.darkMuted
                              : DeutschMateColors.lightMuted,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),

        // Assessment Result Card
        if (_result != null) ...[
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(
                        _result!.accuracyScore >= 80
                            ? Icons.check_circle_rounded
                            : Icons.analytics_rounded,
                        color: _result!.accuracyScore >= 80
                            ? DeutschMateColors.emerald
                            : DeutschMateColors.amber,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _result!.statusLabel == 'NoMatch'
                                  ? 'No Clear Speech Detected'
                                  : 'Pronunciation Scorecard',
                              style: const TextStyle(
                                fontSize: 16.5,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            Text(
                              _result!.engineLabel,
                              style: TextStyle(
                                fontSize: 11.5,
                                color: isDark
                                    ? DeutschMateColors.darkMuted
                                    : DeutschMateColors.lightMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      if (_recorded != null)
                        IconButton(
                          tooltip:
                              _isPlayingReview ? 'Stop My Audio' : 'Play My Audio',
                          onPressed: _togglePlayRecorded,
                          icon: Icon(_isPlayingReview
                              ? Icons.stop_circle_rounded
                              : Icons.play_circle_fill_rounded),
                        ),
                      TextButton.icon(
                        onPressed: () => unawaited(_resetAttempt()),
                        icon: const Icon(Icons.replay_rounded, size: 17),
                        label: const Text('Retry'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: DeutschMateColors.royalBlue
                                .withValues(alpha: 0.10),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Word Match',
                                  style: TextStyle(fontSize: 11.5)),
                              Text(
                                '${_result!.accuracyScore}%',
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.royalBlue,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color:
                                DeutschMateColors.amber.withValues(alpha: 0.12),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Completeness',
                                  style: TextStyle(fontSize: 11.5)),
                              Text(
                                '${_result!.completenessScore}%',
                                style: const TextStyle(
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.amber,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                  if (_result!.recognizedText.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Text(
                      'RECOGNIZED SPEECH',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: isDark
                            ? DeutschMateColors.darkNested
                            : DeutschMateColors.lightSubtle,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        _result!.recognizedText,
                        style: const TextStyle(
                            fontSize: 14, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                  if (_result!.words.isNotEmpty) ...[
                    const SizedBox(height: 12),
                    const Text(
                      'WORD-BY-WORD ALIGNMENT',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: _result!.words
                          .map((w) => _buildWordMatchChip(w, isDark))
                          .toList(),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color:
                          DeutschMateColors.royalBlue.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'English Coaching Feedback',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.royalBlue,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(_result!.feedbackEnglish,
                            style: const TextStyle(fontSize: 13)),
                      ],
                    ),
                  ),
                  if (isNonEnglish && _result!.feedbackNative.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: DeutschMateColors.amber.withValues(alpha: 0.10),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${appState.nativeLanguage.name} Feedback',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: DeutschMateColors.amber,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(_result!.feedbackNative,
                              style: const TextStyle(fontSize: 13)),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 10),
                  Text(
                    'Mouth & Articulation Focus: ${_result!.mouthTip}',
                    style: TextStyle(
                      fontSize: 12.5,
                      color: isDark
                          ? DeutschMateColors.darkSecondary
                          : DeutschMateColors.lightSecondary,
                    ),
                  ),
                  if (_result!.focusSounds.isNotEmpty) ...[
                    const SizedBox(height: 8),
                    ..._result!.focusSounds.map(
                      (tip) => Padding(
                        padding: const EdgeInsets.only(top: 3),
                        child: Text('• $tip',
                            style: const TextStyle(fontSize: 12.5)),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}

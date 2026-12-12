import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../data/seed_exams.dart';
import '../models/course_models.dart';
import '../models/exam_models.dart';
import '../services/gemini_api_service.dart';
import '../services/voice_recorder_service.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/listening_picture_hint.dart';

class PracticeExamScreen extends StatefulWidget {
  const PracticeExamScreen({super.key});

  @override
  State<PracticeExamScreen> createState() => _PracticeExamScreenState();
}

class _PracticeExamScreenState extends State<PracticeExamScreen> {
  String _activeModule = 'hoeren'; // 'hoeren' | 'lesen' | 'schreiben' | 'sprechen'
  final Map<String, int> _selectedAnswers = {};
  final Map<String, int> _replayCounts = {};
  final Map<String, bool> _revealedTranscripts = {};
  ExamEvaluation? _latestEval;

  // Schreiben
  int _selectedWritingIdx = 0;
  final _writingCtrl = TextEditingController();
  String? _photoBase64;
  bool _gradingWriting = false;
  WritingAssessResponse? _writingFeedback;

  // Sprechen rehearsal timer, voice recorder & guided checklist
  int _selectedSpeakingIdx = 0;
  final Set<String> _checkedSpeakingPoints = {};
  Timer? _speakingTimer;
  int _speakingSecondsRemaining = 0;
  bool _speakingTimerRunning = false;
  final VoiceRecorderService _speakingRecorder = VoiceRecorderService();
  bool _speakingRecording = false;
  bool _speakingPlaying = false;
  double _speakingLevel01 = 0.15;
  int _speakingElapsedSec = 0;
  VoiceRecordingResult? _speakingRecordedAudio;
  String? _speakingRecordNotice;

  @override
  void dispose() {
    _speakingTimer?.cancel();
    unawaited(_speakingRecorder.dispose());
    _writingCtrl.dispose();
    super.dispose();
  }

  void _startSpeakingTimer(int targetSeconds) {
    _speakingTimer?.cancel();
    setState(() {
      _speakingSecondsRemaining = targetSeconds;
      _speakingTimerRunning = true;
    });
    _speakingTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_speakingSecondsRemaining <= 1) {
        timer.cancel();
        setState(() {
          _speakingSecondsRemaining = 0;
          _speakingTimerRunning = false;
        });
      } else {
        setState(() => _speakingSecondsRemaining--);
      }
    });
  }

  void _stopSpeakingTimer() {
    _speakingTimer?.cancel();
    setState(() => _speakingTimerRunning = false);
  }

  Future<void> _toggleSpeakingRecord(int targetSeconds) async {
    if (_speakingRecording) {
      try {
        final res = await _speakingRecorder.stopRecording();
        _stopSpeakingTimer();
        if (!mounted) return;
        setState(() {
          _speakingRecording = false;
          _speakingRecordedAudio = res;
          _speakingLevel01 = 0.15;
          _speakingRecordNotice =
              'Recorded ${(res.durationMs / 1000).toStringAsFixed(1)}s on-device.';
        });
      } catch (e) {
        if (!mounted) return;
        setState(() {
          _speakingRecording = false;
          _speakingRecordNotice = e.toString();
        });
      }
      return;
    }

    await _speakingRecorder.stopPlayback();
    if (_speakingRecordedAudio != null) {
      await _speakingRecorder.deleteRecordingFile(_speakingRecordedAudio!.filePath);
    }
    try {
      setState(() {
        _speakingPlaying = false;
        _speakingRecordedAudio = null;
        _speakingRecordNotice = null;
        _speakingElapsedSec = 0;
      });
      await _speakingRecorder.startRecording(
        onAmplitude: (lvl) {
          if (mounted) setState(() => _speakingLevel01 = lvl);
        },
        onElapsedSeconds: (s) {
          if (mounted) setState(() => _speakingElapsedSec = s);
        },
      );
      if (!mounted) return;
      _startSpeakingTimer(targetSeconds);
      setState(() => _speakingRecording = true);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _speakingRecording = false;
        _speakingRecordNotice = e.toString();
      });
    }
  }

  Future<void> _togglePlaySpeakingRecording() async {
    final rec = _speakingRecordedAudio;
    if (rec == null) return;
    if (_speakingPlaying) {
      await _speakingRecorder.stopPlayback();
      if (mounted) setState(() => _speakingPlaying = false);
      return;
    }
    setState(() => _speakingPlaying = true);
    try {
      await _speakingRecorder.playFile(
        rec.filePath,
        onCompleted: () {
          if (mounted) setState(() => _speakingPlaying = false);
        },
      );
    } catch (_) {
      if (mounted) setState(() => _speakingPlaying = false);
    }
  }

  void _insertUmlaut(String ch) {
    final text = _writingCtrl.text;
    final sel = _writingCtrl.selection;
    final pos = sel.isValid ? sel.start : text.length;
    final updated = text.substring(0, pos) + ch + text.substring(pos);
    _writingCtrl.value = TextEditingValue(
      text: updated,
      selection: TextSelection.collapsed(offset: pos + ch.length),
    );
  }

  Future<void> _pickHandwrittenPhoto() async {
    try {
      final picker = ImagePicker();
      final xfile = await picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 80,
      );
      if (xfile == null) return;
      final bytes = await xfile.readAsBytes();
      setState(() => _photoBase64 = base64Encode(bytes));
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final levelCode = appState.activeLevel.code;
    final pack = getExamPackForLevel(levelCode, appState.selectedExamBoard);
    final readiness = appState.moduleReadiness;
    final tts = appState.audioService;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // Readiness Hero & Goethe / telc Switcher (Strict 0% initial baseline!)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            pack.boardSubtitle,
                            style: const TextStyle(
                                fontSize: 17, fontWeight: FontWeight.w800),
                          ),
                          Text(
                            pack.difficultySummary,
                            style: const TextStyle(
                                fontSize: 12, color: Colors.grey),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          '${readiness.overallReadiness}%',
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.crimson,
                          ),
                        ),
                        const Text('Readiness', style: TextStyle(fontSize: 11)),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    ChoiceChip(
                      label: const Text('Goethe-Zertifikat'),
                      selected: appState.selectedExamBoard == 'goethe',
                      onSelected: (_) => appState.setExamBoard('goethe'),
                    ),
                    const SizedBox(width: 8),
                    ChoiceChip(
                      label: const Text('telc Deutsch'),
                      selected: appState.selectedExamBoard == 'telc',
                      onSelected: (_) => appState.setExamBoard('telc'),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _ModuleChip(
                      label: 'Hören (${readiness.hoeren}%)',
                      selected: _activeModule == 'hoeren',
                      onTap: () => setState(() {
                        _activeModule = 'hoeren';
                        _latestEval = null;
                      }),
                    ),
                    _ModuleChip(
                      label: 'Lesen (${readiness.lesen}%)',
                      selected: _activeModule == 'lesen',
                      onTap: () => setState(() {
                        _activeModule = 'lesen';
                        _latestEval = null;
                      }),
                    ),
                    _ModuleChip(
                      label: 'Schreiben (${readiness.schreiben}%)',
                      selected: _activeModule == 'schreiben',
                      onTap: () => setState(() => _activeModule = 'schreiben'),
                    ),
                    _ModuleChip(
                      label: 'Sprechen (${readiness.sprechen}%)',
                      selected: _activeModule == 'sprechen',
                      onTap: () => setState(() => _activeModule = 'sprechen'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        if (_activeModule == 'hoeren' || _activeModule == 'lesen') ...[
          Builder(builder: (_) {
            final questions =
                _activeModule == 'hoeren' ? pack.hoeren : pack.lesen;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_activeModule == 'hoeren')
                  const Padding(
                    padding: EdgeInsets.only(bottom: 10),
                    child: AudioSpeedBar(),
                  ),
                ...questions.map((q) {
                  final replaysUsed = _replayCounts[q.id] ?? 0;
                  final transcriptVisible = _revealedTranscripts[q.id] ?? false;
                  return Card(
                    margin: const EdgeInsets.only(bottom: 12),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${q.module} · ${q.points} pts',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w800,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                          const SizedBox(height: 6),
                          if (q.sectionType == 'hoeren' &&
                              q.pictureHintId != null) ...[
                            ListeningPictureHint(sceneId: q.pictureHintId!),
                            const SizedBox(height: 10),
                            Row(
                              children: [
                                ElevatedButton.icon(
                                  onPressed: replaysUsed >= q.maxReplays
                                      ? null
                                      : () {
                                          setState(() {
                                            _replayCounts[q.id] =
                                                replaysUsed + 1;
                                          });
                                          tts.speakGerman(
                                            q.audioTranscript,
                                            utteranceId: 'exam_${q.id}',
                                          );
                                        },
                                  icon: const Icon(Icons.play_arrow_rounded),
                                  label: Text(
                                    'Play Audio (${q.maxReplays - replaysUsed} left)',
                                  ),
                                ),
                                const SizedBox(width: 8),
                                TextButton(
                                  onPressed: () => setState(() {
                                    _revealedTranscripts[q.id] =
                                        !transcriptVisible;
                                  }),
                                  child: Text(transcriptVisible
                                      ? 'Hide Script'
                                      : 'Transcript'),
                                ),
                              ],
                            ),
                            if (transcriptVisible)
                              Padding(
                                padding: const EdgeInsets.only(top: 8),
                                child: Text(
                                  q.audioTranscript,
                                  style: const TextStyle(
                                      fontSize: 13,
                                      fontStyle: FontStyle.italic),
                                ),
                              ),
                          ] else ...[
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: DeutschMateColors.royalBlue
                                    .withValues(alpha: 0.08),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(q.audioTranscript),
                            ),
                          ],
                          const SizedBox(height: 10),
                          Text(
                            q.prompt,
                            style: const TextStyle(
                                fontSize: 15, fontWeight: FontWeight.w800),
                          ),
                          Text(q.englishMeaning,
                              style: const TextStyle(
                                  fontSize: 12, color: Colors.grey)),
                          const SizedBox(height: 10),
                          ...List.generate(q.options.length, (i) {
                            final opt = q.options[i];
                            final picked = _selectedAnswers[q.id] == i;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 6),
                              child: OutlinedButton(
                                style: OutlinedButton.styleFrom(
                                  alignment: Alignment.centerLeft,
                                  backgroundColor: picked
                                      ? DeutschMateColors.royalBlue
                                          .withValues(alpha: 0.16)
                                      : null,
                                  side: BorderSide(
                                    color: picked
                                        ? DeutschMateColors.royalBlue
                                        : Colors.grey.withValues(alpha: 0.35),
                                  ),
                                ),
                                onPressed: () =>
                                    setState(() => _selectedAnswers[q.id] = i),
                                child: Text(
                                    '${opt.letter}. ${opt.title} (${opt.subtitle})'),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  );
                }),
                ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: DeutschMateColors.crimson,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  onPressed: () {
                    final eval = evaluateExamSubmission(
                      questions: questions,
                      selectedAnswers: _selectedAnswers,
                      examTitle:
                          '${pack.boardSubtitle} · ${_activeModule.toUpperCase()}',
                    );
                    appState.recordExamEvaluation(
                      sectionType: _activeModule,
                      eval: eval,
                    );
                    setState(() => _latestEval = eval);
                  },
                  icon: const Icon(Icons.grading_rounded),
                  label: const Text('Submit & View 3-Teile Scorecard'),
                ),
                if (_latestEval != null) ...[
                  const SizedBox(height: 12),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Score: ${_latestEval!.score}/${_latestEval!.maxScore} (${_latestEval!.percentage}%) · ${_latestEval!.passed ? "PASSED" : "NEEDS REVIEW"}',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: _latestEval!.passed
                                  ? DeutschMateColors.emerald
                                  : DeutschMateColors.crimson,
                            ),
                          ),
                          const SizedBox(height: 8),
                          ..._latestEval!.teilBreakdown.map((b) => Text(
                              '${b.part}: ${b.correctCount}/${b.totalCount} (${b.percentage}%)')),
                          if (_latestEval!.mistakes.isNotEmpty) ...[
                            const Divider(height: 18),
                            const Text('Mistake Review:',
                                style: TextStyle(fontWeight: FontWeight.w800)),
                            ..._latestEval!.mistakes.map((m) => Padding(
                                  padding: const EdgeInsets.only(top: 6),
                                  child: Text(
                                    'Q${m.questionNumber}: Your answer "${m.userAnswer}" -> Correct "${m.correctAnswer}"',
                                    style: const TextStyle(fontSize: 12.5),
                                  ),
                                )),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
              ],
            );
          }),
        ] else if (_activeModule == 'schreiben') ...[
          Builder(builder: (_) {
            final task = pack.schreiben[_selectedWritingIdx % pack.schreiben.length];
            return Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      children: List.generate(pack.schreiben.length, (i) {
                        return ChoiceChip(
                          label: Text(pack.schreiben[i].part),
                          selected: _selectedWritingIdx == i,
                          onSelected: (_) => setState(() {
                            _selectedWritingIdx = i;
                            _writingFeedback = null;
                          }),
                        );
                      }),
                    ),
                    const SizedBox(height: 10),
                    Text(task.title,
                        style: const TextStyle(
                            fontSize: 16, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text(task.germanPrompt),
                    Text(task.englishMeaning,
                        style:
                            const TextStyle(fontSize: 12, color: Colors.grey)),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: ['ä', 'ö', 'ü', 'Ä', 'Ö', 'Ü', 'ß', '€']
                          .map((ch) => ActionChip(
                                label: Text(ch,
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w800)),
                                onPressed: () => _insertUmlaut(ch),
                              ))
                          .toList(),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _writingCtrl,
                      minLines: 5,
                      maxLines: 8,
                      decoration: const InputDecoration(
                        hintText: 'Write your German response here...',
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      alignment: WrapAlignment.spaceBetween,
                      children: [
                        OutlinedButton.icon(
                          onPressed: _pickHandwrittenPhoto,
                          icon: const Icon(Icons.photo_camera_outlined,
                              size: 18),
                          label: Text(_photoBase64 == null
                              ? 'Attach Handwritten Photo'
                              : 'Photo Attached ✓'),
                        ),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: DeutschMateColors.crimson,
                            foregroundColor: Colors.white,
                          ),
                          onPressed: _gradingWriting
                              ? null
                              : () async {
                                  setState(() => _gradingWriting = true);
                                  try {
                                    final res = await appState.apiService
                                        .assessWriting(
                                      taskTitle: task.title,
                                      taskPrompt: task.germanPrompt,
                                      checklist: task.checklist,
                                      maxScore: task.points,
                                      germanText: _writingCtrl.text,
                                      imageBase64: _photoBase64,
                                      nativeLanguageCode:
                                          appState.profile.nativeLanguageCode,
                                      nativeLanguageName:
                                          appState.profile.nativeLanguageName,
                                    );
                                    final pct =
                                        ((res.score / task.points) * 100)
                                            .round();
                                    appState.recordWritingScore(
                                      pct,
                                      examTitle:
                                          '${pack.boardSubtitle} · SCHREIBEN (${task.part})',
                                      score: res.score,
                                      maxScore: task.points,
                                    );
                                    setState(() => _writingFeedback = res);
                                  } finally {
                                    setState(() => _gradingWriting = false);
                                  }
                                },
                          child: Text(_gradingWriting
                              ? 'Grading...'
                              : 'Grade Schreiben'),
                        ),
                      ],
                    ),
                    if (_writingFeedback != null) ...[
                      const Divider(height: 22),
                      Text(
                        'Score: ${_writingFeedback!.score}/${task.points}',
                        style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.emerald),
                      ),
                      const SizedBox(height: 4),
                      Text(_writingFeedback!.englishFeedback),
                      if (_writingFeedback!.corrections.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        ..._writingFeedback!.corrections
                            .map((c) => Text('• $c')),
                      ],
                    ],
                  ],
                ),
              ),
            );
          }),
        ] else ...[
          Builder(builder: (_) {
            final sp = pack.sprechen[_selectedSpeakingIdx % pack.sprechen.length];
            final checkedCount = sp.guidedPoints
                .where((p) => _checkedSpeakingPoints.contains('${sp.id}_$p'))
                .length;
            final estScore = ((checkedCount / sp.guidedPoints.length) * 100)
                .round()
                .clamp(65, 100);
            return Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      children: List.generate(pack.sprechen.length, (i) {
                        return ChoiceChip(
                          label: Text(pack.sprechen[i].part),
                          selected: _selectedSpeakingIdx == i,
                          onSelected: (_) {
                            _stopSpeakingTimer();
                            setState(() => _selectedSpeakingIdx = i);
                          },
                        );
                      }),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: Text(sp.title,
                              style: const TextStyle(
                                  fontSize: 16, fontWeight: FontWeight.w800)),
                        ),
                        if (_speakingTimerRunning ||
                            _speakingSecondsRemaining > 0)
                          Chip(
                            backgroundColor: DeutschMateColors.crimson
                                .withValues(alpha: 0.14),
                            label: Text(
                              '${_speakingSecondsRemaining}s left',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                color: DeutschMateColors.crimson,
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(sp.germanPrompt),
                    const SizedBox(height: 10),
                    const Text(
                      'Guided Points Checklist (Tap as you cover each point):',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: sp.guidedPoints.map((p) {
                        final key = '${sp.id}_$p';
                        final checked = _checkedSpeakingPoints.contains(key);
                        return FilterChip(
                          label: Text(p),
                          selected: checked,
                          onSelected: (v) => setState(() {
                            if (v) {
                              _checkedSpeakingPoints.add(key);
                            } else {
                              _checkedSpeakingPoints.remove(key);
                            }
                          }),
                        );
                      }).toList(),
                    ),
                    const Divider(height: 20),
                    const Text('Sample Examiner Response:',
                        style: TextStyle(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    Text(sp.sampleResponseGerman),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        SpeakButton(
                          text: sp.sampleResponseGerman,
                          utteranceId: 'sp_${sp.id}',
                          label: 'Listen to Sample',
                        ),
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: _speakingRecording
                                ? DeutschMateColors.royalBlue
                                : DeutschMateColors.crimson,
                            foregroundColor: Colors.white,
                          ),
                          onPressed: () => _toggleSpeakingRecord(sp.targetSeconds),
                          icon: Icon(_speakingRecording
                              ? Icons.stop_rounded
                              : Icons.mic_rounded),
                          label: Text(_speakingRecording
                              ? 'Stop Mic (${_speakingElapsedSec}s)'
                              : 'Record Answer'),
                        ),
                        if (_speakingRecordedAudio != null && !_speakingRecording)
                          OutlinedButton.icon(
                            onPressed: _togglePlaySpeakingRecording,
                            icon: Icon(_speakingPlaying
                                ? Icons.stop_circle_outlined
                                : Icons.play_arrow_rounded),
                            label: Text(_speakingPlaying
                                ? 'Stop Playback'
                                : 'Play My Answer'),
                          ),
                        OutlinedButton.icon(
                          onPressed: () {
                            if (_speakingTimerRunning) {
                              _stopSpeakingTimer();
                            } else {
                              _startSpeakingTimer(sp.targetSeconds);
                            }
                          },
                          icon: Icon(_speakingTimerRunning
                              ? Icons.pause_rounded
                              : Icons.timer_rounded),
                          label: Text(_speakingTimerRunning
                              ? 'Pause Timer'
                              : 'Start ${sp.targetSeconds}s Timer'),
                        ),
                        ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: DeutschMateColors.emerald,
                            foregroundColor: Colors.white,
                          ),
                          onPressed: () {
                            _stopSpeakingTimer();
                            appState.recordSpeakingScore(
                              estScore,
                              examTitle:
                                  '${pack.boardSubtitle} · SPRECHEN (${sp.part})',
                            );
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                content: Text(
                                    'Sprechen rehearsal logged ($estScore% readiness)!'),
                              ),
                            );
                          },
                          child: const Text('Complete Rehearsal'),
                        ),
                      ],
                    ),
                    if (_speakingRecording || _speakingRecordNotice != null) ...[
                      const SizedBox(height: 10),
                      if (_speakingRecording)
                        ClipRRect(
                          borderRadius: BorderRadius.circular(99),
                          child: LinearProgressIndicator(
                            value: _speakingLevel01,
                            minHeight: 8,
                            color: DeutschMateColors.crimson,
                          ),
                        ),
                      if (_speakingRecordNotice != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 6),
                          child: Text(
                            _speakingRecordNotice!,
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                    ],
                  ],
                ),
              ),
            );
          }),
        ],
        if (appState.examAttempts.isNotEmpty) ...[
          const SizedBox(height: 18),
          const Text(
            'Recent Exam Attempt History',
            style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          ...appState.examAttempts.take(8).map((a) {
            return Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: Icon(
                  a.passed
                      ? Icons.verified_rounded
                      : Icons.pending_actions_rounded,
                  color: a.passed
                      ? DeutschMateColors.emerald
                      : DeutschMateColors.crimson,
                ),
                title: Text(
                  a.examTitle,
                  style: const TextStyle(
                      fontSize: 13.5, fontWeight: FontWeight.w700),
                ),
                subtitle: Text(
                  '${a.score}/${a.maxScore} (${a.percentage}%) · ${a.passed ? "Passed" : "Review"}',
                ),
              ),
            );
          }),
        ],
      ],
    );
  }
}

class _ModuleChip extends StatelessWidget {
  final String label;
  final bool selected;
  final VoidCallback onTap;

  const _ModuleChip({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(label, style: const TextStyle(fontSize: 12)),
      selected: selected,
      onSelected: (_) => onTap(),
    );
  }
}

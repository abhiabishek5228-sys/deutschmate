import 'dart:async';
import 'dart:collection';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';

/// Fast, non-overlapping single-voice Android/iOS TTS controller for DeutschMate.
/// Ensures:
/// 1. Only one utterance plays at a time (hard stop/reset before starting new clip).
/// 2. Pre-warmed German (`de-DE`) speech engine with saved `0.7x / 1.0x / 1.15x` rate.
/// 3. Sequential sentence-by-sentence playback pipeline for Klara live streaming
///    and full Alphabet A–Z / Numbers 0–20 audio drills.
class TtsAudioService {
  final FlutterTts _tts = FlutterTts();

  final ValueNotifier<String?> activeUtteranceId = ValueNotifier<String?>(null);
  final ValueNotifier<bool> isSpeaking = ValueNotifier<bool>(false);
  final ValueNotifier<double> speechRate = ValueNotifier<double>(1.0);

  bool _initialized = false;
  int _generation = 0;

  final Queue<_QueuedSentence> _sentenceQueue = Queue<_QueuedSentence>();
  bool _drainingQueue = false;
  int _pipelineGeneration = 0;

  Future<void> prewarm() async {
    if (_initialized) return;
    _initialized = true;
    try {
      await _tts.setLanguage('de-DE');
      await _tts.awaitSpeakCompletion(true);
      await _tts.setVolume(1.0);
      await _tts.setPitch(1.0);
      await _tts.setSpeechRate(_mapRateToPlugin(speechRate.value));
      _tts.setCompletionHandler(() {
        if (!_drainingQueue) {
          isSpeaking.value = false;
          activeUtteranceId.value = null;
        }
      });
      _tts.setCancelHandler(() {
        isSpeaking.value = false;
        activeUtteranceId.value = null;
      });
      _tts.setErrorHandler((_) {
        isSpeaking.value = false;
        activeUtteranceId.value = null;
      });
    } catch (_) {
      // Fallback silently if device TTS engine initializes lazily
    }
  }

  double _mapRateToPlugin(double userRate) {
    // flutter_tts uses ~0.48–0.50 for natural normal German cadence on Android/iOS.
    if (userRate <= 0.75) return 0.36;
    if (userRate >= 1.12) return 0.58;
    return 0.48;
  }

  Future<void> setSpeechRate(double rate) async {
    speechRate.value = rate;
    await prewarm();
    try {
      await _tts.setSpeechRate(_mapRateToPlugin(rate));
    } catch (_) {}
  }

  Future<void> stopAll() async {
    _generation++;
    _pipelineGeneration++;
    _sentenceQueue.clear();
    _drainingQueue = false;
    isSpeaking.value = false;
    activeUtteranceId.value = null;
    try {
      await _tts.stop();
    } catch (_) {}
  }

  /// Speaks a single German utterance cleanly, canceling any prior active audio.
  Future<void> speakGerman(
    String text, {
    String? utteranceId,
    double? overrideRate,
    bool raceRemoteWarmup = false, // kept for backward signature compatibility
  }) async {
    final clean = text.trim();
    if (clean.isEmpty) return;

    await stopAll();
    final runId = _generation;

    await prewarm();
    if (runId != _generation) return;

    activeUtteranceId.value = utteranceId ?? clean;
    isSpeaking.value = true;

    try {
      await _tts.setLanguage('de-DE');
      await _tts.setSpeechRate(
        _mapRateToPlugin(overrideRate ?? speechRate.value),
      );
      if (runId != _generation) return;
      await _tts.speak(clean);
    } catch (_) {
      // Ensure state never sticks on device engine issues
    } finally {
      if (runId == _generation) {
        isSpeaking.value = false;
        activeUtteranceId.value = null;
      }
    }
  }

  /// Speaks an ordered sequence (e.g., all 30 German letters or numbers 0–20)
  /// without overlapping, cleanly highlighting progress via `utteranceId`.
  Future<void> playSequence(
    List<String> items, {
    String? sequenceId,
  }) async {
    final cleanItems =
        items.map((e) => e.trim()).where((e) => e.isNotEmpty).toList();
    if (cleanItems.isEmpty) return;

    final pid = startSentencePipeline(utteranceId: sequenceId ?? 'sequence');
    for (final item in cleanItems) {
      if (pid != _pipelineGeneration) break;
      enqueuePipelineSentence(
        pid,
        item,
        utteranceId: sequenceId ?? item,
      );
    }
  }

  /// Starts a fresh pipelined sentence session for Klara streaming responses.
  int startSentencePipeline({String? utteranceId}) {
    _generation++;
    _pipelineGeneration++;
    _sentenceQueue.clear();
    _drainingQueue = false;
    try {
      _tts.stop();
    } catch (_) {}
    activeUtteranceId.value = utteranceId;
    return _pipelineGeneration;
  }

  /// Enqueues an incoming complete German sentence from Klara's stream so audio
  /// starts speaking sentence 0 while sentence 1+ are still generating.
  void enqueuePipelineSentence(
    int pipelineId,
    String sentence, {
    String? utteranceId,
  }) {
    final clean = sentence.trim();
    if (clean.isEmpty || pipelineId != _pipelineGeneration) return;
    _sentenceQueue.add(
      _QueuedSentence(text: clean, utteranceId: utteranceId),
    );
    if (!_drainingQueue) {
      unawaited(_drainSentenceQueue(pipelineId));
    }
  }

  Future<void> _drainSentenceQueue(int pipelineId) async {
    if (_drainingQueue) return;
    _drainingQueue = true;
    await prewarm();

    try {
      while (_sentenceQueue.isNotEmpty && pipelineId == _pipelineGeneration) {
        final item = _sentenceQueue.removeFirst();
        if (pipelineId != _pipelineGeneration) break;

        activeUtteranceId.value = item.utteranceId ?? item.text;
        isSpeaking.value = true;
        await _tts.setLanguage('de-DE');
        await _tts.setSpeechRate(_mapRateToPlugin(speechRate.value));
        await _tts.speak(item.text);
      }
    } catch (_) {
    } finally {
      _drainingQueue = false;
      if (pipelineId == _pipelineGeneration && _sentenceQueue.isEmpty) {
        isSpeaking.value = false;
        activeUtteranceId.value = null;
      }
    }
  }

  void dispose() {
    stopAll();
    activeUtteranceId.dispose();
    isSpeaking.dispose();
    speechRate.dispose();
  }
}

class _QueuedSentence {
  final String text;
  final String? utteranceId;

  const _QueuedSentence({required this.text, this.utteranceId});
}

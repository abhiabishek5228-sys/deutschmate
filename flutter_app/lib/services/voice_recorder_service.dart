import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';
import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import '../utils/pronunciation_utils.dart';

enum VoiceRecorderFailureKind {
  permissionDenied,
  noMicrophone,
  unsupported,
  unknown,
}

class VoiceRecordingResult {
  final String filePath;
  final int durationMs;
  final Uint8List bytes;
  final String base64Audio;
  final String mimeType;
  final double averageEnergy01;

  const VoiceRecordingResult({
    required this.filePath,
    required this.durationMs,
    required this.bytes,
    required this.base64Audio,
    this.mimeType = 'audio/wav',
    this.averageEnergy01 = 0.35,
  });

  int get byteSize => bytes.length;
}

class VoiceRecorderException implements Exception {
  final VoiceRecorderFailureKind kind;
  final String message;

  const VoiceRecorderException(this.kind, this.message);

  @override
  String toString() => message;
}

/// On-device microphone WAV recorder & local review player for Android and iOS.
/// Keeps all temporary WAV files inside the app's temp cache directory and
/// exposes real-time normalized amplitude samples for waveform visualization.
class VoiceRecorderService {
  final AudioRecorder _recorder = AudioRecorder();
  final AudioPlayer _player = AudioPlayer();

  StreamSubscription<Amplitude>? _ampSub;
  StreamSubscription<void>? _playerCompleteSub;
  Timer? _elapsedTimer;

  DateTime? _startedAt;
  String? _activeFilePath;
  final List<double> _capturedSamples = [];
  bool _isRecording = false;
  bool _isPlaying = false;

  bool get isRecording => _isRecording;
  bool get isPlaying => _isPlaying;

  Future<void> startRecording({
    required void Function(double level01) onAmplitude,
    required void Function(int elapsedSeconds) onElapsedSeconds,
  }) async {
    await stopPlayback();
    await _cancelInternal(deleteLastFile: false);

    try {
      final permitted = await _recorder.hasPermission();
      if (!permitted) {
        throw const VoiceRecorderException(
          VoiceRecorderFailureKind.permissionDenied,
          'Microphone permission is required. Allow DeutschMate microphone access in system settings and try again.',
        );
      }

      final tempDir = await getTemporaryDirectory();
      final outPath =
          '${tempDir.path}/dm_voice_${DateTime.now().millisecondsSinceEpoch}.wav';

      _capturedSamples.clear();
      _activeFilePath = outPath;
      _startedAt = DateTime.now();
      _isRecording = true;

      await _recorder.start(
        const RecordConfig(
          encoder: AudioEncoder.wav,
          sampleRate: 16000,
          numChannels: 1,
          bitRate: 256000,
        ),
        path: outPath,
      );

      _ampSub = _recorder
          .onAmplitudeChanged(const Duration(milliseconds: 70))
          .listen((amp) {
        final level = normalizeAmplitudeDbTo01(amp.current);
        _capturedSamples.add(level);
        onAmplitude(level);
      });

      _elapsedTimer = Timer.periodic(const Duration(milliseconds: 250), (_) {
        if (_startedAt == null) return;
        final secs = DateTime.now().difference(_startedAt!).inSeconds;
        onElapsedSeconds(secs);
      });
    } on VoiceRecorderException {
      _isRecording = false;
      rethrow;
    } on MissingPluginException {
      _isRecording = false;
      throw const VoiceRecorderException(
        VoiceRecorderFailureKind.unsupported,
        'Native microphone recording plugin is unavailable on this runtime target.',
      );
    } on PlatformException catch (e) {
      _isRecording = false;
      final msg = (e.message ?? e.code).toLowerCase();
      if (msg.contains('perm') || msg.contains('denied')) {
        throw const VoiceRecorderException(
          VoiceRecorderFailureKind.permissionDenied,
          'Microphone permission was denied. Enable microphone access in Android/iOS Settings and try again.',
        );
      }
      if (msg.contains('device') || msg.contains('audio')) {
        throw const VoiceRecorderException(
          VoiceRecorderFailureKind.noMicrophone,
          'No active microphone input device was detected.',
        );
      }
      throw VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        e.message ?? 'Unable to start audio recording.',
      );
    } catch (e) {
      _isRecording = false;
      throw VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        'Unable to start recording: $e',
      );
    }
  }

  Future<VoiceRecordingResult> stopRecording() async {
    _elapsedTimer?.cancel();
    _elapsedTimer = null;
    await _ampSub?.cancel();
    _ampSub = null;

    if (!_isRecording) {
      throw const VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        'No active recording session to stop.',
      );
    }
    _isRecording = false;

    final started = _startedAt ?? DateTime.now();
    final durationMs =
        DateTime.now().difference(started).inMilliseconds.clamp(300, 120000);

    String? recordedPath;
    try {
      recordedPath = await _recorder.stop();
    } catch (e) {
      throw VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        'Failed to finalize recording: $e',
      );
    }

    final resolvedPath = recordedPath ?? _activeFilePath;
    if (resolvedPath == null || resolvedPath.isEmpty) {
      throw const VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        'Recording did not produce an audio file.',
      );
    }

    final file = File(resolvedPath);
    if (!await file.exists()) {
      throw const VoiceRecorderException(
        VoiceRecorderFailureKind.unknown,
        'Recorded audio file could not be read from device cache.',
      );
    }

    final bytes = await file.readAsBytes();
    final base64Audio = base64Encode(bytes);
    final avgEnergy = _capturedSamples.isEmpty
        ? 0.32
        : _capturedSamples.reduce((a, b) => a + b) / _capturedSamples.length;

    _activeFilePath = resolvedPath;

    return VoiceRecordingResult(
      filePath: resolvedPath,
      durationMs: durationMs,
      bytes: bytes,
      base64Audio: base64Audio,
      mimeType: 'audio/wav',
      averageEnergy01: avgEnergy,
    );
  }

  Future<void> playFile(
    String filePath, {
    VoidCallback? onCompleted,
  }) async {
    await stopPlayback();
    await _playerCompleteSub?.cancel();
    _playerCompleteSub = _player.onPlayerComplete.listen((_) {
      _isPlaying = false;
      onCompleted?.call();
    });
    _isPlaying = true;
    await _player.play(DeviceFileSource(filePath));
  }

  Future<void> stopPlayback() async {
    if (!_isPlaying) return;
    _isPlaying = false;
    try {
      await _player.stop();
    } catch (_) {}
  }

  Future<void> deleteRecordingFile(String? filePath) async {
    final target = filePath ?? _activeFilePath;
    if (target == null || target.isEmpty) return;
    try {
      final f = File(target);
      if (await f.exists()) {
        await f.delete();
      }
    } catch (_) {}
    if (_activeFilePath == target) {
      _activeFilePath = null;
    }
  }

  Future<void> cancelRecording() => _cancelInternal(deleteLastFile: true);

  Future<void> _cancelInternal({required bool deleteLastFile}) async {
    _elapsedTimer?.cancel();
    _elapsedTimer = null;
    await _ampSub?.cancel();
    _ampSub = null;
    if (_isRecording) {
      _isRecording = false;
      try {
        await _recorder.cancel();
      } catch (_) {}
    }
    if (deleteLastFile) {
      await deleteRecordingFile(_activeFilePath);
    }
  }

  Future<void> dispose() async {
    await stopPlayback();
    await _cancelInternal(deleteLastFile: true);
    await _playerCompleteSub?.cancel();
    try {
      await _recorder.dispose();
    } catch (_) {}
    try {
      await _player.dispose();
    } catch (_) {}
  }
}

import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../data/seed_funzone.dart';
import '../models/course_models.dart';
import '../models/fun_zone_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import '../widgets/listening_picture_hint.dart';

class FunZoneMusicZoneSection extends StatefulWidget {
  final CourseLevelId activeLevel;

  const FunZoneMusicZoneSection({super.key, required this.activeLevel});

  @override
  State<FunZoneMusicZoneSection> createState() =>
      _FunZoneMusicZoneSectionState();
}

class _FunZoneMusicZoneSectionState extends State<FunZoneMusicZoneSection> {
  bool _showAllLevels = false;
  String? _selectedTrackId;
  bool _isPlaying = false;
  int _activeLineIdx = -1;
  bool _slowMode = false;
  bool _beatPulseOn = true;
  bool _showEnglish = true;
  int? _chosenGapIdx;
  int? _earnedXp;
  String? _nativeHint;
  bool _translatingNative = false;
  int _playGeneration = 0;
  Timer? _beatTimer;
  bool _beatFlash = false;
  DateTime _trackStartedAt = DateTime.now();

  @override
  void dispose() {
    _playGeneration++;
    _beatTimer?.cancel();
    super.dispose();
  }

  void _stopPlayback() {
    _playGeneration++;
    _beatTimer?.cancel();
    context.read<DeutschMateAppState>().audioService.stopAll();
    if (mounted) {
      setState(() {
        _isPlaying = false;
        _activeLineIdx = -1;
        _beatFlash = false;
      });
    }
  }

  void _startBeatPulse(int tempoBpm) {
    _beatTimer?.cancel();
    if (!_beatPulseOn) return;
    final msPerBeat = (60000 / tempoBpm).round().clamp(380, 1000);
    _beatTimer = Timer.periodic(Duration(milliseconds: msPerBeat), (_) {
      if (!mounted || !_isPlaying || !_beatPulseOn) return;
      HapticFeedback.selectionClick();
      setState(() => _beatFlash = !_beatFlash);
    });
  }

  Future<void> _playAllLyrics(MusicZoneTrack track) async {
    if (_isPlaying) {
      _stopPlayback();
      return;
    }
    final appState = context.read<DeutschMateAppState>();
    final token = ++_playGeneration;
    setState(() => _isPlaying = true);
    _startBeatPulse(track.tempoBpm);

    final rate = _slowMode ? 0.80 : appState.profile.speechPlaybackRate;

    for (int i = 0; i < track.lyrics.length; i++) {
      if (token != _playGeneration || !mounted) break;
      setState(() => _activeLineIdx = i);
      await appState.audioService.speakGerman(
        track.lyrics[i].german,
        utteranceId: 'fz_song_${track.id}_$i',
        overrideRate: rate,
      );
      if (token != _playGeneration || !mounted) break;
      await Future<void>.delayed(const Duration(milliseconds: 240));
    }

    if (token == _playGeneration && mounted) {
      _beatTimer?.cancel();
      setState(() {
        _isPlaying = false;
        _activeLineIdx = -1;
        _beatFlash = false;
      });
    }
  }

  Future<void> _translateNative(MusicZoneTrack track) async {
    final appState = context.read<DeutschMateAppState>();
    if (appState.nativeLanguage.code == 'en' || _translatingNative) return;
    setState(() => _translatingNative = true);
    try {
      final joined = track.lyrics.map((l) => l.german).join(' ');
      final entry = await appState.apiService.translateText(
        inputText: joined,
        targetLanguageCode: appState.nativeLanguage.code,
        targetLanguageName: appState.nativeLanguage.name,
        includeTransliteration: false,
        direction: 'de-to-en',
      );
      if (mounted) {
        setState(() => _nativeHint = entry.nativeTranslation);
      }
    } catch (_) {
      if (mounted) {
        setState(
          () => _nativeHint =
              'Could not translate lyrics right now — English lines remain shown above.',
        );
      }
    } finally {
      if (mounted) setState(() => _translatingNative = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final tracks = _showAllLevels
        ? musicZoneTracks
        : selectFunZoneForLevel(
            musicZoneTracks,
            (t) => t.level,
            widget.activeLevel,
            minCount: 3,
          );
    final activeTrack = tracks.firstWhere(
      (t) => t.id == _selectedTrackId,
      orElse: () => tracks.first,
    );
    final isDone = progress.completedMusicIds.contains(activeTrack.id);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 10,
          runSpacing: 8,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(
              'Music Zone · Deutsch mit Rhythmus',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            OutlinedButton(
              onPressed: () =>
                  setState(() => _showAllLevels = !_showAllLevels),
              child: Text(
                _showAllLevels
                    ? 'Filter for ${widget.activeLevel.code}'
                    : 'Browse All A1–B2 Tracks',
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 112,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: tracks.length,
            separatorBuilder: (_, __) => const SizedBox(width: 10),
            itemBuilder: (context, idx) {
              final t = tracks[idx];
              final selected = t.id == activeTrack.id;
              final done = progress.completedMusicIds.contains(t.id);
              return SizedBox(
                width: 225,
                child: Card(
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(18),
                    side: BorderSide(
                      color: selected
                          ? DeutschMateColors.royalBlue
                          : (isDark
                              ? DeutschMateColors.darkBorder
                              : DeutschMateColors.lightBorder),
                      width: selected ? 2 : 1,
                    ),
                  ),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () {
                      _stopPlayback();
                      setState(() {
                        _selectedTrackId = t.id;
                        _chosenGapIdx = null;
                        _earnedXp = null;
                        _nativeHint = null;
                        _trackStartedAt = DateTime.now();
                      });
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                '${t.level.code} · ${t.tempoBpm} BPM',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.royalBlue,
                                ),
                              ),
                              const Spacer(),
                              if (done)
                                const Icon(
                                  Icons.check_circle_rounded,
                                  size: 16,
                                  color: DeutschMateColors.emerald,
                                ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            t.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 13.5,
                            ),
                          ),
                          Text(
                            t.styleLabel,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontSize: 11.5, color: Colors.grey),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 120),
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: _beatFlash
                            ? DeutschMateColors.crimson
                            : DeutschMateColors.royalBlue,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: const Icon(Icons.music_note_rounded,
                          color: Colors.white),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${activeTrack.level.code} · ${activeTrack.styleLabel}'
                            '${isDone ? ' · ✓ Completed' : ''}',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: DeutschMateColors.royalBlue,
                            ),
                          ),
                          Text(
                            activeTrack.title,
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ElevatedButton.icon(
                      onPressed: () => _playAllLyrics(activeTrack),
                      icon: Icon(_isPlaying
                          ? Icons.stop_rounded
                          : Icons.play_arrow_rounded),
                      label: Text(_isPlaying ? 'Stop Chant' : 'Play All Lyrics'),
                    ),
                    FilterChip(
                      label: Text(_slowMode ? 'Tempo 0.85x' : 'Tempo 1.0x'),
                      selected: _slowMode,
                      onSelected: (v) => setState(() => _slowMode = v),
                    ),
                    FilterChip(
                      label: const Text('Beat Pulse'),
                      selected: _beatPulseOn,
                      onSelected: (v) => setState(() => _beatPulseOn = v),
                    ),
                    FilterChip(
                      label: Text(_showEnglish ? 'EN Shown' : 'EN Hidden'),
                      selected: _showEnglish,
                      onSelected: (v) => setState(() => _showEnglish = v),
                    ),
                    if (appState.nativeLanguage.code != 'en')
                      OutlinedButton.icon(
                        onPressed: _translatingNative
                            ? null
                            : () => _translateNative(activeTrack),
                        icon: const Icon(Icons.translate_rounded, size: 16),
                        label: Text(
                          _translatingNative
                              ? 'Translating...'
                              : '${appState.nativeLanguage.flag} Native Lyrics',
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: 14),
                ...List.generate(activeTrack.lyrics.length, (i) {
                  final line = activeTrack.lyrics[i];
                  final active = _activeLineIdx == i;
                  return InkWell(
                    borderRadius: BorderRadius.circular(14),
                    onTap: () {
                      _stopPlayback();
                      setState(() => _activeLineIdx = i);
                      appState.audioService
                          .speakGerman(
                            line.german,
                            utteranceId: 'fz_line_${activeTrack.id}_$i',
                            overrideRate: _slowMode
                                ? 0.80
                                : appState.profile.speechPlaybackRate,
                          )
                          .whenComplete(() {
                        if (mounted) setState(() => _activeLineIdx = -1);
                      });
                    },
                    child: Container(
                      margin: const EdgeInsets.only(bottom: 8),
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: active
                            ? DeutschMateColors.royalBlue
                                .withValues(alpha: 0.14)
                            : (isDark
                                ? DeutschMateColors.darkNested
                                : DeutschMateColors.lightSubtle),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: active
                              ? DeutschMateColors.royalBlue
                              : Colors.grey.withValues(alpha: 0.25),
                        ),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.volume_up_rounded,
                            size: 18,
                            color: active
                                ? DeutschMateColors.royalBlue
                                : Colors.grey,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  line.german,
                                  style: const TextStyle(
                                    fontSize: 14.5,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                if (_showEnglish)
                                  Text(
                                    line.english,
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: isDark
                                          ? DeutschMateColors.darkMuted
                                          : DeutschMateColors.lightMuted,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                }),
                if (_nativeHint != null) ...[
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.indigo.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '${appState.nativeLanguage.flag} ${appState.nativeLanguage.name}: $_nativeHint',
                      style: const TextStyle(fontSize: 13),
                    ),
                  ),
                ],
                const Divider(height: 24),
                Text(
                  'Lyric Gap Quiz (+XP)',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: DeutschMateColors.amber,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  activeTrack.gapPromptGerman,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (int i = 0; i < activeTrack.gapOptions.length; i++)
                      ChoiceChip(
                        label: Text(activeTrack.gapOptions[i]),
                        selected: _chosenGapIdx == i,
                        onSelected: _chosenGapIdx != null
                            ? null
                            : (_) {
                                final sec = DateTime.now()
                                    .difference(_trackStartedAt)
                                    .inSeconds
                                    .clamp(15, 600);
                                final res = appState.completeFunZoneMusic(
                                  activeTrack.id,
                                  elapsedSeconds: sec,
                                );
                                setState(() {
                                  _chosenGapIdx = i;
                                  _earnedXp = res.xpEarned;
                                });
                              },
                      ),
                  ],
                ),
                if (_chosenGapIdx != null) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: (_chosenGapIdx == activeTrack.gapCorrectIndex
                              ? DeutschMateColors.emerald
                              : DeutschMateColors.amber)
                          .withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _chosenGapIdx == activeTrack.gapCorrectIndex
                              ? 'Correct! +${_earnedXp ?? 30} XP'
                              : 'Answer: ${activeTrack.gapOptions[activeTrack.gapCorrectIndex]} · +${_earnedXp ?? 15} XP for completing track',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        const SizedBox(height: 4),
                        Text(activeTrack.gapExplanation,
                            style: const TextStyle(fontSize: 12.5)),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

enum _SubtitleMode { bilingual, german, off }

class FunZoneShortVideosSection extends StatefulWidget {
  final CourseLevelId activeLevel;

  const FunZoneShortVideosSection({super.key, required this.activeLevel});

  @override
  State<FunZoneShortVideosSection> createState() =>
      _FunZoneShortVideosSectionState();
}

class _FunZoneShortVideosSectionState
    extends State<FunZoneShortVideosSection> {
  bool _showAllLevels = false;
  String? _selectedClipId;
  int _frameIdx = 0;
  bool _isPlayingStory = false;
  bool _slowMode = false;
  _SubtitleMode _subtitleMode = _SubtitleMode.bilingual;
  int? _chosenAnswerIdx;
  int? _earnedXp;
  int _playGeneration = 0;
  DateTime _startedAt = DateTime.now();

  @override
  void dispose() {
    _playGeneration++;
    super.dispose();
  }

  void _stopStory() {
    _playGeneration++;
    context.read<DeutschMateAppState>().audioService.stopAll();
    if (mounted) setState(() => _isPlayingStory = false);
  }

  Future<void> _playStory(ShortVideoClip clip) async {
    if (_isPlayingStory) {
      _stopStory();
      return;
    }
    final appState = context.read<DeutschMateAppState>();
    final token = ++_playGeneration;
    setState(() => _isPlayingStory = true);
    final rate = _slowMode ? 0.80 : appState.profile.speechPlaybackRate;

    for (int i = _frameIdx; i < clip.frames.length; i++) {
      if (token != _playGeneration || !mounted) break;
      setState(() => _frameIdx = i);
      await appState.audioService.speakGerman(
        clip.frames[i].german,
        utteranceId: 'fz_vid_${clip.id}_$i',
        overrideRate: rate,
      );
      if (token != _playGeneration || !mounted) break;
      await Future<void>.delayed(const Duration(milliseconds: 300));
    }

    if (token == _playGeneration && mounted) {
      setState(() {
        _isPlayingStory = false;
        _frameIdx = 0;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final clips = _showAllLevels
        ? shortVideoClips
        : selectFunZoneForLevel(
            shortVideoClips,
            (c) => c.level,
            widget.activeLevel,
            minCount: 3,
          );
    final clip = clips.firstWhere(
      (c) => c.id == _selectedClipId,
      orElse: () => clips.first,
    );
    final frame = clip.frames[_frameIdx.clamp(0, clip.frames.length - 1)];
    final isDone = progress.completedVideoIds.contains(clip.id);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: 10,
          runSpacing: 8,
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            const Text(
              'Short Videos · Kurzgeschichten',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
            OutlinedButton(
              onPressed: () =>
                  setState(() => _showAllLevels = !_showAllLevels),
              child: Text(
                _showAllLevels
                    ? 'Filter for ${widget.activeLevel.code}'
                    : 'Browse All A1–B2 Stories',
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        SizedBox(
          height: 108,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: clips.length,
            separatorBuilder: (_, __) => const SizedBox(width: 10),
            itemBuilder: (context, idx) {
              final c = clips[idx];
              final selected = c.id == clip.id;
              final done = progress.completedVideoIds.contains(c.id);
              return SizedBox(
                width: 225,
                child: Card(
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(18),
                    side: BorderSide(
                      color: selected
                          ? DeutschMateColors.royalBlue
                          : (isDark
                              ? DeutschMateColors.darkBorder
                              : DeutschMateColors.lightBorder),
                      width: selected ? 2 : 1,
                    ),
                  ),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () {
                      _stopStory();
                      setState(() {
                        _selectedClipId = c.id;
                        _frameIdx = 0;
                        _chosenAnswerIdx = null;
                        _earnedXp = null;
                        _startedAt = DateTime.now();
                      });
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                '${c.level.code} · ${c.frames.length} Scenes',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: DeutschMateColors.royalBlue,
                                ),
                              ),
                              const Spacer(),
                              if (done)
                                const Icon(
                                  Icons.check_circle_rounded,
                                  size: 16,
                                  color: DeutschMateColors.emerald,
                                ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            c.title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 13.5),
                          ),
                          Text(
                            c.setting,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontSize: 11.5, color: Colors.grey),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${clip.level.code} · ${clip.setting}'
                  '${isDone ? ' · ✓ Watched' : ''}',
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: DeutschMateColors.royalBlue,
                  ),
                ),
                Text(
                  clip.title,
                  style: const TextStyle(
                      fontSize: 17, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    ElevatedButton.icon(
                      onPressed: () => _playStory(clip),
                      icon: Icon(_isPlayingStory
                          ? Icons.stop_rounded
                          : Icons.play_arrow_rounded),
                      label: Text(
                          _isPlayingStory ? 'Stop Story' : 'Play Dialogue'),
                    ),
                    FilterChip(
                      label: Text(_slowMode ? '0.85x Slow' : '1.0x Normal'),
                      selected: _slowMode,
                      onSelected: (v) => setState(() => _slowMode = v),
                    ),
                    OutlinedButton.icon(
                      onPressed: () {
                        setState(() {
                          _subtitleMode = _subtitleMode == _SubtitleMode.bilingual
                              ? _SubtitleMode.german
                              : (_subtitleMode == _SubtitleMode.german
                                  ? _SubtitleMode.off
                                  : _SubtitleMode.bilingual);
                        });
                      },
                      icon: const Icon(Icons.subtitles_rounded, size: 16),
                      label: Text(
                        'Subtitles: ${_subtitleMode == _SubtitleMode.bilingual ? 'DE + EN' : (_subtitleMode == _SubtitleMode.german ? 'DE Only' : 'Off')}',
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                ListeningPictureHint(sceneId: clip.scene, height: 148),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Text(
                      'Scene ${_frameIdx + 1}/${clip.frames.length} · ${frame.mood}',
                      style: const TextStyle(
                          fontSize: 12, fontWeight: FontWeight.w700),
                    ),
                    const Spacer(),
                    SpeakButton(
                      text: frame.german,
                      utteranceId: 'vid_line_${clip.id}_$_frameIdx',
                      compact: true,
                      label: 'Replay Line',
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: isDark
                        ? DeutschMateColors.darkNested
                        : DeutschMateColors.lightSubtle,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        frame.speaker.toUpperCase(),
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: DeutschMateColors.royalBlue,
                        ),
                      ),
                      const SizedBox(height: 4),
                      if (_subtitleMode == _SubtitleMode.off)
                        const Text(
                          'Subtitles hidden — listen to dialogue audio.',
                          style: TextStyle(
                              fontStyle: FontStyle.italic, color: Colors.grey),
                        )
                      else ...[
                        Text(
                          frame.german,
                          style: const TextStyle(
                              fontSize: 15, fontWeight: FontWeight.w700),
                        ),
                        if (_subtitleMode == _SubtitleMode.bilingual) ...[
                          const SizedBox(height: 4),
                          Text(
                            frame.english,
                            style: const TextStyle(
                                fontSize: 12.5, color: Colors.grey),
                          ),
                        ],
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    IconButton(
                      onPressed: _frameIdx > 0
                          ? () {
                              _stopStory();
                              setState(() => _frameIdx -= 1);
                            }
                          : null,
                      icon: const Icon(Icons.chevron_left_rounded),
                    ),
                    Expanded(
                      child: LinearProgressIndicator(
                        value: (_frameIdx + 1) / clip.frames.length,
                        minHeight: 7,
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                    IconButton(
                      onPressed: _frameIdx + 1 < clip.frames.length
                          ? () {
                              _stopStory();
                              setState(() => _frameIdx += 1);
                            }
                          : null,
                      icon: const Icon(Icons.chevron_right_rounded),
                    ),
                  ],
                ),
                const Divider(height: 24),
                const Text(
                  'Comprehension Check (+35 XP)',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: DeutschMateColors.amber,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  clip.question,
                  style: const TextStyle(
                      fontSize: 15, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 10),
                ...List.generate(clip.options.length, (i) {
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          alignment: Alignment.centerLeft,
                          side: BorderSide(
                            color: _chosenAnswerIdx == null
                                ? Colors.grey.withValues(alpha: 0.35)
                                : (i == clip.correctIndex
                                    ? DeutschMateColors.emerald
                                    : (_chosenAnswerIdx == i
                                        ? DeutschMateColors.crimson
                                        : Colors.grey.withValues(alpha: 0.25))),
                          ),
                        ),
                        onPressed: _chosenAnswerIdx != null
                            ? null
                            : () {
                                final sec = DateTime.now()
                                    .difference(_startedAt)
                                    .inSeconds
                                    .clamp(15, 600);
                                final res = appState.completeFunZoneVideo(
                                  clip.id,
                                  elapsedSeconds: sec,
                                );
                                setState(() {
                                  _chosenAnswerIdx = i;
                                  _earnedXp = res.xpEarned;
                                });
                              },
                        child: Text(clip.options[i]),
                      ),
                    ),
                  );
                }),
                if (_chosenAnswerIdx != null) ...[
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: DeutschMateColors.emerald.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      '+${_earnedXp ?? 35} XP · ${clip.explanation}',
                      style: const TextStyle(fontSize: 12.5),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class FunZoneActivitiesSection extends StatefulWidget {
  final CourseLevelId activeLevel;

  const FunZoneActivitiesSection({super.key, required this.activeLevel});

  @override
  State<FunZoneActivitiesSection> createState() =>
      _FunZoneActivitiesSectionState();
}

class _FunZoneActivitiesSectionState extends State<FunZoneActivitiesSection> {
  final Map<String, int> _selectedAnswers = {};

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final ordered = selectFunZoneForLevel(
      dailyActivitiesList,
      (a) => a.level,
      widget.activeLevel,
      minCount: dailyActivitiesList.length,
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Expanded(
              child: Text(
                'Daily Activities · Tägliche Übungen',
                style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: DeutschMateColors.emerald.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                'Done Today: ${progress.completedDailyActivityIds.length}/${dailyActivitiesList.length}',
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w800,
                  color: DeutschMateColors.emerald,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        ...ordered.map((act) {
          final isCompleted =
              progress.completedDailyActivityIds.contains(act.id);
          final chosen = _selectedAnswers[act.id];
          final answered = chosen != null || isCompleted;

          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        '${act.level.code} · ${act.category}',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: DeutschMateColors.royalBlue,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        isCompleted
                            ? '✓ Done (+25 XP)'
                            : '~${act.estimatedMinutes} min',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: isCompleted
                              ? DeutschMateColors.emerald
                              : Colors.grey,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(act.title,
                      style: const TextStyle(
                          fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  Text(act.promptGerman,
                      style: const TextStyle(
                          fontSize: 14, fontWeight: FontWeight.w700)),
                  Text(act.promptEnglish,
                      style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  const SizedBox(height: 10),
                  ...List.generate(act.options.length, (i) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: SizedBox(
                        width: double.infinity,
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            alignment: Alignment.centerLeft,
                            side: BorderSide(
                              color: !answered
                                  ? Colors.grey.withValues(alpha: 0.35)
                                  : (i == act.correctIndex
                                      ? DeutschMateColors.emerald
                                      : (chosen == i
                                          ? DeutschMateColors.crimson
                                          : Colors.grey
                                              .withValues(alpha: 0.25))),
                            ),
                          ),
                          onPressed: answered
                              ? null
                              : () {
                                  setState(() => _selectedAnswers[act.id] = i);
                                  appState.completeFunZoneActivity(
                                    act.id,
                                    elapsedSeconds: act.estimatedMinutes * 30,
                                  );
                                },
                          child: Text(act.options[i]),
                        ),
                      ),
                    );
                  }),
                  if (answered) ...[
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Answer: ${act.options[act.correctIndex]} — ${act.explanation}',
                            style: const TextStyle(fontSize: 12.5),
                          ),
                        ),
                        SpeakButton(
                          text: act.options[act.correctIndex],
                          utteranceId: 'act_ans_${act.id}',
                          compact: true,
                          label: 'Hear',
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          );
        }),
      ],
    );
  }
}

class FunZoneRewardsSection extends StatefulWidget {
  const FunZoneRewardsSection({super.key});

  @override
  State<FunZoneRewardsSection> createState() => _FunZoneRewardsSectionState();
}

class _FunZoneRewardsSectionState extends State<FunZoneRewardsSection> {
  String? _claimNotice;

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final progress = appState.funZoneProgress;
    final wide = MediaQuery.of(context).size.width >= 720;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Daily Challenges & Milestone Badges',
          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 6),
        if (_claimNotice != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: DeutschMateColors.emerald.withValues(alpha: 0.14),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                const Icon(Icons.auto_awesome_rounded,
                    color: DeutschMateColors.emerald),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _claimNotice!,
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: DeutschMateColors.emerald,
                    ),
                  ),
                ),
              ],
            ),
          ),
        Text(
          'Today\'s Challenges (${progress.dailyDateKey})',
          style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        ...dailyChallenges.map((ch) {
          final currentVal = progress.getChallengeProgressValue(ch.id);
          final pct = (currentVal / ch.target).clamp(0.0, 1.0);
          final claimed = progress.claimedChallengeIds.contains(ch.id);
          final ready = currentVal >= ch.target && !claimed;

          return Card(
            margin: const EdgeInsets.only(bottom: 10),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(ch.title,
                            style: const TextStyle(
                                fontSize: 15, fontWeight: FontWeight.w800)),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: DeutschMateColors.royalBlue
                              .withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '+${ch.xpReward} XP',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.royalBlue,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(ch.description,
                      style: const TextStyle(fontSize: 12.5, color: Colors.grey)),
                  const SizedBox(height: 10),
                  LinearProgressIndicator(
                    value: pct,
                    minHeight: 7,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '${currentVal.clamp(0, ch.target)}/${ch.target} ${ch.unit}',
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.w700),
                      ),
                      if (claimed)
                        const Text(
                          '✓ Claimed Today',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.emerald,
                          ),
                        )
                      else if (ready)
                        ElevatedButton.icon(
                          onPressed: () {
                            final res =
                                appState.claimFunZoneChallenge(ch.id);
                            if (res.claimed) {
                              setState(() {
                                _claimNotice =
                                    'Challenge "${ch.title}" claimed! +${res.xpEarned} XP added.';
                              });
                            }
                          },
                          icon: const Icon(Icons.card_giftcard_rounded,
                              size: 16),
                          label: Text('Claim +${ch.xpReward} XP'),
                        )
                      else
                        const Text(
                          'Complete goal to unlock',
                          style: TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          );
        }),
        const SizedBox(height: 14),
        const Text(
          'Milestone Badges',
          style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        GridView.count(
          crossAxisCount: wide ? 3 : 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
          childAspectRatio: wide ? 1.5 : 1.05,
          children: funZoneBadges.map((b) {
            final unlocked = progress.unlockedBadgeIds.contains(b.id);
            return Card(
              color: unlocked
                  ? DeutschMateColors.emerald.withValues(alpha: 0.12)
                  : null,
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          unlocked
                              ? Icons.emoji_events_rounded
                              : Icons.lock_outline_rounded,
                          color: unlocked
                              ? DeutschMateColors.emerald
                              : Colors.grey,
                        ),
                        const Spacer(),
                        Text(
                          '+${b.xpBonus} XP',
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      b.germanTitle.toUpperCase(),
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: DeutschMateColors.royalBlue,
                      ),
                    ),
                    Text(
                      b.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 13.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 3),
                    Expanded(
                      child: Text(
                        b.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 11, color: Colors.grey),
                      ),
                    ),
                    Text(
                      unlocked ? '✓ Unlocked' : 'Locked',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: unlocked
                            ? DeutschMateColors.emerald
                            : Colors.grey,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../data/seed_course.dart';
import '../models/course_models.dart';
import '../state/app_state.dart';
import '../theme/app_theme.dart';
import '../widgets/audio_speed_bar.dart';
import 'alphabet_numbers_screen.dart';

class LanguageCourseScreen extends StatefulWidget {
  const LanguageCourseScreen({super.key});

  @override
  State<LanguageCourseScreen> createState() => _LanguageCourseScreenState();
}

class _LanguageCourseScreenState extends State<LanguageCourseScreen> {
  final Map<String, int?> _selectedQuizAnswers = {};

  @override
  Widget build(BuildContext context) {
    final appState = context.watch<DeutschMateAppState>();
    final level = appState.activeLevel;
    final meta = courseTrackMeta[level]!;
    final curriculum = getCourseCurriculum(
      level,
      timelineMonths: appState.timelineMonths,
    );
    final selectedDay = appState.selectedCourseDay.clamp(1, curriculum.length);
    final activeLesson = curriculum[selectedDay - 1];
    final activeKey = makeCourseDayKey(level, activeLesson.day);
    final isActiveCompleted = appState.completedDayKeys.contains(activeKey);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Stack(
      children: [
        ListView(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 88),
          children: [
        // Course Header + Controls (Preview Bypass + 2h Daily Alarm + B1+ Timeline)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  meta.label,
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 4),
                Text(
                  '${meta.subtitle} · Aligned with ${meta.examAlignment}',
                  style: TextStyle(
                    fontSize: 12.5,
                    color: isDark
                        ? DeutschMateColors.darkMuted
                        : DeutschMateColors.lightMuted,
                  ),
                ),
                const SizedBox(height: 12),
                // CEFR Level Selector Chips
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: CourseLevelId.values.map((lvl) {
                      final selected = lvl == level;
                      return Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: ChoiceChip(
                          label: Text(lvl.code),
                          selected: selected,
                          onSelected: (_) => appState.setActiveLevel(lvl),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                if (level.isB1Plus) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      const Text('Track Pacing:',
                          style: TextStyle(
                              fontSize: 12.5, fontWeight: FontWeight.w700)),
                      const SizedBox(width: 8),
                      ChoiceChip(
                        label: const Text('2 Months (60d)'),
                        selected: appState.timelineMonths == 2,
                        onSelected: (_) => appState.setTimelineMonths(2),
                      ),
                      const SizedBox(width: 6),
                      ChoiceChip(
                        label: const Text('3 Months (90d)'),
                        selected: appState.timelineMonths == 3,
                        onSelected: (_) => appState.setTimelineMonths(3),
                      ),
                    ],
                  ),
                ],
                const Divider(height: 22),
                // Sequential Lock Preview Mode Toggle + 2-Hour Study Alarm
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                  title: const Text(
                    'Preview Mode (Unlock All Days for Testing)',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(
                    appState.previewUnlockAllDays
                        ? 'Preview bypass ON — inspect Day 2+ immediately without 24h wait.'
                        : 'Sequential Next-Day Lock active — Day N+1 unlocks 24h after Day N completion.',
                    style: const TextStyle(fontSize: 11.5),
                  ),
                  value: appState.previewUnlockAllDays,
                  onChanged: appState.togglePreviewUnlockAllDays,
                ),
                SwitchListTile.adaptive(
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                  title: Text(
                    'Daily 2-Hour Study Alarm (${appState.alarmHour.toString().padLeft(2, '0')}:${appState.alarmMinute.toString().padLeft(2, '0')})',
                    style: const TextStyle(
                        fontSize: 13, fontWeight: FontWeight.w700),
                  ),
                  subtitle: const Text(
                    'Triggers a daily 2-hour German focus reminder.',
                    style: TextStyle(fontSize: 11.5),
                  ),
                  value: appState.alarmEnabled,
                  onChanged: (v) => appState.setCourseAlarm(enabled: v),
                ),
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: () async {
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
                    icon: const Icon(Icons.alarm_rounded, size: 17),
                    label: Text(
                      'Set Study Time (${appState.alarmHour.toString().padLeft(2, '0')}:${appState.alarmMinute.toString().padLeft(2, '0')})',
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        // Horizontal Sequential Day Selector Track
        SizedBox(
          height: 86,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: curriculum.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (ctx, idx) {
              final lesson = curriculum[idx];
              final dayKey = makeCourseDayKey(level, lesson.day);
              final completed = appState.completedDayKeys.contains(dayKey);
              final access = getCourseDayAccessStatus(
                level: level,
                day: lesson.day,
                completedDayKeys: appState.completedDayKeys,
                completedDayTimestamps: appState.completedDayTimestamps,
                previewUnlockAllDays: appState.previewUnlockAllDays,
              );
              final isSelected = lesson.day == activeLesson.day;

              return InkWell(
                borderRadius: BorderRadius.circular(14),
                onTap: () {
                  if (!access.unlocked) {
                    final msg = access.reason == CourseAccessReason.waitingNextDay
                        ? 'Day ${lesson.day} unlocks in ${access.unlockCountdownLabel}. Enable Preview Mode above to test early.'
                        : 'Complete Day ${access.requiredPrevDay} first to unlock Day ${lesson.day}.';
                    ScaffoldMessenger.of(context)
                        .showSnackBar(SnackBar(content: Text(msg)));
                    return;
                  }
                  appState.selectCourseDay(lesson.day);
                },
                child: Container(
                  width: 118,
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(14),
                    color: isSelected
                        ? DeutschMateColors.royalBlue.withValues(alpha: 0.16)
                        : (isDark
                            ? DeutschMateColors.darkSurface
                            : DeutschMateColors.lightSurface),
                    border: Border.all(
                      color: isSelected
                          ? DeutschMateColors.royalBlue
                          : (completed
                              ? DeutschMateColors.emerald
                              : (isDark
                                  ? DeutschMateColors.darkBorder
                                  : DeutschMateColors.lightBorder)),
                      width: isSelected ? 2 : 1,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          Text(
                            'Day ${lesson.day}',
                            style: const TextStyle(
                                fontWeight: FontWeight.w800, fontSize: 13),
                          ),
                          const Spacer(),
                          Icon(
                            completed
                                ? Icons.check_circle_rounded
                                : (access.unlocked
                                    ? Icons.lock_open_rounded
                                    : Icons.lock_rounded),
                            size: 16,
                            color: completed
                                ? DeutschMateColors.emerald
                                : (access.unlocked
                                    ? DeutschMateColors.royalBlue
                                    : Colors.grey),
                          ),
                        ],
                      ),
                      Text(
                        access.unlocked
                            ? lesson.moduleTag
                            : (access.unlockCountdownLabel != null
                                ? 'Unlocks ${access.unlockCountdownLabel}'
                                : 'Complete D${access.requiredPrevDay}'),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                            fontSize: 10.5, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        const SizedBox(height: 14),
        // Active Lesson Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Chip(
                      label: Text('${level.code} · Day ${activeLesson.day}'),
                      visualDensity: VisualDensity.compact,
                    ),
                    const SizedBox(width: 8),
                    Text(
                      '~${activeLesson.estimatedMinutes} min',
                      style: const TextStyle(
                          fontSize: 12, fontWeight: FontWeight.w700),
                    ),
                    const Spacer(),
                    if (isActiveCompleted)
                      const Chip(
                        label: Text('Completed'),
                        backgroundColor: Color(0x22059669),
                      ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  activeLesson.title,
                  style: const TextStyle(
                      fontSize: 19, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(activeLesson.goalEnglish),
                const SizedBox(height: 14),
                Container(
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
                        activeLesson.grammarTitle,
                        style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            color: DeutschMateColors.royalBlue),
                      ),
                      const SizedBox(height: 4),
                      Text(activeLesson.grammarRule),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              '“${activeLesson.grammarExampleGerman}”\n${activeLesson.grammarExampleEnglish}',
                              style: const TextStyle(
                                  fontSize: 13, fontWeight: FontWeight.w600),
                            ),
                          ),
                          SpeakButton(
                            text: activeLesson.grammarExampleGerman,
                            utteranceId: 'course_ex_${activeLesson.day}',
                            compact: true,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'Lesson Key Vocabulary',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                ...activeLesson.vocabulary.map((v) {
                  return ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: Text('${v.german}  ·  ${v.english}',
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                        '${v.ipa}\n${v.sentenceGerman} — ${v.sentenceEnglish}'),
                    trailing: SpeakButton(
                      text: '${v.german}. ${v.sentenceGerman}',
                      utteranceId: 'cv_${activeLesson.day}_${v.german}',
                      compact: true,
                    ),
                  );
                }),
                const Divider(height: 24),
                // Quiz Checkpoint
                Text(
                  'Quick Check: ${activeLesson.quiz.question}',
                  style: const TextStyle(
                      fontSize: 14, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 8),
                ...List.generate(activeLesson.quiz.options.length, (i) {
                  final picked = _selectedQuizAnswers[activeKey];
                  final isCorrect = i == activeLesson.quiz.correctIndex;
                  final selected = picked == i;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: OutlinedButton(
                      style: OutlinedButton.styleFrom(
                        alignment: Alignment.centerLeft,
                        backgroundColor: picked != null
                            ? (isCorrect
                                ? DeutschMateColors.emerald
                                    .withValues(alpha: 0.16)
                                : (selected
                                    ? DeutschMateColors.crimson
                                        .withValues(alpha: 0.16)
                                    : null))
                            : null,
                      ),
                      onPressed: () =>
                          setState(() => _selectedQuizAnswers[activeKey] = i),
                      child: Text(activeLesson.quiz.options[i]),
                    ),
                  );
                }),
                if (_selectedQuizAnswers[activeKey] != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(
                      activeLesson.quiz.explanation,
                      style: const TextStyle(
                          fontSize: 12.5,
                          color: DeutschMateColors.emerald,
                          fontWeight: FontWeight.w700),
                    ),
                  ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: isActiveCompleted
                              ? DeutschMateColors.emerald
                              : DeutschMateColors.crimson,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 13),
                        ),
                        onPressed: () => appState.completeCourseDay(
                            level, activeLesson.day),
                        icon: Icon(isActiveCompleted
                            ? Icons.check_circle_rounded
                            : Icons.flag_rounded),
                        label: Text(
                          isActiveCompleted
                              ? 'Day ${activeLesson.day} Completed'
                              : 'Complete Day ${activeLesson.day}',
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    OutlinedButton.icon(
                      onPressed: () {
                        appState.openSubStudio(SubStudioRoute.klara);
                      },
                      icon: const Icon(Icons.chat_rounded, size: 18),
                      label: const Text('Practice w/ Klara'),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
        if (activeLesson.includesAlphabetBoard ||
            activeLesson.includesNumbersBoard) ...[
          const SizedBox(height: 14),
          const AlphabetNumbersStudio(),
        ],
      ],
    ),
        Positioned(
          right: 16,
          bottom: 16,
          child: FloatingActionButton.extended(
            heroTag: 'course_ask_ai_fab',
            backgroundColor: DeutschMateColors.indigo,
            foregroundColor: Colors.white,
            onPressed: () => appState.openAiDoubtChat(
              topicContext:
                  '${level.code} Day ${activeLesson.day}: ${activeLesson.title} (${activeLesson.grammarTitle})',
            ),
            icon: const Icon(Icons.auto_awesome_rounded),
            label: const Text(
              'Ask AI Doubt',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }
}

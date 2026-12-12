import 'package:flutter/material.dart';
import '../data/languages_data.dart';
import '../models/language_option.dart';
import '../theme/app_theme.dart';

Future<void> showNativeLanguagePickerModal(
  BuildContext context, {
  required String currentCode,
  required ValueChanged<LanguageOption> onSelected,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _LanguagePickerSheet(
      currentCode: currentCode,
      onSelected: onSelected,
    ),
  );
}

class _LanguagePickerSheet extends StatefulWidget {
  final String currentCode;
  final ValueChanged<LanguageOption> onSelected;

  const _LanguagePickerSheet({
    required this.currentCode,
    required this.onSelected,
  });

  @override
  State<_LanguagePickerSheet> createState() => _LanguagePickerSheetState();
}

class _LanguagePickerSheetState extends State<_LanguagePickerSheet> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final filtered = searchLanguages(_query);

    return DraggableScrollableSheet(
      initialChildSize: 0.78,
      maxChildSize: 0.92,
      minChildSize: 0.5,
      builder: (ctx, scrollController) {
        return Container(
          decoration: BoxDecoration(
            color: isDark
                ? DeutschMateColors.darkSurface
                : DeutschMateColors.lightSurface,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
            border: Border.all(
              color: isDark
                  ? DeutschMateColors.darkBorder
                  : DeutschMateColors.lightBorder,
            ),
          ),
          child: Column(
            children: [
              const SizedBox(height: 10),
              Container(
                width: 44,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
                child: Row(
                  children: [
                    const Icon(Icons.translate_rounded,
                        color: DeutschMateColors.royalBlue),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: const [
                          Text(
                            'Native Explanation Language',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            '38+ global languages · Always paired with English',
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close_rounded),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: TextField(
                  autofocus: false,
                  decoration: const InputDecoration(
                    hintText: 'Search language (e.g. Malayalam, Hindi, Arabic)...',
                    prefixIcon: Icon(Icons.search_rounded),
                    isDense: true,
                  ),
                  onChanged: (val) => setState(() => _query = val),
                ),
              ),
              const SizedBox(height: 10),
              Expanded(
                child: ListView.separated(
                  controller: scrollController,
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 6),
                  itemBuilder: (_, idx) {
                    final lang = filtered[idx];
                    final selected =
                        lang.code.toLowerCase() == widget.currentCode.toLowerCase();
                    return ListTile(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                        side: BorderSide(
                          color: selected
                              ? DeutschMateColors.royalBlue
                              : Colors.transparent,
                        ),
                      ),
                      tileColor: selected
                          ? DeutschMateColors.royalBlue.withValues(alpha: 0.12)
                          : null,
                      leading: Text(lang.flag, style: const TextStyle(fontSize: 24)),
                      title: Text(
                        '${lang.name} (${lang.nativeName})',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(lang.region),
                      trailing: selected
                          ? const Icon(Icons.check_circle_rounded,
                              color: DeutschMateColors.royalBlue)
                          : null,
                      onTap: () {
                        widget.onSelected(lang);
                        Navigator.of(context).pop();
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

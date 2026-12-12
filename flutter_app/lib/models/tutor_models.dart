class TutorBooking {
  final String id;
  final String tutorUid;
  final String studentUid;
  final String studentName;
  final String serviceType; // 'doubt_session', 'speaking_practice', 'async_writing_review', 'exam_prep'
  final int grossAmountCents;
  final int platformFeeCents;
  final int netAmountCents;
  final String status; // 'pending', 'upcoming', 'completed', 'cancelled'
  final String sessionTimeLabel;
  final int createdAtMs;
  final int updatedAtMs;

  const TutorBooking({
    required this.id,
    required this.tutorUid,
    required this.studentUid,
    required this.studentName,
    required this.serviceType,
    required this.grossAmountCents,
    required this.platformFeeCents,
    required this.netAmountCents,
    required this.status,
    required this.sessionTimeLabel,
    required this.createdAtMs,
    required this.updatedAtMs,
  });

  String get serviceTypeLabel {
    switch (serviceType) {
      case 'doubt_session':
        return '1-on-1 Doubt Clearing';
      case 'speaking_practice':
        return 'Speaking Practice Session';
      case 'async_writing_review':
        return 'Async Writing & Exam Review';
      case 'exam_prep':
        return 'Goethe/telc Exam Mock Coaching';
      default:
        return 'German Tutoring Session';
    }
  }

  Map<String, dynamic> toFirestoreCreatePayload() {
    return {
      'id': id,
      'tutorUid': tutorUid,
      'studentUid': studentUid,
      'studentName': studentName,
      'serviceType': serviceType,
      'grossAmountCents': grossAmountCents,
      'platformFeeCents': platformFeeCents,
      'netAmountCents': netAmountCents,
      'status': status,
      'sessionTimeLabel': sessionTimeLabel,
    };
  }

  factory TutorBooking.fromFirestoreMap(Map<String, dynamic> map, String fallbackId) {
    return TutorBooking(
      id: (map['id'] as String?) ?? fallbackId,
      tutorUid: (map['tutorUid'] as String?) ?? '',
      studentUid: (map['studentUid'] as String?) ?? '',
      studentName: (map['studentName'] as String?) ?? 'Student',
      serviceType: (map['serviceType'] as String?) ?? 'doubt_session',
      grossAmountCents: (map['grossAmountCents'] as num?)?.toInt() ?? 2500,
      platformFeeCents: (map['platformFeeCents'] as num?)?.toInt() ?? 375,
      netAmountCents: (map['netAmountCents'] as num?)?.toInt() ?? 2125,
      status: (map['status'] as String?) ?? 'upcoming',
      sessionTimeLabel: (map['sessionTimeLabel'] as String?) ?? 'Today, 18:00 CET',
      createdAtMs: (map['createdAt'] is int)
          ? map['createdAt'] as int
          : DateTime.now().millisecondsSinceEpoch,
      updatedAtMs: (map['updatedAt'] is int)
          ? map['updatedAt'] as int
          : DateTime.now().millisecondsSinceEpoch,
    );
  }

  static List<TutorBooking> sampleBookings(String tutorUid) {
    final now = DateTime.now().millisecondsSinceEpoch;
    return [
      TutorBooking(
        id: 'tb_1',
        tutorUid: tutorUid,
        studentUid: 'st_101',
        studentName: 'Anjana Student',
        serviceType: 'speaking_practice',
        grossAmountCents: 3000,
        platformFeeCents: 450,
        netAmountCents: 2550,
        status: 'upcoming',
        sessionTimeLabel: 'Today, 19:30 CET',
        createdAtMs: now - 3600000,
        updatedAtMs: now - 3600000,
      ),
      TutorBooking(
        id: 'tb_2',
        tutorUid: tutorUid,
        studentUid: 'st_102',
        studentName: 'Rahul V.',
        serviceType: 'async_writing_review',
        grossAmountCents: 2500,
        platformFeeCents: 375,
        netAmountCents: 2125,
        status: 'pending',
        sessionTimeLabel: 'Due Tomorrow',
        createdAtMs: now - 7200000,
        updatedAtMs: now - 7200000,
      ),
      TutorBooking(
        id: 'tb_3',
        tutorUid: tutorUid,
        studentUid: 'st_103',
        studentName: 'Priya M.',
        serviceType: 'doubt_session',
        grossAmountCents: 2000,
        platformFeeCents: 300,
        netAmountCents: 1700,
        status: 'completed',
        sessionTimeLabel: 'Yesterday, 15:00 CET',
        createdAtMs: now - 86400000,
        updatedAtMs: now - 86400000,
      ),
    ];
  }
}

class TutorPayout {
  final String id;
  final String tutorUid;
  final int amountCents;
  final String method; // 'bank_transfer', 'paypal', 'upi'
  final String status; // 'pending', 'cleared', 'paid_out'
  final int requestedAtMs;
  final int? paidAtMs;

  const TutorPayout({
    required this.id,
    required this.tutorUid,
    required this.amountCents,
    required this.method,
    required this.status,
    required this.requestedAtMs,
    this.paidAtMs,
  });

  String get methodLabel {
    switch (method) {
      case 'paypal':
        return 'PayPal Payout';
      case 'upi':
        return 'UPI / Instant Transfer';
      default:
        return 'Direct Bank Transfer (SEPA)';
    }
  }

  Map<String, dynamic> toFirestoreCreatePayload() {
    return {
      'id': id,
      'tutorUid': tutorUid,
      'amountCents': amountCents,
      'method': method,
      'status': status,
    };
  }

  factory TutorPayout.fromFirestoreMap(Map<String, dynamic> map, String fallbackId) {
    return TutorPayout(
      id: (map['id'] as String?) ?? fallbackId,
      tutorUid: (map['tutorUid'] as String?) ?? '',
      amountCents: (map['amountCents'] as num?)?.toInt() ?? 5000,
      method: (map['method'] as String?) ?? 'bank_transfer',
      status: (map['status'] as String?) ?? 'cleared',
      requestedAtMs: (map['requestedAt'] is int)
          ? map['requestedAt'] as int
          : DateTime.now().millisecondsSinceEpoch,
      paidAtMs: (map['paidAt'] is int) ? map['paidAt'] as int : null,
    );
  }

  static List<TutorPayout> samplePayouts(String tutorUid) {
    final now = DateTime.now().millisecondsSinceEpoch;
    return [
      TutorPayout(
        id: 'tp_1',
        tutorUid: tutorUid,
        amountCents: 12500,
        method: 'bank_transfer',
        status: 'paid_out',
        requestedAtMs: now - 604800000,
        paidAtMs: now - 518400000,
      ),
      TutorPayout(
        id: 'tp_2',
        tutorUid: tutorUid,
        amountCents: 4250,
        method: 'paypal',
        status: 'cleared',
        requestedAtMs: now - 86400000,
      ),
    ];
  }
}

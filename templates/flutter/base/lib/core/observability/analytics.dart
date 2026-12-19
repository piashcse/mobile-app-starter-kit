import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import 'app_logger.dart';

abstract interface class Analytics {
  void track(String event, [Map<String, Object?> properties]);
}

class DebugAnalytics implements Analytics {
  const DebugAnalytics();

  @override
  void track(String event, [Map<String, Object?> properties = const {}]) {
    if (AppConfig.analyticsEnabled) {
      AppLogger.debug('[analytics] $event $properties');
    }
  }
}

final analyticsProvider = Provider<Analytics>((ref) => const DebugAnalytics());

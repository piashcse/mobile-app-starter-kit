import '../../../../core/api/api_client.dart';
import '../../domain/entities/app_notification.dart';
import '../../domain/repositories/notifications_repository.dart';

class NotificationsRepositoryImpl implements NotificationsRepository {
  const NotificationsRepositoryImpl(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<List<AppNotification>> getNotifications() async {
    final response = await _apiClient.get('/notifications');
    final data = response.data;
    final items = data is List ? data : const <dynamic>[];
    return items
        .map((raw) {
          final item = Map<String, dynamic>.from(raw as Map);
          return AppNotification(
            id: item['id'] as int,
            title: item['title'] as String,
            body: item['body'] as String,
            read: item['read'] as bool,
            createdAt: item['createdAt'] as String,
            type: item['type'] as String,
          );
        })
        .toList(growable: false);
  }
}

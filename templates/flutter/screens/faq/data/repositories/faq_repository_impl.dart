import '../../../../core/api/api_client.dart';
import '../../domain/entities/faq_item.dart';
import '../../domain/repositories/faq_repository.dart';

class FaqRepositoryImpl implements FaqRepository {
  const FaqRepositoryImpl(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<List<FaqItem>> getFaqItems() async {
    final response = await _apiClient.get('/faq');
    final data = response.data;
    final items = data is List ? data : const <dynamic>[];
    return items
        .map((raw) {
          final item = Map<String, dynamic>.from(raw as Map);
          return FaqItem(
            id: item['id'] as int,
            question: item['question'] as String,
            answer: item['answer'] as String,
          );
        })
        .toList(growable: false);
  }
}

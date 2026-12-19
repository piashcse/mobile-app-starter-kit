import '../../../../core/api/api_client.dart';
import '../../domain/repositories/signin_repository.dart';

class SignInRepositoryImpl implements SignInRepository {
  const SignInRepositoryImpl(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<String> signIn(String email, String password) async {
    final response = await _apiClient.post(
      '/auth/login',
      data: {'email': email, 'password': password},
    );

    if (response.statusCode != 200) {
      throw Exception(response.data['message'] ?? 'Login failed');
    }

    final data = response.data is Map
        ? Map<String, dynamic>.from(response.data as Map)
        : <String, dynamic>{};
    final token = data['token'] as String?;
    if (token == null || token.isEmpty) {
      throw Exception('Missing authentication token');
    }
    return token;
  }
}

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

const _tokenKey = 'mobile-app-starter-kit.auth.token';
const _secureStorage = FlutterSecureStorage();

class AuthState {
  final bool isAuthenticated;
  final bool isLoading;

  const AuthState({this.isAuthenticated = false, this.isLoading = true});

  AuthState copyWith({bool? isAuthenticated, bool? isLoading}) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
    );
  }
}

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() {
    Future.microtask(_hydrate);
    return const AuthState();
  }

  Future<void> _hydrate() async {
    String? token;
    try {
      token = await _secureStorage.read(key: _tokenKey);
    } catch (_) {
      token = null;
    }
    state = AuthState(
      isAuthenticated: token != null && token.isNotEmpty,
      isLoading: false,
    );
  }

  Future<void> signIn(String token) async {
    await _secureStorage.write(key: _tokenKey, value: token);
    state = const AuthState(isAuthenticated: true, isLoading: false);
  }

  Future<void> signOut() async {
    await _secureStorage.delete(key: _tokenKey);
    state = const AuthState(isAuthenticated: false, isLoading: false);
  }
}

final authProvider = NotifierProvider<AuthController, AuthState>(
  AuthController.new,
);

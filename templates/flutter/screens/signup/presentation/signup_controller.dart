import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../domain/usecases/signup_usecase.dart';
import '../providers.dart';

class SignUpState {
  final bool isLoading;
  final String? error;

  const SignUpState({this.isLoading = false, this.error});

  SignUpState copyWith({
    bool? isLoading,
    String? error,
    bool clearError = false,
  }) => SignUpState(
    isLoading: isLoading ?? this.isLoading,
    error: clearError ? null : (error ?? this.error),
  );
}

class SignUpController extends Notifier<SignUpState> {
  late final SignUpUseCase _signUp = ref.read(signUpUseCaseProvider);

  @override
  SignUpState build() => const SignUpState();

  Future<bool> signUp({
    required String name,
    required String email,
    required String password,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _signUp(name: name, email: email, password: password);
      state = state.copyWith(isLoading: false);
      return true;
    } catch (_) {
      state = state.copyWith(isLoading: false, error: 'auth.signUp.error');
      return false;
    }
  }
}

final signUpControllerProvider =
    NotifierProvider<SignUpController, SignUpState>(SignUpController.new);

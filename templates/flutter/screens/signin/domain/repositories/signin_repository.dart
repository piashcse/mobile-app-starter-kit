abstract interface class SignInRepository {
  Future<String> signIn(String email, String password);
}

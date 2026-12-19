package core.auth

expect fun loadStoredToken(): String?

expect fun saveStoredToken(token: String)

expect fun clearStoredToken()

/** In-memory session facade backed by platform storage. */
object AuthSession {
    private var token: String? = loadStoredToken()

    val currentToken: String?
        get() = token

    val isAuthenticated: Boolean
        get() = !token.isNullOrBlank()

    fun signIn(token: String) {
        this.token = token
        saveStoredToken(token)
    }

    fun signOut() {
        token = null
        clearStoredToken()
    }
}

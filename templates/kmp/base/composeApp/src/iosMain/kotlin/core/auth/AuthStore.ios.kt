package core.auth

import platform.Foundation.NSUserDefaults

private val defaults: NSUserDefaults
    get() = NSUserDefaults.standardUserDefaults

private const val TOKEN_KEY = "mobile_app_starter_kit.auth_token"

actual fun loadStoredToken(): String? = defaults.stringForKey(TOKEN_KEY)

actual fun saveStoredToken(token: String) {
    defaults.setObject(token, forKey = TOKEN_KEY)
}

actual fun clearStoredToken() {
    defaults.removeObjectForKey(TOKEN_KEY)
}

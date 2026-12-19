package core.auth

import android.content.Context
import core.i18n.AppContextHolder

private const val PREFS_NAME = "mobile_app_starter_kit"
private const val TOKEN_KEY = "auth_token"

private fun prefs() = AppContextHolder.context?.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

actual fun loadStoredToken(): String? = prefs()?.getString(TOKEN_KEY, null)

actual fun saveStoredToken(token: String) {
    prefs()?.edit()?.putString(TOKEN_KEY, token)?.apply()
}

actual fun clearStoredToken() {
    prefs()?.edit()?.remove(TOKEN_KEY)?.apply()
}

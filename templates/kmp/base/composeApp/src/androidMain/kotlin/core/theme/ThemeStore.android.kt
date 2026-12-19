package core.theme

import android.content.Context
import core.i18n.AppContextHolder

private const val PREFS_NAME = "mobile_app_starter_kit"
private const val THEME_KEY = "dark_theme"

private fun prefs() = AppContextHolder.context?.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

actual fun loadStoredDarkTheme(): Boolean? = prefs()?.let { if (it.contains(THEME_KEY)) it.getBoolean(THEME_KEY, false) else null }

actual fun saveStoredDarkTheme(isDark: Boolean) {
    prefs()?.edit()?.putBoolean(THEME_KEY, isDark)?.apply()
}

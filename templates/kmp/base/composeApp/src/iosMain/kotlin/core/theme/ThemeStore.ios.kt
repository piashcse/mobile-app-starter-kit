package core.theme

import platform.Foundation.NSUserDefaults

private val defaults: NSUserDefaults
    get() = NSUserDefaults.standardUserDefaults

private const val THEME_KEY = "mobile_app_starter_kit.dark_theme"

actual fun loadStoredDarkTheme(): Boolean? = if (defaults.objectForKey(THEME_KEY) != null) {
    defaults.boolForKey(THEME_KEY)
} else {
    null
}

actual fun saveStoredDarkTheme(isDark: Boolean) {
    defaults.setBool(isDark, forKey = THEME_KEY)
}

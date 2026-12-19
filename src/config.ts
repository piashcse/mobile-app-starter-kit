export type Framework = 'expo' | 'flutter' | 'kmp';

export interface ScreenConfig {
  id: string;
  name: string;
  description: string;
  category: 'auth' | 'user' | 'onboarding' | 'info' | 'feature';
  defaultIncluded: boolean;
  /** Routes/screens this screen links to. Used to keep navigation valid. */
  requires?: string[];
}

export interface ProjectConfig {
  name: string;
  framework: Framework;
  screens: string[];
  packageName: string;
  outputDir: string;
  /** Explicitly allow replacing an existing generated project directory. */
  force?: boolean;
}

/**
 * Values passed to Handlebars templates. Screen flags such as `hasSignIn`
 * are added dynamically, so the index signature keeps templates flexible
 * while known core fields stay strongly typed.
 */
export interface TemplateContext extends Record<string, unknown> {
  projectName: string;
  projectSlug: string;
  appTitle: string;
  dartPackage: string;
  packageName: string;
  framework: Framework;
  screenIds: string[];
  initialPath: string;
  onboardingPath: string;
  onboardingRoute: string;
  postAuthPath: string;
  postAuthRoute: string;
  afterSignUpPath: string;
  afterSignUpRoute: string;
  canNavigateAfterAuth: boolean;
  year: number;
}

export const FRAMEWORKS: {
  id: Framework;
  name: string;
  description: string;
}[] = [
  {
    id: 'expo',
    name: 'Expo React Native',
    description:
      'React Native with Expo SDK 58, RTK Query, Zustand, and Expo Router',
  },
  {
    id: 'flutter',
    name: 'Flutter',
    description:
      'Flutter with feature-first architecture, Riverpod, GoRouter, and Dio',
  },
  {
    id: 'kmp',
    name: 'KMP (Kotlin Multiplatform)',
    description: 'Compose Multiplatform with MVVM, Navigation 3, and Ktor',
  },
];

export const SCREENS: ScreenConfig[] = [
  {
    id: 'signin',
    name: 'Sign In',
    description: 'Email/password login screen',
    category: 'auth',
    defaultIncluded: true,
  },
  {
    id: 'signup',
    name: 'Sign Up',
    description: 'User registration with validation',
    category: 'auth',
    defaultIncluded: true,
  },
  {
    id: 'forgot-password',
    name: 'Forgot Password',
    description: 'Password reset via email',
    category: 'auth',
    defaultIncluded: true,
  },
  {
    id: 'change-password',
    name: 'Change Password',
    description: 'Change existing password',
    category: 'auth',
    defaultIncluded: false,
  },
  {
    id: 'profile',
    name: 'Profile',
    description: 'User profile view and edit',
    category: 'user',
    defaultIncluded: true,
  },
  {
    id: 'settings',
    name: 'Settings',
    description: 'App settings with toggle switches',
    category: 'user',
    defaultIncluded: true,
  },
  {
    id: 'onboarding',
    name: 'Onboarding',
    description: 'Swipeable intro/welcome slides',
    category: 'onboarding',
    defaultIncluded: false,
  },
  {
    id: 'faq',
    name: 'FAQ',
    description: 'Expandable FAQ accordion list',
    category: 'info',
    defaultIncluded: true,
  },
  {
    id: 'privacy-policy',
    name: 'Privacy Policy',
    description: 'Static privacy policy content',
    category: 'info',
    defaultIncluded: true,
  },
  {
    id: 'terms',
    name: 'Terms & Conditions',
    description: 'Terms of service content',
    category: 'info',
    defaultIncluded: false,
  },
  {
    id: 'notifications',
    name: 'Notifications',
    description: 'Notification list with read/unread states',
    category: 'feature',
    defaultIncluded: false,
  },
  {
    id: 'about',
    name: 'About',
    description: 'App info, version, and links',
    category: 'info',
    defaultIncluded: false,
  },
];

export const ALL_SCREEN_IDS = SCREENS.map((s) => s.id);

export const DEFAULT_SCREENS = SCREENS.filter((s) => s.defaultIncluded).map(
  (s) => s.id
);

export const AUTH_SCREENS = ['signin', 'signup', 'forgot-password'] as const;

export type AuthScreen = (typeof AUTH_SCREENS)[number];

export function isAuthScreen(id: string): id is AuthScreen {
  return (AUTH_SCREENS as readonly string[]).includes(id);
}

export const MAIN_SCREENS = SCREENS.filter((s) => !isAuthScreen(s.id)).map(
  (s) => s.id
);

/**
 * Screens that are valid destinations after authentication/onboarding.
 * Onboarding is a pre-auth gate and change-password is an account utility, so
 * neither should ever become the authenticated landing screen.
 */
export const PRIMARY_MAIN_SCREENS = MAIN_SCREENS.filter(
  (id) => id !== 'onboarding' && id !== 'change-password'
);

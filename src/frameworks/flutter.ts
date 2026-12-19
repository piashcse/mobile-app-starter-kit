import path from 'path';
import fs from 'fs-extra';
import { spawnSync } from 'child_process';
import type { ProjectConfig, TemplateContext } from '../config.js';
import {
  getTemplatesDir,
  copyTemplateDir,
  screenIdToCases,
} from '../utils/file.js';
import { logger } from '../utils/logger.js';
import { writeFlutterDesign } from '../design/generate.js';

export async function generateFlutterProject(
  config: ProjectConfig,
  context: TemplateContext
): Promise<void> {
  const templatesDir = getTemplatesDir();
  const baseDir = path.join(templatesDir, 'flutter', 'base');
  const screensDir = path.join(templatesDir, 'flutter', 'screens');

  const dartPackage = String(context.dartPackage);
  const appTitle = String(context.appTitle);

  // Step 1: Generate native Flutter project
  logger.step(1, 5, 'Generating native Flutter project...');
  const nativeReady = await runFlutterCreate(config, dartPackage, appTitle);

  // Step 2: Copy base template
  logger.step(2, 5, 'Applying base template...');
  await copyTemplateDir(baseDir, config.outputDir, context);
  await writeFlutterDesign(config.outputDir);

  // Step 3: Copy selected screen features (feature-first layers)
  logger.step(3, 5, 'Adding selected features...');
  for (const screenId of config.screens) {
    const screenSrcDir = path.join(screensDir, screenId);
    if (!(await fs.pathExists(screenSrcDir))) {
      throw new Error(
        `Missing Flutter template for screen "${screenId}" (${screenSrcDir}).`
      );
    }
    const screenDestDir = path.join(
      config.outputDir,
      'lib',
      'features',
      screenId.replace(/-/g, '_')
    );
    await copyTemplateDir(screenSrcDir, screenDestDir, {
      ...context,
      ...screenIdToCases(screenId),
    });
  }

  // Step 4: Generate GoRouter routes
  logger.step(4, 5, 'Generating routes...');
  await generateFlutterRoutes(config, context);

  // Step 5: Generate provider registrations
  logger.step(5, 5, 'Setting up Riverpod providers...');
  await generateFlutterProviders(config);

  // Flutter 3.47+ ships the design systems as standalone packages. Keep older
  // SDKs on the in-framework imports while generating the modern layout for
  // current Flutter releases.
  const frameworkVersion = getFlutterFrameworkVersion();
  if (frameworkVersion && versionAtLeast(frameworkVersion, [3, 47, 0])) {
    await modernizeDesignSystem(config.outputDir);
  }

  if (!nativeReady) {
    logger.warn(
      'Flutter SDK was not found, so android/ and ios/ were not generated.\n' +
        'Install Flutter, then run "flutter create ." inside the project.'
    );
  }
}

function getFlutterFrameworkVersion(): string | null {
  const result = spawnSync('flutter', ['--version', '--machine'], {
    encoding: 'utf-8',
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0 || !result.stdout) return null;
  try {
    const info = JSON.parse(result.stdout) as { frameworkVersion?: string };
    return info.frameworkVersion ?? null;
  } catch {
    return null;
  }
}

function versionAtLeast(version: string, minimum: number[]): boolean {
  const parts = version
    .split(/[.-]/)
    .slice(0, 3)
    .map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < minimum.length; index += 1) {
    const current = parts[index] ?? 0;
    if (current > minimum[index]) return true;
    if (current < minimum[index]) return false;
  }
  return true;
}

export async function modernizeDesignSystem(outputDir: string): Promise<void> {
  const pubspecPath = path.join(outputDir, 'pubspec.yaml');
  if (await fs.pathExists(pubspecPath)) {
    let pubspec = await fs.readFile(pubspecPath, 'utf-8');
    pubspec = pubspec.replace(
      /\n  flutter_localizations:\n    sdk: flutter/,
      ''
    );
    pubspec = pubspec.replace(/\n  intl: [^\n]+/, '');
    // material_ui 1.14 requires Dart 3.13+ (Flutter 3.47+).
    pubspec = pubspec.replace(/sdk: \^3\.12\.0/, 'sdk: ^3.13.0');
    if (!pubspec.includes('material_ui:')) {
      pubspec = pubspec.replace(
        /\n  flutter:\n    sdk: flutter/,
        '\n  flutter:\n    sdk: flutter\n  material_ui: ^1.14.0'
      );
    }
    await fs.writeFile(pubspecPath, pubspec, 'utf-8');
  }

  const appPath = path.join(outputDir, 'lib', 'app.dart');
  if (await fs.pathExists(appPath)) {
    let app = await fs.readFile(appPath, 'utf-8');
    app = app.replace(
      "import 'package:flutter_localizations/flutter_localizations.dart';\n",
      ''
    );
    app = app.replace(
      /\n      localizationsDelegates: const \[\n        AppLocalizations\.delegate,\n        GlobalMaterialLocalizations\.delegate,\n        GlobalWidgetsLocalizations\.delegate,\n        GlobalCupertinoLocalizations\.delegate,\n      \],/,
      '\n      localizationsDelegates: [\n        AppLocalizations.delegate,\n        ...GlobalMaterialLocalizations.delegates,\n      ],'
    );
    await fs.writeFile(appPath, app, 'utf-8');
  }

  for (const root of ['lib', 'test']) {
    const dir = path.join(outputDir, root);
    if (await fs.pathExists(dir)) {
      await rewriteDartImports(dir);
    }
  }
}

async function rewriteDartImports(dir: string): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await rewriteDartImports(fullPath);
    } else if (entry.name.endsWith('.dart')) {
      const content = await fs.readFile(fullPath, 'utf-8');
      const updated = content.replace(
        /package:flutter\/material\.dart/g,
        'package:material_ui/material_ui.dart'
      );
      if (updated !== content) {
        await fs.writeFile(fullPath, updated, 'utf-8');
      }
    }
  }
}

async function runFlutterCreate(
  config: ProjectConfig,
  dartPackage: string,
  appTitle: string
): Promise<boolean> {
  const version = spawnSync('flutter', ['--version'], {
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });

  if (version.error || version.status !== 0) {
    return false;
  }

  const org =
    config.packageName.split('.').slice(0, -1).join('.') || 'com.example';
  const result = spawnSync(
    'flutter',
    [
      'create',
      '--org',
      org,
      '--project-name',
      dartPackage,
      '--platforms',
      'android,ios',
      '--description',
      `${appTitle} — generated by Mobile App Starter Kit`,
      '.',
    ],
    {
      cwd: config.outputDir,
      stdio: 'pipe',
      encoding: 'utf-8',
      shell: process.platform === 'win32',
    }
  );

  if (result.status !== 0) {
    logger.warn(
      `flutter create failed: ${(result.stderr || result.stdout || '').trim()}`
    );
    return false;
  }

  // Replace the generated Dart app with our template.
  await fs.remove(path.join(config.outputDir, 'lib'));
  await fs.remove(path.join(config.outputDir, 'test'));
  await fs.remove(path.join(config.outputDir, 'pubspec.yaml'));
  await fs.remove(path.join(config.outputDir, '.idea'));
  await fs.remove(path.join(config.outputDir, 'pubspec.lock'));
  await fs.remove(path.join(config.outputDir, '.dart_tool'));

  // Remove IDE files created by flutter create.
  await removeImlFiles(config.outputDir);

  await patchAndroidPackage(config);
  await patchIosBundleId(config);

  return true;
}

/** Make the Android applicationId/namespace exactly match --package-name. */
async function patchAndroidPackage(config: ProjectConfig): Promise<void> {
  const androidDir = path.join(config.outputDir, 'android');
  if (!(await fs.pathExists(androidDir))) return;

  const gradlePath = path.join(androidDir, 'app', 'build.gradle.kts');
  if (await fs.pathExists(gradlePath)) {
    let gradle = await fs.readFile(gradlePath, 'utf-8');
    gradle = gradle.replace(
      /namespace\s*=\s*"[^"]*"/g,
      `namespace = "${config.packageName}"`
    );
    gradle = gradle.replace(
      /applicationId\s*=\s*"[^"]*"/g,
      `applicationId = "${config.packageName}"`
    );
    await fs.writeFile(gradlePath, gradle, 'utf-8');
  }

  // Move MainActivity.kt into the directory matching the package name.
  const kotlinRoot = path.join(androidDir, 'app', 'src', 'main', 'kotlin');
  if (!(await fs.pathExists(kotlinRoot))) return;

  const mainActivity = await findFile(kotlinRoot, 'MainActivity.kt');
  if (!mainActivity) return;

  let content = await fs.readFile(mainActivity, 'utf-8');
  content = content.replace(
    /^package\s+[^\n]+/m,
    `package ${config.packageName}`
  );
  const targetDir = path.join(kotlinRoot, ...config.packageName.split('.'));
  await fs.ensureDir(targetDir);
  await fs.writeFile(path.join(targetDir, 'MainActivity.kt'), content, 'utf-8');

  if (
    path.resolve(mainActivity) !== path.resolve(targetDir, 'MainActivity.kt')
  ) {
    await fs.remove(mainActivity);
  }
  // Clean up the now-empty old package directories.
  await removeEmptyDirs(kotlinRoot);
}

/** Make the iOS bundle identifier match --package-name. */
async function patchIosBundleId(config: ProjectConfig): Promise<void> {
  const pbxproj = path.join(
    config.outputDir,
    'ios',
    'Runner.xcodeproj',
    'project.pbxproj'
  );
  if (!(await fs.pathExists(pbxproj))) return;

  const content = await fs.readFile(pbxproj, 'utf-8');
  const patched = content.replace(
    /PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g,
    (_match, value: string) => {
      const suffix = value.trim().endsWith('.RunnerTests')
        ? '.RunnerTests'
        : '';
      return `PRODUCT_BUNDLE_IDENTIFIER = ${config.packageName}${suffix};`;
    }
  );
  await fs.writeFile(pbxproj, patched, 'utf-8');
}

async function removeImlFiles(dir: string): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await removeImlFiles(fullPath);
    } else if (entry.name.endsWith('.iml')) {
      await fs.remove(fullPath);
    }
  }
}

async function findFile(dir: string, name: string): Promise<string | null> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await findFile(fullPath, name);
      if (nested) return nested;
    } else if (entry.name === name) {
      return fullPath;
    }
  }
  return null;
}

async function removeEmptyDirs(dir: string, root = dir): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      await removeEmptyDirs(path.join(dir, entry.name), root);
    }
  }
  if (path.resolve(dir) === path.resolve(root)) return;
  const remaining = await fs.readdir(dir);
  if (remaining.length === 0) {
    await fs.remove(dir);
  }
}

async function generateFlutterRoutes(
  config: ProjectConfig,
  context: TemplateContext
): Promise<void> {
  const routerDir = path.join(config.outputDir, 'lib', 'core', 'router');
  await fs.ensureDir(routerDir);

  const imports: string[] = [];
  const routes: string[] = [];

  for (const screenId of config.screens) {
    const snakeId = screenId.replace(/-/g, '_');
    const cases = screenIdToCases(screenId);
    imports.push(
      `import '../../features/${snakeId}/presentation/${snakeId}_screen.dart';`
    );

    routes.push(`      GoRoute(
        path: '/${screenId}',
        name: '${cases.camel}',
        builder: (context, state) => const ${cases.pascal}Screen(),
      ),`);
  }

  const initial = String(context.initialPath ?? '/signin');
  const postAuth = String(context.postAuthPath ?? initial);

  const routerContent = `import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/auth_provider.dart';
${imports.join('\n')}

final appRouterProvider = Provider<GoRouter>((ref) {
  final auth = ref.watch(authProvider);

  return GoRouter(
    initialLocation: auth.isLoading
        ? '${initial}'
        : (auth.isAuthenticated ? '${postAuth}' : '${initial}'),
    redirect: (context, state) {
      if (auth.isLoading) return null;
      final location = state.matchedLocation;
      final isAuthRoute =
          location == '/signin' ||
          location == '/signup' ||
          location == '/forgot-password';
      if (!auth.isAuthenticated && !isAuthRoute && location != '${initial}') {
        return '${initial}';
      }
      if (auth.isAuthenticated && isAuthRoute) return '${postAuth}';
      return null;
    },
    routes: [
${routes.join('\n')}
    ],
  );
});
`;

  await fs.writeFile(
    path.join(routerDir, 'app_router.dart'),
    routerContent,
    'utf-8'
  );
}

async function generateFlutterProviders(config: ProjectConfig): Promise<void> {
  const diDir = path.join(config.outputDir, 'lib', 'core', 'di');
  await fs.ensureDir(diDir);

  const exports: string[] = [];
  for (const screenId of config.screens) {
    const snakeId = screenId.replace(/-/g, '_');
    const controller = path.join(
      config.outputDir,
      'lib',
      'features',
      snakeId,
      'presentation',
      `${snakeId}_controller.dart`
    );
    if (await fs.pathExists(controller)) {
      exports.push(
        `export '../../features/${snakeId}/presentation/${snakeId}_controller.dart';`
      );
    }
  }

  const barrelContent = `// Barrel file for all feature controllers/providers
${exports.join('\n')}
`;

  await fs.writeFile(
    path.join(diDir, 'providers.dart'),
    barrelContent,
    'utf-8'
  );
}

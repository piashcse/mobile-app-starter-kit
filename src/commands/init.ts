import inquirer from 'inquirer';
import path from 'path';
import fs from 'fs-extra';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import {
  DEFAULT_SCREENS,
  FRAMEWORKS,
  SCREENS,
  type Framework,
  type ProjectConfig,
} from '../config.js';
import { logger, fail, CliError } from '../utils/logger.js';
import {
  parseScreenList,
  validateFramework,
  validatePackageName,
  validateProjectName,
  validateScreens,
} from '../utils/validator.js';
import { deriveProjectNames, getErrorMessage } from '../utils/file.js';
import { assertSafeOutputDir, generateProject } from '../generator.js';

export interface InitOptions {
  name?: string;
  framework?: string;
  screens?: string;
  skip?: string;
  packageName?: string;
  output?: string;
  yes?: boolean;
  force?: boolean;
  install?: boolean;
  git?: boolean;
  dryRun?: boolean;
  verbose?: boolean;
}

export async function initCommand(options: InitOptions): Promise<void> {
  logger.title('📱 Mobile App Starter Kit');

  const interactive = Boolean(
    process.stdin.isTTY && process.stdout.isTTY && !options.yes
  );

  let config: ProjectConfig;
  let install = options.install ?? true;
  let initGit = options.git ?? true;

  try {
    config = interactive
      ? await promptUser(options)
      : resolveNonInteractive(options);
  } catch (error) {
    const message = getErrorMessage(error);
    throw error instanceof CliError ? error : new CliError(message);
  }

  // Resolve dependency install / git preferences interactively.
  if (interactive && !options.dryRun) {
    const answers = (await inquirer.prompt([
      {
        type: 'confirm',
        name: 'install',
        message: 'Install dependencies now?',
        default: true,
        when: options.install === undefined && config.framework !== 'kmp',
      },
      {
        type: 'confirm',
        name: 'git',
        message: 'Initialize a git repository?',
        default: true,
        when: options.git === undefined,
      },
    ])) as { install?: boolean; git?: boolean };

    install = answers.install ?? install;
    initGit = answers.git ?? initGit;
  }

  printSummary(config, { install, initGit, dryRun: options.dryRun });

  if (options.dryRun) {
    logger.info('Dry run — no files were written.');
    logger.blank();
    return;
  }

  if (interactive) {
    const { proceed } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'proceed',
        message: 'Generate this project?',
        default: true,
      },
    ]);
    if (!proceed) {
      logger.info('Cancelled.');
      return;
    }
  }

  // Validate the destination before doing any work. Non-empty directories are
  // replaced atomically by generateProject only when --force is passed and the
  // existing directory is a generated project.
  assertSafeOutputDir(config.outputDir);
  if (await fs.pathExists(config.outputDir)) {
    const files = await fs.readdir(config.outputDir);
    if (files.length > 0) {
      if (!options.force) {
        fail(
          `Output directory "${config.outputDir}" is not empty.\n` +
            'Choose a different directory with --output, or re-run with --force to replace it.'
        );
      }
      logger.warn(`Replacing existing directory ${config.outputDir}`);
    }
  }

  logger.startSpinner('Generating project...');

  try {
    await generateProject({ ...config, force: Boolean(options.force) });
    logger.stopSpinner(true, 'Project files generated');

    if (install) {
      await installDependencies(config, options.verbose);
    }

    if (initGit) {
      initGitRepository(config, options.verbose);
    }

    printNextSteps(config, install);
  } catch (error) {
    logger.stopSpinner(false, 'Failed to generate project');
    logger.error(getErrorMessage(error));
    process.exitCode = 1;
  }
}

function resolveNonInteractive(options: InitOptions): ProjectConfig {
  if (!options.name && !options.yes) {
    fail(
      'Missing required option --name.\n' +
        'Example: mobile-app-starter-kit init --name MyApp --framework expo --yes'
    );
  }
  if (!options.framework && !options.yes) {
    fail(
      'Missing required option --framework.\n' +
        `Available: ${FRAMEWORKS.map((f) => f.id).join(', ')}`
    );
  }
  return resolveConfig({
    ...options,
    name: options.name ?? 'MyApp',
    framework: options.framework ?? 'expo',
  });
}

function resolveConfig(options: InitOptions): ProjectConfig {
  const name = (options.name ?? '').trim();
  if (!validateProjectName(name)) {
    fail(
      'Invalid project name. Use letters, numbers, spaces, hyphens, or underscores (max 50 characters).'
    );
  }

  const framework = options.framework;
  if (!framework || !validateFramework(framework)) {
    fail(
      `Invalid framework: ${options.framework}. Use: ${FRAMEWORKS.map(
        (f) => f.id
      ).join(', ')}.`
    );
  }

  let screens = options.screens
    ? parseScreenList(options.screens)
    : [...DEFAULT_SCREENS];

  const skipList = parseScreenList(options.skip);
  if (skipList.length > 0) {
    screens = screens.filter((screen) => !skipList.includes(screen));
  }

  const { valid, invalid } = validateScreens(screens);
  if (invalid.length > 0) {
    logger.warn(`Unknown screens ignored: ${invalid.join(', ')}`);
  }
  if (valid.length === 0) {
    fail(
      'No screens selected. Use --screens with at least one of:\n  ' +
        SCREENS.map((s) => s.id).join(', ')
    );
  }

  const packageName =
    options.packageName || deriveProjectNames(name).packageName;
  if (!validatePackageName(packageName)) {
    fail(
      `Invalid package name: "${packageName}". Use a reverse-domain identifier like com.example.myapp (Java/Kotlin keywords such as "final" are not allowed).`
    );
  }

  const outputDir = options.output
    ? path.resolve(options.output)
    : path.resolve(process.cwd(), deriveProjectNames(name).dirName);
  assertSafeOutputDir(outputDir);

  return { name, framework, screens: valid, packageName, outputDir };
}

export function buildInitPrompts(options: InitOptions) {
  return [
    {
      type: 'input',
      name: 'name',
      message: 'Project name:',
      default: options.name || 'MyApp',
      validate: (input: string) =>
        validateProjectName(input) ||
        'Use letters, numbers, spaces, hyphens, or underscores.',
      when: !options.name || !validateProjectName(options.name),
    },
    {
      type: 'select',
      name: 'framework',
      message: 'Framework:',
      choices: FRAMEWORKS.map((f) => ({
        name: `${f.name} — ${f.description}`,
        value: f.id,
      })),
      when: !options.framework || !validateFramework(options.framework),
    },
    {
      type: 'checkbox',
      name: 'screens',
      message: 'Screens to include:',
      choices: SCREENS.map((s) => ({
        name: `${s.name} — ${s.description}`,
        value: s.id,
        checked: s.defaultIncluded,
      })),
      validate: (input: readonly string[]) =>
        input.length > 0 || 'Select at least one screen.',
      when: !options.screens,
    },
    {
      type: 'input',
      name: 'packageName',
      message: 'Package/bundle identifier:',
      default: (current: Record<string, unknown>) => {
        const name =
          options.name || (current.name as string | undefined) || 'MyApp';
        return deriveProjectNames(name).packageName;
      },
      validate: (input: string) =>
        validatePackageName(input) || 'Must be like com.example.myapp',
      when: !options.packageName || !validatePackageName(options.packageName),
    },
  ];
}

async function promptUser(options: InitOptions): Promise<ProjectConfig> {
  const answers = await inquirer.prompt(buildInitPrompts(options));

  const name = (
    options.name && validateProjectName(options.name)
      ? options.name
      : answers.name
  ).trim();
  const frameworkInput =
    options.framework && validateFramework(options.framework)
      ? options.framework
      : answers.framework;
  if (!validateFramework(frameworkInput)) {
    fail(`Invalid framework: ${frameworkInput}`);
  }
  const framework: Framework = frameworkInput;
  const packageName =
    options.packageName && validatePackageName(options.packageName)
      ? options.packageName
      : answers.packageName;

  const merged: InitOptions = {
    ...options,
    name,
    framework,
    packageName,
    screens: options.screens || (answers.screens as string[]).join(','),
  };

  return resolveConfig(merged);
}

function printSummary(
  config: ProjectConfig,
  options: { install: boolean; initGit: boolean; dryRun?: boolean }
): void {
  const frameworkName =
    FRAMEWORKS.find((f) => f.id === config.framework)?.name ?? config.framework;

  logger.blank();
  logger.info(`Project:   ${config.name}`);
  logger.info(`Framework: ${frameworkName}`);
  logger.info(`Screens:   ${config.screens.join(', ')}`);
  logger.info(`Package:   ${config.packageName}`);
  logger.info(`Output:    ${config.outputDir}`);
  if (!options.dryRun) {
    if (config.framework !== 'kmp') {
      logger.info(`Install:   ${options.install ? 'yes' : 'no'}`);
    }
    logger.info(`Git:       ${options.initGit ? 'yes' : 'no'}`);
  }
  logger.blank();
}

async function installDependencies(
  config: ProjectConfig,
  verbose?: boolean
): Promise<void> {
  const commands: Record<Framework, { cmd: string; args: string[] } | null> = {
    expo: { cmd: 'npm', args: ['install', '--no-audit', '--no-fund'] },
    flutter: { cmd: 'flutter', args: ['pub', 'get'] },
    // KMP downloads a Gradle distribution on first run; leave that to the user.
    kmp: null,
  };

  const command = commands[config.framework];
  if (!command) return;

  logger.updateSpinner(
    `Installing dependencies (${command.cmd} ${command.args.join(' ')})...`
  );
  const result = run(command.cmd, command.args, config.outputDir, verbose);

  if (result.status !== 0) {
    logger.warn('Dependency installation failed. Run it manually:');
    logger.blank();
    logger.info(`  cd "${config.outputDir}"`);
    logger.info(`  ${command.cmd} ${command.args.join(' ')}`);
    logger.blank();
    return;
  }

  // Expo native projects can only be generated after dependencies exist.
  if (config.framework === 'expo') {
    logger.updateSpinner('Generating native android and ios projects...');
    const prebuild = run(
      'npx',
      ['expo', 'prebuild', '--no-install', '--platform', 'all'],
      config.outputDir,
      verbose
    );
    if (prebuild.status !== 0) {
      logger.warn(
        'Native projects were not generated. Run "npx expo prebuild" after fixing the error above.'
      );
    }
  }
}

function initGitRepository(config: ProjectConfig, verbose?: boolean): void {
  const result = run('git', ['init', '-q'], config.outputDir, verbose);
  if (result.status !== 0) {
    logger.warn('Could not initialize a git repository (is git installed?).');
  }
}

function run(
  cmd: string,
  args: string[],
  cwd: string,
  verbose?: boolean
): SpawnSyncReturns<string> {
  const result = spawnSync(cmd, args, {
    cwd,
    stdio: verbose ? 'inherit' : 'pipe',
    encoding: 'utf-8',
    shell: process.platform === 'win32',
    timeout: 10 * 60 * 1000,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) {
    logger.warn(`Could not run ${cmd}: ${getErrorMessage(result.error)}`);
  }
  return result;
}

function printNextSteps(config: ProjectConfig, installed: boolean): void {
  logger.blank();
  logger.success('🎉 Your project is ready!');
  logger.blank();

  const relativeDir = path.relative(process.cwd(), config.outputDir);
  const cdTarget =
    relativeDir && !relativeDir.startsWith('..')
      ? relativeDir
      : config.outputDir;
  logger.log('  Next steps:\n');
  logger.log(`  cd "${cdTarget}"`);

  if (config.framework === 'expo') {
    if (!installed) logger.log('  npm install');
    if (!installed)
      logger.log(
        '  npx expo prebuild   # optional: generate android/ and ios/'
      );
    logger.log('  npx expo start');
  } else if (config.framework === 'flutter') {
    if (!installed) logger.log('  flutter pub get');
    logger.log('  flutter run');
  } else {
    logger.log('  ./gradlew :androidApp:assembleDebug   # Android');
    logger.log(
      '  # iOS: cd iosApp && xcodegen generate && open iosApp.xcodeproj'
    );
    logger.log('  # Or open the project in Android Studio / IntelliJ IDEA');
  }

  logger.blank();
  logger.log('  Demo credentials: test@example.com / password');
  logger.blank();

  if (config.framework === 'kmp') {
    logger.info(
      'KMP note: the first Gradle build downloads the Gradle distribution and dependencies.'
    );
  }
  logger.info(
    'Docs: https://github.com/piashcse/mobile-app-starter-kit#readme'
  );
  logger.blank();
}

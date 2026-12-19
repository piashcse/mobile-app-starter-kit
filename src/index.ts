#!/usr/bin/env node

import { createCli } from './cli.js';
import { cleanupActiveStagingSync } from './generator.js';
import { logger } from './utils/logger.js';

const cli = createCli();

function handleSignal(signal: NodeJS.Signals): void {
  cleanupActiveStagingSync();
  logger.stopSpinnerQuietly();
  logger.log('\nCancelled.');
  process.exit(signal === 'SIGINT' ? 130 : 143);
}

process.on('SIGINT', () => handleSignal('SIGINT'));
process.on('SIGTERM', () => handleSignal('SIGTERM'));

cli.parseAsync(process.argv).catch((error: unknown) => {
  cleanupActiveStagingSync();
  logger.stopSpinnerQuietly();
  logger.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});

/**
 * Build command
 * Builds TypeScript to Google Apps Script compatible JavaScript
 */

import { join } from 'node:path'
import { cancel, isCancel, spinner, text } from '@clack/prompts'
import { buildGAS } from '../builder'
import {
	DEFAULT_DIST_DIR,
	DEFAULT_ENTRY_FILE,
	DEFAULT_OUTPUT_FILE,
	DEFAULT_PUBLIC_DIR,
} from '../constants'

export async function buildCommand(): Promise<void> {
	// Prompt for source directory
	const srcDir = await text({
		message: 'Source directory',
		defaultValue: '.',
		placeholder: '.',
		validate(value) {
			if (!value) return 'Source directory is required'
		},
	})

	if (isCancel(srcDir)) {
		cancel('Operation cancelled')
		process.exit(0)
	}

	// Build with spinner
	const buildSpinner = spinner()
	buildSpinner.start('Building project')

	try {
		await buildGAS({
			srcDir,
			distDir: join(srcDir, DEFAULT_DIST_DIR),
			publicDir: join(srcDir, DEFAULT_PUBLIC_DIR),
			entryFile: join(srcDir, DEFAULT_ENTRY_FILE),
			outputFile: join(srcDir, DEFAULT_DIST_DIR, DEFAULT_OUTPUT_FILE),
			packageJsonPath: join(srcDir, 'package.json'),
			minify: false,
		})

		buildSpinner.stop('Build completed')
	} catch (error) {
		buildSpinner.stop('Build failed')
		throw error
	}
}

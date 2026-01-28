/**
 * Build command
 * Builds TypeScript to Google Apps Script compatible JavaScript
 */

import { join } from 'node:path'
import { spinner } from '@clack/prompts'
import { buildGAS } from '../builder'
import {
	DEFAULT_DIST_DIR,
	DEFAULT_ENTRY_FILE,
	DEFAULT_OUTPUT_FILE,
	DEFAULT_PUBLIC_DIR,
} from '../constants'

export async function buildCommand(): Promise<void> {
	// Build with spinner
	const buildSpinner = spinner()
	buildSpinner.start('Building project')

	try {
		await buildGAS({
			srcDir: '.',
			distDir: join(DEFAULT_DIST_DIR),
			publicDir: join(DEFAULT_PUBLIC_DIR),
			entryFile: join(DEFAULT_ENTRY_FILE),
			outputFile: join(DEFAULT_DIST_DIR, DEFAULT_OUTPUT_FILE),
			packageJsonPath: join('package.json'),
			minify: false,
		})

		buildSpinner.stop('Build completed')
	} catch (error) {
		buildSpinner.stop('Build failed')
		throw error
	}
}

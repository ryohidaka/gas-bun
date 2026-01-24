/**
 * Push command
 * Push to Google Apps Script
 */

import { spinner } from '@clack/prompts'
import { $ } from 'bun'
import { CLASP_CONFIG_FILE } from '../constants'

export async function pushCommand(): Promise<void> {
	// Push to Apps Script
	const pushSpinner = spinner()
	pushSpinner.start('Pushing to Apps Script')

	try {
		// Check if clasp config exists
		const configExists = await Bun.file(CLASP_CONFIG_FILE).exists()
		if (!configExists) {
			throw new Error(`Clasp configuration not found: ${CLASP_CONFIG_FILE}`)
		}

		// Push using appropriate config
		const result = await $`bunx clasp push --force`
			.env({
				CLASP_CONFIG: CLASP_CONFIG_FILE,
			})
			.nothrow()
			.quiet()

		if (result.exitCode !== 0) {
			throw new Error('Push failed')
		}

		pushSpinner.stop('Pushed to Apps Script')
	} catch (error) {
		pushSpinner.stop('Push failed')
		throw error
	}
}

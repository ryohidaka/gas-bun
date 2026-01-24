/**
 * Deploy command
 * Deploy to Google Apps Script
 */

import { spinner } from '@clack/prompts'
import { $ } from 'bun'
import { CLASP_CONFIG_FILE } from '../constants'

export async function deployCommand(): Promise<void> {
	// Deploy to Apps Script
	const deploySpinner = spinner()
	deploySpinner.start('Deploying to Apps Script')

	try {
		// Check if clasp config exists
		const configExists = await Bun.file(CLASP_CONFIG_FILE).exists()
		if (!configExists) {
			throw new Error(`Clasp configuration not found: ${CLASP_CONFIG_FILE}`)
		}

		// Deploy using appropriate config
		const result = await $`bunx clasp deploy`
			.env({
				CLASP_CONFIG: CLASP_CONFIG_FILE,
			})
			.nothrow()
			.quiet()

		if (result.exitCode !== 0) {
			throw new Error('Deploy failed')
		}

		deploySpinner.stop('Deployed to Apps Script')
	} catch (error) {
		deploySpinner.stop('Deploy failed')
		throw error
	}
}

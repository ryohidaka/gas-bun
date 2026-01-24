/**
 * Open command
 * Open Apps Script project in browser
 */

import { spinner } from '@clack/prompts'
import { $ } from 'bun'
import { CLASP_CONFIG_FILE } from '../constants'

export async function openCommand(): Promise<void> {
	const openSpinner = spinner()
	openSpinner.start('Opening Apps Script project')

	try {
		// Check if clasp config exists
		const configExists = await Bun.file(CLASP_CONFIG_FILE).exists()
		if (!configExists) {
			throw new Error(`Clasp configuration not found: ${CLASP_CONFIG_FILE}`)
		}

		// Open using appropriate config
		const result = await $`bunx clasp open`
			.env({
				CLASP_CONFIG: CLASP_CONFIG_FILE,
			})
			.nothrow()

		if (result.exitCode !== 0) {
			throw new Error('Failed to open project')
		}

		openSpinner.stop('Opened in browser')
	} catch (error) {
		openSpinner.stop('Failed to open')
		throw error
	}
}

#!/usr/bin/env bun

/**
 * CLI entry point for gas-bun
 */

import { cancel, intro, outro } from '@clack/prompts'
import { renderFilled } from 'oh-my-logo'
import { buildCommand } from './cli/build'
import { createCommand } from './cli/create'
import { deployCommand } from './cli/deploy'
import { openCommand } from './cli/open'
import { pushCommand } from './cli/push'

/**
 * Parse CLI arguments
 */
function parseArgs() {
	const args = process.argv.slice(2)
	return {
		command: args[0],
	}
}

/**
 * Main CLI handler
 */
async function main() {
	await renderFilled('gas-bun', {
		palette: 'sunset',
		font: 'block',
	})

	const { command } = parseArgs()

	// Execute command
	try {
		switch (command) {
			case 'create':
				await createCommand()
				break

			case 'build':
				intro('🔨 Building project')
				await buildCommand()
				outro('✨ Build complete')
				break

			case 'push':
				intro('📤 Pushing to Apps Script')
				await pushCommand()
				outro('✨ Push complete')
				break

			case 'deploy':
				intro('🚀 Deploying to Apps Script')
				await deployCommand()
				outro('✨ Deploy complete')
				break

			case 'open':
				await openCommand()
				break

			default:
				console.log('Usage: gas-bun <command>')
				console.log('\nCommands:')
				console.log('  create       Create new project from template')
				console.log('  build        Build TypeScript to GAS')
				console.log('  push         Build and push to Apps Script')
				console.log('  deploy       Build and deploy to Apps Script')
				console.log('  open         Open Apps Script project in browser')
				process.exit(1)
		}
	} catch (error) {
		cancel(`Error: ${error instanceof Error ? error.message : String(error)}`)
		process.exit(1)
	}
}

main()

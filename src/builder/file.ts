/**
 * File system utilities
 * Handle directory operations and asset copying
 */

import { mkdir, rm } from 'node:fs/promises'
import { log } from '@clack/prompts'
import { $ } from 'bun'

/**
 * Clean and prepare dist directory
 * Removes existing dist folder and creates a fresh one
 */
export async function cleanDist(distDir: string): Promise<void> {
	try {
		await rm(distDir, { recursive: true, force: true })
	} catch (error) {
		// Directory doesn't exist, ignore
		console.error(error)
	}
	await mkdir(distDir, { recursive: true })
}

/**
 * Copy public directory to dist
 * Copies static assets like appsscript.json to output directory
 */
export async function copyPublicAssets(
	publicDir: string,
	distDir: string,
): Promise<void> {
	try {
		await $`cp -r ${publicDir}/* ${distDir}/`.nothrow().quiet()
		log.success('Copied public assets')
	} catch (error) {
		// No public directory, ignore
		console.error(error)
	}
}

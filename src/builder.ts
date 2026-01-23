/**
 * Google Apps Script Builder
 * Core build logic for converting TypeScript to GAS-compatible code
 */

import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { log } from '@clack/prompts'
import { build } from 'bun'
import { extractFunctions } from './builder/code'
import { cleanDist, copyPublicAssets } from './builder/file'

/**
 * Build options for Google Apps Script compilation
 */
export interface BuildOptions {
	/** Source directory path */
	srcDir: string
	/** Distribution directory path */
	distDir: string
	/** Public assets directory path (optional) */
	publicDir?: string
	/** Entry file path */
	entryFile: string
	/** Output file path */
	outputFile: string
	/** Path to package.json */
	packageJsonPath: string
	/** Enable code minification */
	minify?: boolean
}

/**
 * Build with Bun and extract functions
 * Compiles TypeScript to IIFE format and extracts plain function declarations
 */
async function buildWithBun(
	entryFile: string,
	distDir: string,
	minify: boolean,
): Promise<string> {
	try {
		const result = await build({
			entrypoints: [entryFile],
			outdir: distDir,
			target: 'browser',
			format: 'iife',
			minify,
			splitting: false,
			sourcemap: 'none',
			naming: {
				entry: 'temp.js',
			},
		})

		if (!result.success) {
			throw new Error('Build failed')
		}

		const tempFile = join(distDir, 'temp.js')
		const code = await readFile(tempFile, 'utf-8')
		await Bun.write(tempFile, '') // Clear temp file
		await Bun.$`rm ${tempFile}`.nothrow().quiet()

		// Extract only function declarations
		return extractFunctions(code)
	} catch (error) {
		log.error('Error in buildWithBun')
		throw error
	}
}

/**
 * Main build function for Google Apps Script
 * Orchestrates the entire build process from TypeScript to GAS-compatible output
 *
 * @param options - Build configuration options
 * @returns Promise that resolves when build is complete
 *
 * @example
 * ```typescript
 * import { buildGAS } from "gas-bun";
 *
 * await buildGAS({
 *   srcDir: "./src",
 *   distDir: "./dist",
 *   publicDir: "./public",
 *   entryFile: "./src/index.ts",
 *   outputFile: "./dist/Code.gs",
 *   packageJsonPath: "./package.json",
 *   minify: false,
 * });
 * ```
 */
export async function buildGAS(options: BuildOptions): Promise<void> {
	try {
		log.info('Building project...')

		// Validate entry file exists
		try {
			await readFile(options.entryFile, 'utf-8')
		} catch {
			throw new Error(`Entry file not found: ${options.entryFile}`)
		}

		// Clean output directory
		await cleanDist(options.distDir)

		// Copy static assets
		if (options.publicDir) {
			await copyPublicAssets(options.publicDir, options.distDir)
		}

		// Build TypeScript to JavaScript
		const code = await buildWithBun(
			options.entryFile,
			options.distDir,
			options.minify ?? false,
		)

		// Write output file
		await writeFile(options.outputFile, code, 'utf-8')

		log.success('Build completed successfully')
		log.info(`Output: ${options.outputFile}`)
	} catch (error) {
		log.error('Build failed')
		throw error
	}
}

/**
 * Create command
 * Create new Apps Script project from template
 */

import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
	cancel,
	confirm,
	intro,
	isCancel,
	log,
	outro,
	select,
	spinner,
	text,
} from '@clack/prompts'
import { $ } from 'bun'
import { downloadTemplate } from 'giget'
import { CLASP_CONFIG_FILE, REPO } from '../../src/constants'

/**
 * Add scripts to package.json
 */
async function addScriptsToPackageJson(
	projectPath: string,
	useBiome: boolean,
	includeTests: boolean,
): Promise<void> {
	try {
		const packageJsonPath = join(projectPath, 'package.json')
		const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf-8'))

		// Base scripts
		packageJson.scripts = {
			...packageJson.scripts,
			build: 'bunx gas-bun build',
			push: 'bunx gas-bun push',
			deploy: 'bunx gas-bun deploy',
			open: 'bunx gas-bun open',
		}

		// Add Biome scripts if requested
		if (useBiome) {
			packageJson.scripts = {
				...packageJson.scripts,
				lint: 'biome check .',
				'lint:fix': 'biome check --write .',
			}
		}

		// Add test scripts if requested
		if (includeTests) {
			packageJson.scripts = {
				...packageJson.scripts,
				test: 'bun test',
				'test:coverage': 'bun test --coverage',
				'test:watch': 'bun test --watch',
			}
		}

		await writeFile(
			packageJsonPath,
			JSON.stringify(packageJson, null, 2),
			'utf-8',
		)
	} catch (error) {
		log.error('Failed to add scripts to package.json')
		throw error
	}
}

/**
 * Download template from GitHub repository
 */
async function downloadTemplateFromRepo(
	projectPath: string,
	projectTitle: string,
): Promise<void> {
	try {
		const templateSpinner = spinner()
		templateSpinner.start('Downloading template from GitHub')

		// Download template using giget to parent directory
		const parentDir = join(projectPath, '..')
		const projectName = projectPath.split('/').pop() || projectTitle

		await downloadTemplate(REPO, {
			dir: projectName,
			cwd: parentDir,
			force: true,
			forceClean: false,
		})

		templateSpinner.stop('Template downloaded')

		// Verify package.json exists
		const packageJsonPath = join(projectPath, 'package.json')
		if (!existsSync(packageJsonPath)) {
			throw new Error('Template structure is incorrect: package.json not found')
		}

		// Replace PROJECT_NAME in files
		const filesToUpdate = [
			join(projectPath, 'package.json'),
			join(projectPath, 'README.md'),
		]

		for (const file of filesToUpdate) {
			if (existsSync(file)) {
				let content = await readFile(file, 'utf-8')
				content = content.replace(/PROJECT_NAME/g, projectTitle)
				await writeFile(file, content, 'utf-8')
			}
		}
	} catch (error) {
		log.error('Failed to download template')
		throw error
	}
}
/**
 * Create new project from template
 */
async function createProject(
	projectTitle: string,
	useBiome: boolean,
	includeTests: boolean,
): Promise<string> {
	const projectPath = join(process.cwd(), projectTitle)

	// Check if project already exists
	if (existsSync(projectPath)) {
		const overwrite = await confirm({
			message: `Directory '${projectTitle}' already exists. Overwrite?`,
			initialValue: false,
		})

		if (isCancel(overwrite) || !overwrite) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Clean existing directory
		try {
			await $`rm -rf ${projectPath}`.quiet()
			log.info('Cleaned existing directory')
		} catch (error) {
			log.error('Failed to clean existing directory')
			throw error
		}
	}

	const createSpinner = spinner()
	createSpinner.start('Creating project')

	try {
		// Initialize bun project
		await $`bun init ${projectTitle} -y`.quiet()
		createSpinner.message('Initialized bun project')

		// Install required dependencies
		await $`cd ${projectPath} && bun add -D @google/clasp`.quiet()
		await $`cd ${projectPath} && bun add -D @types/google-apps-script`.quiet()
		createSpinner.message('Installed GAS dependencies')

		// Download template from GitHub
		await downloadTemplateFromRepo(projectPath, projectTitle)
		createSpinner.message('Downloaded template')

		// Remove test file if not requested
		if (!includeTests) {
			try {
				const testFilePath = join(projectPath, 'index.test.ts')
				if (existsSync(testFilePath)) {
					await $`rm ${testFilePath}`.quiet()
					createSpinner.message('Removed test file')
				}
			} catch {
				log.warn('Failed to remove test file')
			}
		}

		// Remove Biome if not requested
		if (!useBiome) {
			try {
				await $`cd ${projectPath} && bun remove @biomejs/biome`.quiet()
				const biomeConfigPath = join(projectPath, 'biome.json')
				if (existsSync(biomeConfigPath)) {
					await $`rm ${biomeConfigPath}`.quiet()
				}
				createSpinner.message('Removed Biome')
			} catch {
				log.warn('Failed to remove Biome')
			}
		}

		// Append to .gitignore
		try {
			const gitignorePath = join(projectPath, '.gitignore')
			const claspIgnore = `\n# clasp\n${CLASP_CONFIG_FILE}\n`

			if (existsSync(gitignorePath)) {
				const currentContent = await readFile(gitignorePath, 'utf-8')
				if (!currentContent.includes(CLASP_CONFIG_FILE)) {
					await writeFile(gitignorePath, currentContent + claspIgnore, 'utf-8')
				}
			} else {
				await writeFile(gitignorePath, claspIgnore, 'utf-8')
			}
			createSpinner.message('Updated .gitignore')
		} catch {
			log.warn('Failed to update .gitignore')
		}

		// Add scripts to package.json
		await addScriptsToPackageJson(projectPath, useBiome, includeTests)
		createSpinner.message('Updated package.json scripts')

		createSpinner.stop('Project created')
		return projectPath
	} catch (error) {
		createSpinner.stop('Failed to create project')
		throw error
	}
}

/**
 * Build project
 */
async function buildProject(projectPath: string): Promise<void> {
	const buildSpinner = spinner()
	buildSpinner.start('Building project')

	try {
		const result = await $`cd ${projectPath} && bun run build`.nothrow().quiet()

		if (result.exitCode !== 0) {
			buildSpinner.stop('Build failed')
			log.error('Build command returned non-zero exit code')
			throw new Error('Build failed')
		}

		buildSpinner.stop('Project built successfully')
	} catch (error) {
		buildSpinner.stop('Build failed')
		log.error('Failed to build project')
		throw error
	}
}

/**
 * Create CLASP project
 */
async function createClaspProject(
	projectPath: string,
	projectTitle: string,
	parentId?: string,
	type?: string,
): Promise<void> {
	const claspSpinner = spinner()
	claspSpinner.start('Creating Apps Script project')

	try {
		// biome-ignore lint/suspicious/noImplicitAnyLet: <result>
		let result

		if (parentId) {
			result =
				await $`cd ${projectPath} && bunx clasp create --title ${projectTitle} --parentId ${parentId} --rootDir ./dist`
					.nothrow()
					.quiet()
		} else {
			result =
				await $`cd ${projectPath} && bunx clasp create --type ${type} --title ${projectTitle} --rootDir ./dist`
					.nothrow()
					.quiet()
		}

		if (result.exitCode !== 0) {
			claspSpinner.stop('Failed to create Apps Script project')
			log.error('CLASP command returned non-zero exit code')
			throw new Error('CLASP project creation failed')
		}

		claspSpinner.stop('Apps Script project created')
	} catch (error) {
		claspSpinner.stop('Failed to create Apps Script project')
		log.error('Failed to initialize CLASP')
		throw error
	}
}

/**
 * Initialize Git repository
 */
async function initGitRepo(projectPath: string): Promise<void> {
	const gitSpinner = spinner()
	gitSpinner.start('Initializing Git repository')

	try {
		await $`cd ${projectPath} && git init`.nothrow().quiet()
		await $`cd ${projectPath} && git add -A`.nothrow().quiet()
		await $`cd ${projectPath} && git commit -m "Initial commit from gas-bun"`
			.nothrow()
			.quiet()

		gitSpinner.stop('Git repository initialized')
	} catch (error) {
		gitSpinner.stop('Failed to initialize Git repository')
		log.error('Git initialization failed')
		throw error
	}
}

/**
 * Main create command
 */
export async function createCommand(): Promise<void> {
	intro('🚀 Create new Apps Script project with gas-bun')

	try {
		// Prompt for project title
		const projectTitle = await text({
			message: 'Project title',
			placeholder: 'my-gas-project',
			validate(value) {
				if (!value) return 'Project title is required'
				if (
					!/^(?:(?:@(?:[a-z0-9-*~][a-z0-9-*._~]*)?\/[a-z0-9-._~])|[a-z0-9-~])[a-z0-9-._~]*$/.test(
						value,
					)
				) {
					return 'Invalid package name format'
				}
			},
		})

		if (isCancel(projectTitle)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Ask for Biome setup
		const useBiome = await confirm({
			message: 'Add Biome for linting and formatting?',
			initialValue: true,
		})

		if (isCancel(useBiome)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Ask for test file
		const includeTests = await confirm({
			message: 'Include test file?',
			initialValue: true,
		})

		if (isCancel(includeTests)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Ask if build now
		const buildNow = await confirm({
			message: 'Build project now?',
			initialValue: true,
		})

		if (isCancel(buildNow)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Ask for CLASP initialization
		const initClasp = await confirm({
			message: 'Initialize Apps Script project with clasp?',
			initialValue: true,
		})

		if (isCancel(initClasp)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		// Create project from template
		const projectPath = await createProject(
			projectTitle,
			useBiome,
			includeTests,
		)

		// Build project if requested
		if (buildNow) {
			await buildProject(projectPath)
		}

		// Setup CLASP if requested
		if (initClasp) {
			// Ask for parent ID
			const parentId = await text({
				message: 'Parent folder ID (optional)',
				placeholder: 'Leave empty to skip',
			})

			if (isCancel(parentId)) {
				cancel('Operation cancelled')
				process.exit(0)
			}

			if (parentId) {
				await createClaspProject(projectPath, projectTitle, parentId)
			} else {
				// Select project type
				const type = await select({
					message: 'Select project type',
					options: [
						{ value: 'standalone', label: 'Standalone' },
						{ value: 'docs', label: 'Google Docs' },
						{ value: 'sheets', label: 'Google Sheets' },
						{ value: 'slides', label: 'Google Slides' },
						{ value: 'forms', label: 'Google Forms' },
						{ value: 'webapp', label: 'Web App' },
						{ value: 'api', label: 'API' },
					],
				})

				if (isCancel(type)) {
					cancel('Operation cancelled')
					process.exit(0)
				}

				await createClaspProject(
					projectPath,
					projectTitle,
					undefined,
					type as string,
				)
			}
		}

		// Ask for Git repository initialization
		const initGitChoice = await confirm({
			message: 'Initialize a new git repository?',
			initialValue: false,
		})

		if (isCancel(initGitChoice)) {
			cancel('Operation cancelled')
			process.exit(0)
		}

		if (initGitChoice) {
			await initGitRepo(projectPath)
		}

		// Build next steps message
		const nextSteps = [`cd ${projectTitle}`]
		if (!buildNow) {
			nextSteps.push('bun run build')
		}
		if (useBiome) {
			nextSteps.push('bun run lint')
		}

		outro(`✨ Project created successfully!

Next steps:
  ${nextSteps.join('\n  ')}

${initClasp ? 'Your Apps Script project is ready to deploy!' : "Run 'bunx clasp create' to set up Apps Script later."}
`)
	} catch (error) {
		log.error(
			`Error: ${error instanceof Error ? error.message : String(error)}`,
		)
		cancel('Project creation failed')
		process.exit(1)
	}
}

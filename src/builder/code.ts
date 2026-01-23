/**
 * Code processing utilities
 * Extract and transform JavaScript code for GAS compatibility
 */

/**
 * Extract only function declarations from code
 * Removes module system helpers and preserves proper indentation
 */
export function extractFunctions(code: string): string {
	const lines = code.split('\n')
	const functions: string[] = []
	let currentFunction: string[] = []
	let braceCount = 0
	let inFunction = false
	let baseIndent = 0

	for (const line of lines) {
		const trimmed = line.trim()

		// Detect function start
		if (!inFunction && trimmed.startsWith('function ')) {
			inFunction = true

			// Calculate base indentation level
			const match = line.match(/^\s*/)
			baseIndent = match ? match[0].length : 0

			// Remove base indentation from first line
			currentFunction = [line.slice(baseIndent)]

			braceCount =
				(line.match(/{/g) || []).length - (line.match(/}/g) || []).length

			// Handle single-line function
			if (braceCount === 0) {
				functions.push(currentFunction.join('\n'))
				currentFunction = []
				inFunction = false
			}
			continue
		}

		// Process function body
		if (inFunction) {
			// Remove base indentation consistently
			const processedLine =
				line.length >= baseIndent && line.substring(0, baseIndent).trim() === ''
					? line.slice(baseIndent)
					: line.trimStart()

			currentFunction.push(processedLine)
			braceCount += (line.match(/{/g) || []).length
			braceCount -= (line.match(/}/g) || []).length

			// Detect function end
			if (braceCount === 0) {
				functions.push(currentFunction.join('\n'))
				currentFunction = []
				inFunction = false
			}
		}
	}

	return functions.join('\n\n')
}

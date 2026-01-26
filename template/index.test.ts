import { expect, spyOn, test } from 'bun:test'
import { myFunction } from './index'

// Mock the global Logger object used in GAS environment
global.Logger = {
	log: (message: string) => console.log(message),
} as GoogleAppsScript.Base.Logger

test('myFunction should call Logger.log with correct message', () => {
	// Create a spy on the Logger.log method
	const logSpy = spyOn(Logger, 'log')

	myFunction()

	// Assertions
	expect(logSpy).toHaveBeenCalled()
	expect(logSpy).toHaveBeenCalledWith('Hello via Bun!')

	// Clean up the spy
	logSpy.mockRestore()
})

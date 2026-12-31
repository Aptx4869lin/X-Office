import { setBuiltInAiForTests } from '../src/builtin-ai'

/** vitest setup file for the upstream suites; never imported by the app. */
setBuiltInAiForTests(true)

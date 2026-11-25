#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { projectCliOptions } from '../project/cli-options.ts'

const USAGE = `Usage:
  ar-cards-editor [--project <dir>]                         start the editor
  ar-cards-editor optimize [model|song] [--project <dir>]   re-run asset compression`

const { positionals } = parseArgs({
  options: projectCliOptions,
  allowPositionals: true,
})
const [command = 'edit', ...commandArgs] = positionals

const commands: Record<string, () => Promise<void>> = {
  edit: async () => {
    const { startEditor } = await import('../server/main.ts')
    await startEditor()
  },
  optimize: async () => {
    const { optimizeAssets } = await import('./optimize-assets.ts')
    await optimizeAssets(commandArgs[0])
  },
}

const runCommand = commands[command]
if (runCommand) await runCommand()
else {
  console.error(USAGE)
  process.exitCode = 1
}

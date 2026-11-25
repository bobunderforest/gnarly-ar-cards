import { parseArgs } from 'node:util'
import { projectCliOptions } from './cli-options.ts'
import { loadProject } from './locate-project.ts'

const { values } = parseArgs({
  options: projectCliOptions,
  strict: false,
  allowPositionals: true,
})

const projectDirFlag =
  typeof values.project === 'string' ? values.project : undefined

export const { root: projectRoot, config: projectConfig } =
  await loadProject(projectDirFlag)

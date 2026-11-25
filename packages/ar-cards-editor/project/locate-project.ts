import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import {
  PROJECT_CONFIG_FILE,
  resolveProjectConfig,
  type ProjectConfigOverrides,
} from '../config/project-config.ts'

const hasConfigFile = (dir: string) =>
  existsSync(join(dir, PROJECT_CONFIG_FILE))

const findProjectRootFrom = (dir: string): string | null => {
  if (hasConfigFile(dir)) return dir
  const parent = dirname(dir)
  return parent === dir ? null : findProjectRootFrom(parent)
}

const projectRootFor = (projectDir: string | undefined) => {
  const root = projectDir
    ? resolve(projectDir)
    : findProjectRootFrom(process.cwd())
  if (root && hasConfigFile(root)) return root
  throw new Error(
    projectDir
      ? `No ${PROJECT_CONFIG_FILE} in ${root}.`
      : `No ${PROJECT_CONFIG_FILE} in ${process.cwd()} or any parent folder. Run from a project or pass --project <dir>.`,
  )
}

export const loadProject = async (projectDir: string | undefined) => {
  const root = projectRootFor(projectDir)
  const configUrl = pathToFileURL(join(root, PROJECT_CONFIG_FILE)).href
  const { default: overrides } = (await import(configUrl)) as {
    default?: ProjectConfigOverrides
  }
  return { root, config: resolveProjectConfig(overrides) }
}

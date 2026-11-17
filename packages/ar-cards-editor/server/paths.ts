import { fileURLToPath } from 'node:url'
import { join, relative, isAbsolute } from 'node:path'

export const repoRoot = fileURLToPath(new URL('../../', import.meta.url))

export const absolutePath = (repoRelativePath: string) =>
  join(repoRoot, ...repoRelativePath.split('/'))

export const isInsideDir = (dir: string, path: string) => {
  const fromDir = relative(dir, path)
  return fromDir !== '' && !fromDir.startsWith('..') && !isAbsolute(fromDir)
}

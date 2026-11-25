import { dirname, join, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import { projectRoot } from './current-project.ts'

const editorPackageRoot = dirname(
  fileURLToPath(
    import.meta.resolve('@gnarlycode/ar-cards-editor/package.json'),
  ),
)

export const editorPackagePath = (packageRelativePath: string) =>
  join(editorPackageRoot, ...packageRelativePath.split('/'))

export const absolutePath = (projectRelativePath: string) =>
  join(projectRoot, ...projectRelativePath.split('/'))

export const isInsideDir = (dir: string, path: string) => {
  const fromDir = relative(dir, path)
  return fromDir !== '' && !fromDir.startsWith('..') && !isAbsolute(fromDir)
}

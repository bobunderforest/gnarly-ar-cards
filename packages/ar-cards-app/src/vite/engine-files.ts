import { readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join, relative, sep } from 'node:path'
import { engineFolders } from '../engine-urls.ts'

export type EngineFile = {
  servedPath: string
  sourcePath: string
}

type EnginePackage = {
  name: string
  folder: string
  isShipped: (fileName: string) => boolean
}

const LICENSE_FILE = 'LICENSE'
const DIST_FOLDER = 'dist'

const isFaceTrackingFile = (fileName: string) =>
  /^(xr-face\.js|face-.*\.tflite)$/.test(fileName)

const enginePackages: EnginePackage[] = [
  {
    name: '@8thwall/engine',
    folder: engineFolders.engine,
    isShipped: (fileName) => !isFaceTrackingFile(fileName),
  },
  {
    name: '@8thwall/engine-binary',
    folder: engineFolders.slam,
    isShipped: (fileName) => fileName === 'xr-slam.js',
  },
  {
    name: '@8thwall/xrextras',
    folder: engineFolders.extras,
    isShipped: () => true,
  },
]

const { resolve: resolveModule } = createRequire(import.meta.url)

const packageRoot = (name: string) =>
  dirname(resolveModule(`${name}/package.json`))

const filesUnder = (directory: string) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))

const toUrlPath = (path: string) => path.split(sep).join('/')

const shippedFilesOf = ({ name, folder, isShipped }: EnginePackage) => {
  const root = packageRoot(name)
  const dist = join(root, DIST_FOLDER)
  const license: EngineFile = {
    servedPath: `${folder}/${LICENSE_FILE}`,
    sourcePath: join(root, LICENSE_FILE),
  }
  const distFiles = filesUnder(dist)
    .map((sourcePath) => ({
      servedPath: `${folder}/${toUrlPath(relative(dist, sourcePath))}`,
      sourcePath,
    }))
    .filter(
      ({ servedPath }) =>
        servedPath !== license.servedPath && isShipped(basename(servedPath)),
    )
  return [...distFiles, license]
}

export const listEngineFiles = (): EngineFile[] =>
  enginePackages.flatMap(shippedFilesOf)

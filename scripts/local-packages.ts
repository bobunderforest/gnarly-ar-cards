import {
  existsSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const PROJECT_CONFIG_FILE = 'ar-cards.config.ts'
const ownPackageFolders = ['ar-cards-app', 'ar-cards-editor']
const librariesThatMustLoadOnce = [
  'react',
  'react-dom',
  'three',
  '@react-three/fiber',
  '@react-three/drei',
]

const INSTALLED_TARGETS_FILE = 'node_modules/.ar-cards-installed.json'
const viteCacheFolders = ['.vite', '.vite-ar-cards-editor']

const checkoutRoot = dirname(import.meta.dirname)

type PackageLink = {
  name: string
  path: string
  checkout: string
}

type InstalledTargets = Record<string, string>

const checkoutPackages = [
  ...ownPackageFolders.map((folder) => ({
    name: `@gnarlycode/${folder}`,
    checkout: join(checkoutRoot, 'packages', folder),
  })),
  ...librariesThatMustLoadOnce.map((name) => ({
    name,
    checkout: join(checkoutRoot, 'packages/ar-cards-app/node_modules', name),
  })),
]

const packageLinksIn = (projectRoot: string): PackageLink[] =>
  checkoutPackages.map(({ name, checkout }) => ({
    name,
    checkout,
    path: join(projectRoot, 'node_modules', name),
  }))

const isLinkedToCheckout = ({ path, checkout }: PackageLink) =>
  realpathSync(path) === realpathSync(checkout)

const pointLinkAt = (path: string, target: string) => {
  unlinkSync(path)
  symlinkSync(target, path, 'junction')
}

const readInstalledTargets = (projectRoot: string): InstalledTargets => {
  const file = join(projectRoot, INSTALLED_TARGETS_FILE)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
}

const useCheckout = (projectRoot: string, links: PackageLink[]) => {
  const installedLinks = links.filter((link) => !isLinkedToCheckout(link))
  const installedTargets = {
    ...readInstalledTargets(projectRoot),
    ...Object.fromEntries(
      installedLinks.map(({ name, path }) => [name, realpathSync(path)]),
    ),
  }
  writeFileSync(
    join(projectRoot, INSTALLED_TARGETS_FILE),
    JSON.stringify(installedTargets, null, 2),
  )
  for (const { path, checkout } of installedLinks) pointLinkAt(path, checkout)
}

const useInstalled = (projectRoot: string, links: PackageLink[]) => {
  const installedTargets = readInstalledTargets(projectRoot)
  const restorations = links.filter(isLinkedToCheckout).map((link) => {
    const target = installedTargets[link.name]
    if (!target || !existsSync(target))
      throw new Error(
        `Cannot find the installed ${link.name}. Run pnpm install in ${projectRoot} instead.`,
      )
    return { path: link.path, target }
  })
  for (const { path, target } of restorations) pointLinkAt(path, target)
}

const clearBundledPackages = (projectRoot: string) => {
  for (const folder of viteCacheFolders)
    rmSync(join(projectRoot, 'node_modules', folder), {
      recursive: true,
      force: true,
    })
}

const actions: Record<
  string,
  {
    apply: (projectRoot: string, links: PackageLink[]) => void
    done: string
  }
> = {
  link: { apply: useCheckout, done: 'now uses the local packages' },
  unlink: { apply: useInstalled, done: 'now uses the npm packages' },
}

const projectRootFrom = (projectDir: string | undefined) => {
  if (!projectDir)
    throw new Error('Pass the project folder, e.g. ../my-ar-project')
  const root = resolve(projectDir)
  if (!existsSync(join(root, PROJECT_CONFIG_FILE)))
    throw new Error(`No ${PROJECT_CONFIG_FILE} in ${root}`)
  return root
}

const run = (
  actionName: string | undefined,
  projectDir: string | undefined,
) => {
  const action = actions[actionName ?? '']
  if (!action) throw new Error('Use: link <project> or unlink <project>')
  const projectRoot = projectRootFrom(projectDir)
  const links = packageLinksIn(projectRoot)
  const missing = links.find(({ path }) => !existsSync(path))
  if (missing)
    throw new Error(
      `${missing.name} is not installed in ${projectRoot}. Run pnpm install there first.`,
    )
  action.apply(projectRoot, links)
  clearBundledPackages(projectRoot)
  console.log(`${projectRoot} ${action.done}`)
  console.log('Restart the dev server and editor if they are running.')
}

try {
  run(process.argv[2], process.argv[3])
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}

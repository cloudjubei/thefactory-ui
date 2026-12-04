import { existsSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'

type PackageJson = {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * The real folders of this project's `file:` dependencies (thefactory-tools and its siblings), as
 * patterns for Vitest's `server.deps.external`. They are symlinked into node_modules, so Vite
 * resolves them outside it and would run each of their modules through its own transform, again in
 * every test file: about 7s of loading per file. Listed as external, Node loads them natively.
 * `vi.mock` of these packages still applies to the project's own imports of them.
 */
export function linkedPackagePatterns(root: string): RegExp[] {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as PackageJson
  const deps = { ...pkg.dependencies, ...pkg.devDependencies }
  return Object.entries(deps)
    .filter(([, spec]) => spec.startsWith('file:'))
    .map(([name]) => path.join(root, 'node_modules', name))
    .filter((link) => existsSync(link))
    .map((link) => new RegExp(escapeRegExp(realpathSync(link) + path.sep)))
}

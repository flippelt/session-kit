import { KitError } from '../errors.js'
import { ensureTrailingNewline, withFrontmatter } from '../frontmatter.js'
import { toJson } from '../json.js'
import { isSafeRelPath, normalizeRelPath } from '../paths.js'
import type { Kit } from '../schema.js'
import type { EmittedFile } from '../types.js'

type TerminalFile = NonNullable<Kit['terminal']>['files'][number]

/** Campos do arquivo que viram front-matter, na ordem em que saem. */
const FRONTMATTER_KEYS = [
  'locked',
  'password',
  'crackable',
  'crackDC',
  'crackAttempts',
  'checkDC',
  'decryptGame',
  'tracer',
  'security',
  'caliber',
  'firewall',
  'saveDC',
  'firewallEffect',
  'firewallMessage',
] as const satisfies readonly (keyof TerminalFile)[]

export function emitItr(kit: Kit): EmittedFile[] {
  const terminal = kit.terminal
  if (!terminal) return []

  const base = `itr/${terminal.theme}/${terminal.id}`
  const scenario = {
    id: terminal.id,
    name: terminal.name,
    motd: terminal.motd ?? [],
    commands: terminal.commands ?? {},
    ...(terminal.rules ? { rules: terminal.rules } : {}),
  }
  const files: EmittedFile[] = [{ path: `${base}/scenario.json`, content: toJson(scenario) }]

  for (const file of terminal.files) {
    if (!isSafeRelPath(file.path)) {
      throw new KitError(`Caminho de arquivo inseguro no terminal: ${file.path}`)
    }
    const rel = normalizeRelPath(file.path)
    const meta: Record<string, unknown> = {}
    for (const key of FRONTMATTER_KEYS) {
      if (file[key] !== undefined) meta[key] = file[key]
    }

    const content =
      Object.keys(meta).length > 0 ? withFrontmatter(meta, file.content) : ensureTrailingNewline(file.content)
    files.push({ path: `${base}/files/${rel}`, content })
  }

  return files
}

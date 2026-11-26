import { readFileSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
const spec = JSON.parse(
  readFileSync(
    process.argv.find((a) => a.endsWith('.json')) || 'contracts/fastapi.openapi.json',
    'utf8',
  ),
)
function type(s) {
  if (s.$ref) return s.$ref.split('/').pop()
  if (s.enum) return s.enum.map((v) => JSON.stringify(v)).join(' | ')
  if (s.anyOf) return s.anyOf.map(type).join(' | ')
  if (s.type === 'array') return 'Array<' + type(s.items) + '>'
  return (
    { integer: 'number', number: 'number', string: 'string', null: 'null', boolean: 'boolean' }[
      s.type
    ] || 'unknown'
  )
}
const schemas = Object.entries(spec.components.schemas).sort(([a], [b]) => a.localeCompare(b))
const output =
  '// Generated from contracts/fastapi.openapi.json.\n' +
  schemas
    .map(
      ([name, s]) =>
        'export interface ' +
        name +
        ' {\n' +
        Object.entries(s.properties || {})
          .sort(([a], [b]) => a.localeCompare(b))
          .map(
            ([key, value]) =>
              '  ' + key + (s.required?.includes(key) ? '' : '?') + ': ' + type(value),
          )
          .join('\n') +
        '\n}',
    )
    .join('\n\n') +
  '\n'
const operations = Object.entries(spec.paths)
  .flatMap(([path, methods]) =>
    Object.keys(methods)
      .sort()
      .map((m) => m.toUpperCase() + ' ' + path),
  )
  .sort()
const content =
  output + '\nexport const operations = ' + JSON.stringify(operations, null, 2) + ' as const\n'
const file = 'src/shared/api/generated/openapi.ts'
if (process.argv.includes('--check')) {
  const snapshot = JSON.parse(readFileSync('contracts/fastapi.openapi.json', 'utf8'))
  if (
    !isDeepStrictEqual(spec.paths, snapshot.paths) ||
    !isDeepStrictEqual(spec.components, snapshot.components)
  )
    throw Error('FastAPI operations or schemas differ from the reviewed snapshot.')
  if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== content)
    throw Error('API contract changed. Review and regenerate.')
} else writeFileSync(file, content)

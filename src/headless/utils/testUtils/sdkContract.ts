import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'

const GENERATED = join(process.cwd(), 'src/headless/api/generated')
const read = (file: string): string => readFileSync(join(GENERATED, file), 'utf8')

/** Every operation of the generated client: its `METHOD /path`, and the name its types begin with. */
export function sdkOperations(): Map<string, string> {
  const operations = new Map<string, string>()
  for (const [, method = '', name = '', url = ''] of read('sdk.gen.ts').matchAll(
    /\.(get|post|put|patch|delete)<\s*(\w+?)(?:Responses)?\b[\s\S]*?url: '([^']+)'/g,
  )) {
    operations.set(`${method.toUpperCase()} ${url}`, name)
  }
  return operations
}

/** A type of the generated client by its name; undefined when it declares none. */
function declaredType(name: string): ts.TypeNode | undefined {
  const [text] = new RegExp(`export type ${name} =[\\s\\S]*?\\n(?=\\n)`).exec(
    read('types.gen.ts'),
  ) ?? ['']
  const { statements } = ts.createSourceFile('type.ts', text, ts.ScriptTarget.Latest, true)
  const [statement] = statements
  return statement && ts.isTypeAliasDeclaration(statement) ? statement.type : undefined
}

function problemsOf(type: ts.TypeNode, value: unknown, at: string): string[] {
  if (ts.isTypeReferenceNode(type)) {
    const [item] = type.typeArguments ?? []
    const name = type.typeName.getText()
    if (name === 'Array' && item) {
      if (!Array.isArray(value)) return [`${at} is no list`]
      return value.flatMap((held, i) => problemsOf(item, held, `${at}[${i}]`))
    }
    const named = declaredType(name)
    if (named) return problemsOf(named, value, at)
  }
  if (ts.isUnionTypeNode(type)) {
    const found = type.types.map((side) => problemsOf(side, value, at))
    return found.some((problems) => problems.length === 0) ? [] : found.flat()
  }
  if (ts.isTypeLiteralNode(type)) {
    if (typeof value !== 'object' || value === null) return [`${at} is no object`]
    const held = new Map(Object.entries(value))
    const problems = type.members.flatMap((member) => {
      if (!ts.isPropertySignature(member) || !member.type) return [`${at} cannot be read here`]
      const name = member.name.getText()
      const own = held.get(name)
      held.delete(name)
      if (own === undefined) return member.questionToken ? [] : [`${at}.${name} is missing`]
      return problemsOf(member.type, own, `${at}.${name}`)
    })
    return [...problems, ...[...held.keys()].map((name) => `${at}.${name} is not taken`)]
  }
  const text = type.getText()
  if (ts.isLiteralTypeNode(type))
    return `'${String(value)}'` === text ? [] : [`${at} is not ${text}`]
  if (!['string', 'number', 'boolean'].includes(text)) return [`${at} cannot be read here: ${text}`]
  return typeof value === text ? [] : [`${at} is no ${text}`]
}

/**
 * What keeps a request body from being the one an operation takes, by the
 * generated types; empty when nothing does. A type it cannot read is a problem
 * too, so that no body passes unread.
 */
export function sdkBodyProblems(name: string, body: unknown): string[] {
  const [declared] = new RegExp(`export type ${name}Data = \\{[\\s\\S]*?\\n\\}`).exec(
    read('types.gen.ts'),
  ) ?? ['']
  const [statement] = ts.createSourceFile(
    'data.ts',
    declared,
    ts.ScriptTarget.Latest,
    true,
  ).statements
  if (
    !statement ||
    !ts.isTypeAliasDeclaration(statement) ||
    !ts.isTypeLiteralNode(statement.type)
  ) {
    return [`the client has no operation ${name}`]
  }
  const taken = statement.type.members.find((member) => member.name?.getText() === 'body')
  if (!taken || !ts.isPropertySignature(taken) || !taken.type)
    return [`${name} cannot be read here`]
  if (taken.type.getText() === 'never') return body === undefined ? [] : ['body is not taken']
  return problemsOf(taken.type, body, 'body')
}

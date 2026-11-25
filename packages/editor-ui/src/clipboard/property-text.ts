export type PropertyStruct = { [key: string]: PropertyValue }
export type PropertyValue = number | boolean | string | null | PropertyStruct

export const isStruct = (value: PropertyValue): value is PropertyStruct =>
  typeof value === 'object' && value !== null

const formatNumber = (value: number) =>
  Number.isInteger(value) ? value.toFixed(1) : String(value)

const formatString = (value: string) =>
  `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`

export const formatPropertyValue = (value: PropertyValue): string => {
  if (value === null) return 'None'
  if (typeof value === 'number') return formatNumber(value)
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'string') return formatString(value)
  const members = Object.entries(value).map(
    ([key, member]) => `${key}=${formatPropertyValue(member)}`,
  )
  return `(${members.join(',')})`
}

class PropertyTextReader {
  private position = 0
  private readonly text: string

  constructor(text: string) {
    this.text = text.trim()
  }

  readAll(): PropertyValue {
    const value = this.readValue()
    this.skipSpaces()
    if (this.position !== this.text.length) throw new Error('Trailing text')
    return value
  }

  private skipSpaces() {
    while (/\s/.test(this.text[this.position] ?? '')) this.position++
  }

  private readValue(): PropertyValue {
    this.skipSpaces()
    const next = this.text[this.position]
    if (next === '(') return this.readStruct()
    if (next === '"') return this.readString()
    return this.readWord()
  }

  private readStruct(): PropertyStruct {
    this.position++
    const struct: PropertyStruct = {}
    this.skipSpaces()
    while (this.text[this.position] !== ')') {
      const key = this.readKey()
      struct[key] = this.readValue()
      this.skipSpaces()
      if (this.text[this.position] === ',') this.position++
      else if (this.text[this.position] !== ')') throw new Error('Expected ,')
      this.skipSpaces()
    }
    this.position++
    return struct
  }

  private readKey() {
    this.skipSpaces()
    const match = /^[A-Za-z_][\w]*/.exec(this.text.slice(this.position))
    if (!match) throw new Error('Expected key')
    this.position += match[0].length
    this.skipSpaces()
    if (this.text[this.position] !== '=') throw new Error('Expected =')
    this.position++
    return match[0]
  }

  private readString() {
    this.position++
    let result = ''
    while (this.position < this.text.length) {
      const char = this.text[this.position++]!
      if (char === '"') return result
      result += char === '\\' ? (this.text[this.position++] ?? '') : char
    }
    throw new Error('Unclosed string')
  }

  private readWord(): PropertyValue {
    const match = /^[^,()\s]+/.exec(this.text.slice(this.position))
    if (!match) throw new Error('Expected value')
    this.position += match[0].length
    const word = match[0]
    if (word === 'True') return true
    if (word === 'False') return false
    if (word === 'None') return null
    const number = Number(word)
    return Number.isFinite(number) ? number : word
  }
}

export const parsePropertyValue = (text: string): PropertyValue | undefined => {
  try {
    return new PropertyTextReader(text).readAll()
  } catch {
    return undefined
  }
}

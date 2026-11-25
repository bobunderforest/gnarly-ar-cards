import { useEffect, useEffectEvent } from 'react'

export type Hotkey = {
  keys: string
  run: (event: KeyboardEvent) => void
  whileTyping?: boolean
  preventDefault?: boolean
}

type Chord = {
  key: string
  mod: boolean
  ctrl: boolean
  meta: boolean
  shift: boolean
  alt: boolean
}

const parseChord = (keys: string): Chord => {
  const parts = keys.toLowerCase().split('+')
  const has = (modifier: string) => parts.includes(modifier)
  return {
    key: parts.at(-1) ?? '',
    mod: has('mod'),
    ctrl: has('ctrl'),
    meta: has('meta'),
    shift: has('shift'),
    alt: has('alt'),
  }
}

const keyMatches = (chordKey: string, event: KeyboardEvent) =>
  chordKey === 'space'
    ? event.code === 'Space'
    : event.key.toLowerCase() === chordKey

const modifiersMatch = (chord: Chord, event: KeyboardEvent) => {
  const commandMatches = chord.mod
    ? event.ctrlKey || event.metaKey
    : event.ctrlKey === chord.ctrl && event.metaKey === chord.meta
  return (
    commandMatches &&
    event.shiftKey === chord.shift &&
    event.altKey === chord.alt
  )
}

export const isTypingInField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName))

export const useHotkeys = (hotkeys: Hotkey[]) => {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const typing = isTypingInField(event.target)
    const hotkey = hotkeys.find((candidate) => {
      const chord = parseChord(candidate.keys)
      return (
        (candidate.whileTyping || !typing) &&
        keyMatches(chord.key, event) &&
        modifiersMatch(chord, event)
      )
    })
    if (!hotkey) return
    if (hotkey.preventDefault) event.preventDefault()
    hotkey.run(event)
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKey(event)
    addEventListener('keydown', onKeyDown)
    return () => removeEventListener('keydown', onKeyDown)
  }, [])
}

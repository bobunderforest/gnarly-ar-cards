const FADE_IN_SECONDS = 1.5
const FADE_OUT_SECONDS = 1.5
const LOST_GRACE_SECONDS = 3
const FULL_VOLUME = 1

type PlayingSong = {
  url: string
  gain: GainNode
  source: AudioBufferSourceNode | null
}

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

let audioContext: AudioContext | null = null
let currentSong: PlayingSong | null = null
let songWaitingForUnlock: string | null = null
let pendingStop: ReturnType<typeof setTimeout> | null = null
const trackedCardCountBySong = new Map<string, number>()
const decodedSongs = new Map<string, Promise<AudioBuffer>>()

const playEvenWhenPhoneIsSilenced = () => {
  const { audioSession } = navigator as AudioSessionNavigator
  if (audioSession) audioSession.type = 'playback'
}

const getAudioContext = () => {
  if (audioContext) return audioContext
  playEvenWhenPhoneIsSilenced()
  audioContext = new AudioContext()
  audioContext.addEventListener('statechange', playSongWaitingForUnlock)
  return audioContext
}

const isUnlocked = () => getAudioContext().state === 'running'

const tryToUnlock = () => {
  if (!isUnlocked())
    getAudioContext()
      .resume()
      .catch(() => {})
}

const decodeSong = (url: string) => {
  let decoded = decodedSongs.get(url)
  if (!decoded) {
    decoded = fetch(url)
      .then((response) => response.arrayBuffer())
      .then((data) => getAudioContext().decodeAudioData(data))
    decoded.catch(() => decodedSongs.delete(url))
    decodedSongs.set(url, decoded)
  }
  return decoded
}

const rampGain = (gain: GainNode, to: number, seconds: number) => {
  const now = getAudioContext().currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(gain.gain.value, now)
  gain.gain.linearRampToValueAtTime(to, now + seconds)
}

const fadeOutAndRelease = (song: PlayingSong) => {
  rampGain(song.gain, 0, FADE_OUT_SECONDS)
  setTimeout(() => {
    song.source?.stop()
    song.gain.disconnect()
  }, FADE_OUT_SECONDS * 1000)
}

const startSong = (url: string) => {
  const context = getAudioContext()
  const gain = context.createGain()
  gain.gain.value = 0
  gain.connect(context.destination)
  const song: PlayingSong = { url, gain, source: null }
  currentSong = song

  decodeSong(url)
    .then((buffer) => {
      if (currentSong !== song) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(gain)
      source.start()
      song.source = source
      rampGain(gain, FULL_VOLUME, FADE_IN_SECONDS)
    })
    .catch((error) => console.error(`[song-player] ${url}`, error))
}

const playSong = (url: string) => {
  if (currentSong?.url === url) return
  decodeSong(url)
  if (!isUnlocked()) {
    songWaitingForUnlock = url
    tryToUnlock()
    return
  }
  songWaitingForUnlock = null
  if (currentSong) fadeOutAndRelease(currentSong)
  startSong(url)
}

function playSongWaitingForUnlock() {
  if (!isUnlocked() || !songWaitingForUnlock) return
  const url = songWaitingForUnlock
  songWaitingForUnlock = null
  playSong(url)
}

const stopSong = () => {
  songWaitingForUnlock = null
  if (!currentSong) return
  fadeOutAndRelease(currentSong)
  currentSong = null
}

const cancelPendingStop = () => {
  if (pendingStop) clearTimeout(pendingStop)
  pendingStop = null
}

const audibleSongUrl = () => currentSong?.url ?? songWaitingForUnlock

const songOfAnyTrackedCard = () =>
  [...trackedCardCountBySong].find(([, count]) => count > 0)?.[0] ?? null

const switchToTrackedSongOrStop = () => {
  pendingStop = null
  const audibleUrl = audibleSongUrl()
  if (audibleUrl && trackedCardCountBySong.get(audibleUrl)) return
  const trackedSong = songOfAnyTrackedCard()
  if (trackedSong) playSong(trackedSong)
  else stopSong()
}

export const cardWithSongFound = (url: string) => {
  trackedCardCountBySong.set(url, (trackedCardCountBySong.get(url) ?? 0) + 1)
  cancelPendingStop()
  playSong(url)
}

export const cardWithSongLost = (url: string) => {
  const remaining = Math.max(0, (trackedCardCountBySong.get(url) ?? 0) - 1)
  trackedCardCountBySong.set(url, remaining)
  if (remaining > 0 || audibleSongUrl() !== url) return
  cancelPendingStop()
  pendingStop = setTimeout(switchToTrackedSongOrStop, LOST_GRACE_SECONDS * 1000)
}

const gestureEvents = ['pointerdown', 'touchend', 'click', 'keydown']
gestureEvents.forEach((event) =>
  window.addEventListener(event, tryToUnlock, { passive: true }),
)

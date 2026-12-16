import { useEffect, useState } from 'react'
import { subscribeAllImageTargets } from './image-target-events.ts'
import {
  subscribeWorldTrackingStatus,
  worldTrackingStatus,
} from './world-tracking-status.ts'

const MAX_LOG_ENTRIES = 8

type LogEntry = {
  id: number
  time: string
  text: string
}

const clockTime = () =>
  new Date().toLocaleTimeString(undefined, { hour12: false }) +
  '.' +
  String(new Date().getMilliseconds()).padStart(3, '0')

export function TrackingReadout() {
  const [trackedNames, setTrackedNames] = useState<string[]>([])
  const [log, setLog] = useState<LogEntry[]>([])
  const [worldStatus, setWorldStatus] = useState(worldTrackingStatus)

  useEffect(() => subscribeWorldTrackingStatus(setWorldStatus), [])

  useEffect(() => {
    let nextId = 0
    return subscribeAllImageTargets((event, detail) => {
      if (event === 'updated') return
      const isFound = event === 'found'
      setTrackedNames((names) =>
        isFound
          ? [...names.filter((name) => name !== detail.name), detail.name]
          : names.filter((name) => name !== detail.name),
      )
      setLog((entries) =>
        [
          { id: nextId++, time: clockTime(), text: `${event} ${detail.name}` },
          ...entries,
        ].slice(0, MAX_LOG_ENTRIES),
      )
    })
  }, [])

  return (
    <div className="tracking-readout">
      <div>world (SLAM): {worldStatus}</div>
      <div
        className={
          trackedNames.length > 1
            ? 'tracking-readout-now multiple'
            : 'tracking-readout-now'
        }
      >
        tracked: {trackedNames.length ? trackedNames.join(', ') : 'none'}
      </div>
      {log.map((entry) => (
        <div key={entry.id}>
          {entry.time} {entry.text}
        </div>
      ))}
    </div>
  )
}

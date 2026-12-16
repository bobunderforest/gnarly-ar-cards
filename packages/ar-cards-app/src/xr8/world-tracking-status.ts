type Listener = (status: string) => void

const listeners = new Set<Listener>()
let currentStatus = 'not started'

export const worldTrackingStatus = () => currentStatus

export function subscribeWorldTrackingStatus(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function reportWorldTrackingStatus(status: string) {
  if (status === currentStatus) return
  currentStatus = status
  listeners.forEach((listener) => listener(status))
}

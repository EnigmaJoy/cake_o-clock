const THRESHOLD = 15
const WINDOW_MS = 300
const REQUIRED   = 3

export function useDeviceShake() {
  const callbacks: Array<() => void> = []
  let lastTime = 0
  let count = 0
  let started = false

  function _processMotion(magnitude: number, timestamp: number) {
    if (magnitude < THRESHOLD) return
    if (timestamp - lastTime < WINDOW_MS) {
      count++
      if (count >= REQUIRED) {
        count = 0
        callbacks.forEach(cb => cb())
      }
    } else {
      count = 1
    }
    lastTime = timestamp
  }

  function _simulateMotion(magnitude: number, timestamp: number) {
    _processMotion(magnitude, timestamp)
  }

  function onShake(cb: () => void) {
    callbacks.push(cb)
  }

  function handleMotion(e: DeviceMotionEvent) {
    const a = e.accelerationIncludingGravity
    if (!a) return
    const mag = Math.sqrt((a.x ?? 0) ** 2 + (a.y ?? 0) ** 2 + (a.z ?? 0) ** 2)
    _processMotion(mag, Date.now())
  }

  async function requestPermissionAndStart(): Promise<boolean> {
    if (started) return true
    if (typeof (DeviceMotionEvent as any).requestPermission === 'function') {
      const result = await (DeviceMotionEvent as any).requestPermission()
      if (result !== 'granted') return false
    }
    window.addEventListener('devicemotion', handleMotion)
    started = true
    return true
  }

  function cleanup() {
    window.removeEventListener('devicemotion', handleMotion)
  }

  return { onShake, requestPermissionAndStart, cleanup, _simulateMotion }
}

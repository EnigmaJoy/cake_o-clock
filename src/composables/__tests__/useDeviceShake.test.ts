import { describe, it, expect, vi } from 'vitest'
import { useDeviceShake } from '../useDeviceShake'

describe('useDeviceShake', () => {
  it('calls shake callback when threshold exceeded 3 times in 300ms', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    const now = Date.now()
    _simulateMotion(20, now)
    _simulateMotion(20, now + 100)
    _simulateMotion(20, now + 200)

    expect(cb).toHaveBeenCalledTimes(1)
    cleanup()
  })

  it('does not call callback below threshold', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    _simulateMotion(5, Date.now())

    expect(cb).not.toHaveBeenCalled()
    cleanup()
  })

  it('resets count when gap > 300ms between events', () => {
    const { onShake, _simulateMotion, cleanup } = useDeviceShake()
    const cb = vi.fn()
    onShake(cb)

    const now = Date.now()
    _simulateMotion(20, now)
    _simulateMotion(20, now + 400) // gap > 300ms, resets count
    _simulateMotion(20, now + 500)

    expect(cb).not.toHaveBeenCalled()
    cleanup()
  })
})

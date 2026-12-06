import { describe, expect, it } from 'vitest'
import { readClientTextFrames, textFrame } from './fakeSocketFrames'

function masked(text: string, opcode = 0x1): Buffer {
  const payload = Buffer.from(text)
  const mask = Buffer.from([1, 2, 3, 4])
  const length = payload.length
  const head =
    length < 126
      ? Buffer.from([0x80 | opcode, 0x80 | length])
      : Buffer.from([0x80 | opcode, 0x80 | 126, length >> 8, length & 0xff])
  const body = Buffer.from(payload.map((byte, i) => byte ^ (mask[i % 4] ?? 0)))
  return Buffer.concat([head, mask, body])
}

describe('textFrame', () => {
  it('frames a short text in one length byte', () => {
    const frame = textFrame('hi')
    expect([...frame.subarray(0, 2)]).toEqual([0x81, 2])
    expect(frame.subarray(2).toString()).toBe('hi')
  })

  it('frames a text of up to 64 KiB with a two-byte length', () => {
    const text = 'x'.repeat(300)
    const frame = textFrame(text)
    expect([...frame.subarray(0, 4)]).toEqual([0x81, 126, 1, 44])
    expect(frame.subarray(4).toString()).toBe(text)
  })

  it('frames a longer text with an eight-byte length', () => {
    const text = 'y'.repeat(70_000)
    const frame = textFrame(text)
    expect([...frame.subarray(0, 2)]).toEqual([0x81, 127])
    expect(frame.readBigUInt64BE(2)).toBe(70_000n)
    expect(frame.subarray(10).toString()).toBe(text)
  })
})

describe('readClientTextFrames', () => {
  it('unmasks a text a browser sends', () => {
    expect(readClientTextFrames(masked('{"type":"hello"}'))).toEqual(['{"type":"hello"}'])
  })

  it('reads every frame in one chunk, long ones too', () => {
    const long = 'z'.repeat(200)
    expect(readClientTextFrames(Buffer.concat([masked('a'), masked(long)]))).toEqual(['a', long])
  })

  it('skips frames that are not text', () => {
    expect(readClientTextFrames(Buffer.concat([masked('', 0x8), masked('b')]))).toEqual(['b'])
  })

  it('stops at a frame cut short', () => {
    const whole = masked('cut')
    expect(readClientTextFrames(whole.subarray(0, whole.length - 1))).toEqual([])
  })

  it('reads an unmasked frame as it is', () => {
    expect(
      readClientTextFrames(Buffer.concat([Buffer.from([0x81, 2]), Buffer.from('ok')])),
    ).toEqual(['ok'])
  })
})

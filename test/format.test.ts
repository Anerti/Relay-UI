import { describe, expect, it } from 'vitest'
import { agentOf, ago, dayLabel, fullName, initials, plural, splitEvent, stamp } from '../src/pages/format'

const NOW = Date.parse('2026-12-09T12:00:00Z')
const before = (s: number) => new Date(NOW - s * 1000).toISOString()

describe('ago', () => {
  it('rounds down to the largest whole unit', () => {
    expect(ago(before(30), NOW)).toBe('just now')
    expect(ago(before(5 * 60), NOW)).toBe('5 minutes ago')
    expect(ago(before(90 * 60), NOW)).toBe('1 hour ago')
    expect(ago(before(86_400), NOW)).toBe('yesterday')
    expect(ago(before(3 * 86_400), NOW)).toBe('3 days ago')
  })
})

describe('splitEvent', () => {
  it('splits the area tag from the text', () => {
    expect(splitEvent('[AUTH]: Login confirmed')).toEqual({ area: 'auth', text: 'Login confirmed' })
  })
  it('splits a tag that contains spaces', () => {
    expect(splitEvent('[LOGIN FAILED]: invalid credentials')).toEqual({ area: 'login failed', text: 'invalid credentials' })
  })
  it('keeps untagged and missing descriptions', () => {
    expect(splitEvent('Something happened')).toEqual({ area: '', text: 'Something happened' })
    expect(splitEvent(null)).toEqual({ area: '', text: 'No description' })
  })
})

describe('dayLabel', () => {
  it('names today and yesterday, dates anything older', () => {
    const now = new Date(2026, 11, 9, 0, 30).getTime()
    expect(dayLabel(new Date(2026, 11, 9, 0, 5).toISOString(), now)).toBe('Today')
    expect(dayLabel(new Date(2026, 11, 8, 23, 50).toISOString(), now)).toBe('Yesterday')
    expect(dayLabel(new Date(2026, 11, 6, 12).toISOString(), now)).toBe('Sunday, Dec 6')
  })
})

describe('agentOf', () => {
  it('names the browser and system', () => {
    expect(agentOf('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0')).toBe('Firefox 140 on Linux')
    expect(agentOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36 Edg/138.0.0.0')).toBe('Edge 138 on Windows')
    expect(agentOf('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36')).toBe('Chrome 138 on Android')
    expect(agentOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')).toBe('Safari 18 on iOS')
  })
  it('names the other browsers on iOS', () => {
    const ios = (token: string) => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${token} Mobile/15E148 Safari/604.1`
    expect(agentOf(ios('CriOS/138.0.7204.119'))).toBe('Chrome 138 on iOS')
    expect(agentOf(ios('FxiOS/140.0'))).toBe('Firefox 140 on iOS')
    expect(agentOf(ios('EdgiOS/138.0.3351.83 Version/18.0'))).toBe('Edge 138 on iOS')
  })
  it('falls back to the client name', () => {
    expect(agentOf('curl/8.9.1')).toBe('curl 8.9.1')
    expect(agentOf('')).toBe('Unknown client')
  })
})

describe('stamp', () => {
  it('formats in the given zone and rejects unknown zones', () => {
    expect(stamp('2026-07-20T14:00:00Z', 'Europe/Lisbon')).toContain('3:00:00')
    expect(stamp('2026-07-20T14:00:00Z', 'Not/AZone')).toBeNull()
  })
})

describe('initials', () => {
  it('takes the first letters of the first and last names', () => {
    expect(initials('Nikos Pappas')).toBe('NP')
    expect(initials('  ines   de la duarte ')).toBe('ID')
    expect(initials('Élodie Ørsted')).toBe('ÉØ')
    expect(initials('Theo')).toBe('T')
    expect(initials('')).toBe('?')
  })
})

describe('plural', () => {
  it('keeps the singular for one', () => {
    expect(plural(0, 'host')).toBe('0 hosts')
    expect(plural(1, 'trusted device')).toBe('1 trusted device')
    expect(plural(2, 'host')).toBe('2 hosts')
  })
})

describe('fullName', () => {
  it('joins the first and last name', () => {
    expect(fullName({ firstName: 'Jane', lastName: 'Doe' })).toBe('Jane Doe')
  })
})

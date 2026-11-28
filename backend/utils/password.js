import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const COST = 16384
const BLOCK_SIZE = 8
const PARALLELIZATION = 1
const KEY_LENGTH = 64
const MAX_MEMORY = 64 * 1024 * 1024

export function isPasswordHash(value) {
  return typeof value === 'string' &&
    /^scrypt\$16384\$8\$1\$[a-f\d]{32}\$[a-f\d]{128}$/i.test(value)
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = await scrypt(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELIZATION,
    maxmem: MAX_MEMORY,
  })

  return `scrypt$${COST}$${BLOCK_SIZE}$${PARALLELIZATION}$${salt}$${hash.toString('hex')}`
}

export async function verifyPassword(password, storedValue) {
  if (!isPasswordHash(storedValue)) return password === storedValue

  const [, cost, blockSize, parallelization, salt, expectedHex, ...extra] = storedValue.split('$')
  if (
    extra.length ||
    Number(cost) !== COST ||
    Number(blockSize) !== BLOCK_SIZE ||
    Number(parallelization) !== PARALLELIZATION ||
    !/^[a-f\d]{32}$/i.test(salt || '') ||
    !/^[a-f\d]{128}$/i.test(expectedHex || '')
  ) {
    return false
  }

  const expected = Buffer.from(expectedHex, 'hex')
  const actual = await scrypt(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELIZATION,
    maxmem: MAX_MEMORY,
  })

  return timingSafeEqual(actual, expected)
}

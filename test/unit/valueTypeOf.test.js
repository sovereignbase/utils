import assert from 'node:assert/strict'
import { test } from 'vitest'

import { valueTypeOf } from '../../dist/index.js'

const isString = (value) => typeof value === 'string'
const isNumber = (value) => typeof value === 'number'

test('valueTypeOf validates one property without changing the object', () => {
  const frame = Object.freeze({ alice: 'hello', bob: 42 })

  assert.equal(valueTypeOf(frame, 'alice', isString), true)
  assert.equal(valueTypeOf(frame, 'bob', isString), false)
  assert.deepEqual(frame, { alice: 'hello', bob: 42 })
})

test('valueTypeOf composes into a validator for unknown input', () => {
  const isValidFootage = (frame) =>
    frame !== null &&
    typeof frame === 'object' &&
    'alice' in frame &&
    valueTypeOf(frame, 'alice', isString) &&
    'bob' in frame &&
    valueTypeOf(frame, 'bob', isNumber)

  const valid = { alice: 'hello', bob: 42 }
  const incoming = [
    valid,
    { alice: 'hello', bob: '42' },
    { alice: 1, bob: 42 },
    { alice: 'hello' },
    { bob: 42 },
    {},
    null,
    undefined,
    'frame',
    42,
    [],
  ]

  assert.deepEqual(incoming.filter(isValidFootage), [valid])
})

test('valueTypeOf supports symbol and numeric property keys', () => {
  const key = Symbol('value')

  assert.equal(valueTypeOf({ [key]: 'hello' }, key, isString), true)
  assert.equal(valueTypeOf({ [key]: 42 }, key, isString), false)
  assert.equal(valueTypeOf(['hello', 42], 0, isString), true)
  assert.equal(valueTypeOf(['hello', 42], 1, isString), false)
})

test('valueTypeOf passes missing and inherited property values to the guard', () => {
  assert.equal(valueTypeOf({}, 'alice', isString), false)
  assert.equal(
    valueTypeOf({}, 'alice', (value) => value === undefined),
    true
  )
  assert.equal(
    valueTypeOf(Object.create({ alice: 'inherited' }), 'alice', isString),
    true
  )
})

test('valueTypeOf reads a getter once and invokes its guard once', () => {
  let reads = 0
  let calls = 0
  const frame = {
    get alice() {
      reads += 1
      return 'hello'
    },
  }

  assert.equal(
    valueTypeOf(frame, 'alice', (value) => {
      calls += 1
      assert.equal(value, 'hello')
      return true
    }),
    true
  )
  assert.equal(reads, 1)
  assert.equal(calls, 1)
})

test('valueTypeOf propagates errors from getters and guards', () => {
  const failure = new Error('validation failed')
  let calls = 0
  const frame = {
    get alice() {
      throw failure
    },
  }

  assert.throws(
    () =>
      valueTypeOf(frame, 'alice', () => {
        calls += 1
        return true
      }),
    (error) => error === failure
  )
  assert.equal(calls, 0)
  assert.throws(
    () =>
      valueTypeOf({ alice: 'hello' }, 'alice', () => {
        throw failure
      }),
    (error) => error === failure
  )
})

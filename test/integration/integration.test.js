import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'vitest'

import * as esmApi from '../../dist/index.js'

const require = createRequire(import.meta.url)
const cjsApi = require('../../dist/index.cjs')

const runtimeExports = [
  'LanguageBroker',
  'afterIdleFor',
  'browserHasSovereignbaseDependencies',
  'daysAsMilliseconds',
  'deriveBytes',
  'generateOTC',
  'getISO31661Alpha2CountryCodeSet',
  'isRecord',
  'prototype',
  'safeStructuredClone',
  'valueTypeOf',
  'waitFor',
]

test('esm and cjs entrypoints expose the same runtime API', () => {
  assert.deepEqual(Object.keys(esmApi).sort(), runtimeExports)
  assert.deepEqual(Object.keys(cjsApi).sort(), runtimeExports)
})

test('esm and cjs entrypoints behave the same', async () => {
  const values = [
    null,
    { ok: true },
    [],
    new URL('https://sovereignbase.dev'),
    new Uint8Array([1, 2, 3]),
  ]

  for (const value of values) {
    assert.equal(esmApi.prototype(value), cjsApi.prototype(value))
  }

  assert.equal(esmApi.isRecord({ ok: true }), cjsApi.isRecord({ ok: true }))
  assert.equal(esmApi.isRecord([]), cjsApi.isRecord([]))

  for (const api of [esmApi, cjsApi]) {
    const frame = { alice: 'hello', bob: 42 }
    assert.equal(
      api.valueTypeOf(frame, 'alice', (value) => typeof value === 'string'),
      true
    )
    assert.equal(
      api.valueTypeOf(frame, 'bob', (value) => typeof value === 'string'),
      false
    )
  }

  const esmLanguages = new esmApi.LanguageBroker('en', ['en', 'fi'])
  const cjsLanguages = new cjsApi.LanguageBroker('en', ['en', 'fi'])

  esmLanguages.set('fi')
  cjsLanguages.set('fi')

  assert.equal(esmLanguages.get(), cjsLanguages.get())
  assert.deepEqual([...esmLanguages.list()], [...cjsLanguages.list()])

  const cloneable = { ok: true, nested: { count: 1 } }
  const esmClone = esmApi.safeStructuredClone(cloneable)
  const cjsClone = cjsApi.safeStructuredClone(cloneable)

  assert.equal(esmClone[0], true)
  assert.equal(cjsClone[0], true)

  if (esmClone[0] && cjsClone[0]) {
    assert.deepEqual(esmClone[1], cjsClone[1])
    assert.notEqual(esmClone[1], cloneable)
    assert.notEqual(cjsClone[1], cloneable)
  }

  assert.deepEqual(
    esmApi.safeStructuredClone(() => {}),
    [false]
  )
  assert.deepEqual(
    cjsApi.safeStructuredClone(() => {}),
    [false]
  )

  const esmCountryCodes = esmApi.getISO31661Alpha2CountryCodeSet()
  const cjsCountryCodes = cjsApi.getISO31661Alpha2CountryCodeSet()

  assert.equal(esmCountryCodes.size, cjsCountryCodes.size)
  assert.equal(esmCountryCodes.has('FI'), cjsCountryCodes.has('FI'))
  assert.equal(esmCountryCodes.has('US'), cjsCountryCodes.has('US'))
  assert.equal(esmCountryCodes.has('XX'), cjsCountryCodes.has('XX'))

  assert.equal(
    await esmApi.browserHasSovereignbaseDependencies(),
    await cjsApi.browserHasSovereignbaseDependencies()
  )

  assert.equal(typeof esmApi.afterIdleFor(1, () => {}), 'function')
  assert.equal(typeof cjsApi.afterIdleFor(1, () => {}), 'function')

  assert.equal(esmApi.daysAsMilliseconds(2), cjsApi.daysAsMilliseconds(2))

  for (const api of [esmApi, cjsApi]) {
    assert.match(api.generateOTC(), /^[A-HJ-NP-Z2-9]{8}$/u)
    assert.match(api.generateOTC(12), /^[A-HJ-NP-Z2-9]{12}$/u)
    assert.equal(api.generateOTC(0), '')
  }

  await Promise.all([esmApi.waitFor(0), cjsApi.waitFor(0)])

  const base = new Uint8Array([1, 2, 3])
  const domain = new Uint8Array([4, 5, 6])
  assert.deepEqual(
    await esmApi.deriveBytes(base, domain, 16),
    await cjsApi.deriveBytes(base, domain, 16)
  )
})

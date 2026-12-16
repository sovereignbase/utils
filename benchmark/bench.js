import { performance } from 'node:perf_hooks'

import {
  afterIdleFor,
  getISO31661Alpha2CountryCodeSet,
  isRecord,
  prototype,
  safeStructuredClone,
  valueTypeOf,
} from '../dist/index.js'

const recordValue = { ok: true, count: 3 }
const urlValue = new URL('https://sovereignbase.dev')
const cloneValue = {
  ok: true,
  nested: { count: 1 },
  list: [1, 2, 3],
  bytes: new Uint8Array([1, 2, 3]),
}
const afterIdleCallback = afterIdleFor(1, () => {})
const propertyValues = [
  { alice: 'hello' },
  { alice: 42 },
  { alice: '' },
  { alice: null },
]
const footageValues = [
  { alice: 'hello', bob: 42 },
  { alice: 42, bob: 42 },
  { alice: 'hello', bob: '42' },
  { bob: 42 },
  { alice: 'hello' },
  null,
  42,
  { alice: '', bob: 0 },
]
const isString = (value) => typeof value === 'string'
const isNumber = (value) => typeof value === 'number'
const isValidFootage = (frame) =>
  frame !== null &&
  typeof frame === 'object' &&
  'alice' in frame &&
  valueTypeOf(frame, 'alice', isString) &&
  'bob' in frame &&
  valueTypeOf(frame, 'bob', isNumber)
const isValidFootageInline = (frame) =>
  frame !== null &&
  typeof frame === 'object' &&
  'alice' in frame &&
  typeof frame.alice === 'string' &&
  'bob' in frame &&
  typeof frame.bob === 'number'
let validationChecksum = 0

function benchmark(name, iterations, fn) {
  for (let index = 0; index < 10_000; index++) fn(index)

  const startedAt = performance.now()
  for (let index = 0; index < iterations; index++) fn(index)
  const durationMs = performance.now() - startedAt
  const opsPerSec = Math.round(iterations / (durationMs / 1000))
  const millisecondsPerOperation = durationMs / iterations

  return {
    Benchmark: name,
    'Ops/sec': opsPerSec.toLocaleString('en-US'),
    'Ms/op': millisecondsPerOperation.toFixed(9),
  }
}

const results = [
  benchmark('prototype(record)', 2_000_000, () => prototype(recordValue)),
  benchmark('prototype(url)', 2_000_000, () => prototype(urlValue)),
  benchmark('isRecord(record)', 2_000_000, () => isRecord(recordValue)),
  benchmark('isRecord(array)', 2_000_000, () => isRecord([])),
  benchmark('valueTypeOf(property, mixed)', 2_000_000, (index) => {
    validationChecksum += Number(
      valueTypeOf(
        propertyValues[index % propertyValues.length],
        'alice',
        isString
      )
    )
  }),
  benchmark('inline typeof(property, mixed)', 2_000_000, (index) => {
    validationChecksum += Number(
      typeof propertyValues[index % propertyValues.length].alice === 'string'
    )
  }),
  benchmark('valueTypeOf(validator, mixed)', 2_000_000, (index) => {
    validationChecksum += Number(
      isValidFootage(footageValues[index % footageValues.length])
    )
  }),
  benchmark('inline typeof(validator, mixed)', 2_000_000, (index) => {
    validationChecksum += Number(
      isValidFootageInline(footageValues[index % footageValues.length])
    )
  }),
  benchmark('getISO31661Alpha2CountryCodeSet()', 50_000, () =>
    getISO31661Alpha2CountryCodeSet()
  ),
  benchmark('safeStructuredClone(record)', 250_000, () =>
    safeStructuredClone(cloneValue)
  ),
  benchmark('safeStructuredClone(function)', 250_000, () =>
    safeStructuredClone(() => {})
  ),
  benchmark('afterIdleFor(callback)', 100_000, () => afterIdleCallback()),
]

await new Promise((resolve) => setTimeout(resolve, 1))

console.log(
  `Environment: Node ${process.version} (${process.platform} ${process.arch})`
)
console.table(results)
console.log(`Validation checksum: ${validationChecksum}`)
console.log('Results vary by machine.')

import { valueTypeOf } from '../../src/index.js'
import { valueTypeOf as bundledValueTypeOf } from '../../dist/index.js'
import { valueTypeOf as commonJSValueTypeOf } from '../../dist/index.cjs'

const frame: { alice: unknown; bob: unknown; id: number } = {
  alice: 'hello',
  bob: 42,
  id: 1,
}

if (valueTypeOf(frame, 'alice', (value) => typeof value === 'string')) {
  const alice: string = frame.alice
  const id: number = frame.id
  // @ts-expect-error validating alice does not validate bob
  const bob: number = frame.bob
  void [alice, id, bob]

  if (valueTypeOf(frame, 'bob', (value) => typeof value === 'number')) {
    const both: { alice: string; bob: number; id: number } = frame
    void both
  }
}

type Frame = { alice: string; bob: number }
type ArrayFootageValidator = (frame: unknown) => frame is Frame

// Matches a callback whose API requires a type predicate, as in Projection.
const isValidFootage = (frame: unknown) =>
  frame !== null &&
  typeof frame === 'object' &&
  'alice' in frame &&
  valueTypeOf(frame, 'alice', (value) => typeof value === 'string') &&
  'bob' in frame &&
  valueTypeOf(frame, 'bob', (value) => typeof value === 'number')

const validator: ArrayFootageValidator = isValidFootage
const incoming: unknown[] = [{ alice: 'hello', bob: 42 }, null]
const frames: Frame[] = incoming.filter(validator)

function directPropertyCheck(frame: unknown) {
  if (
    frame !== null &&
    typeof frame === 'object' &&
    'aasi' in frame &&
    typeof frame.aasi === 'string'
  ) {
    const value: string = frame.aasi
    // @ts-expect-error the property check does not refine the containing object
    const object: { aasi: string } = frame
    void [value, object]
  }
}

function containingObjectCheck(frame: unknown) {
  if (
    frame !== null &&
    typeof frame === 'object' &&
    'aasi' in frame &&
    valueTypeOf(frame, 'aasi', (value) => typeof value === 'string')
  ) {
    const value: string = frame.aasi
    const object: { aasi: string } = frame
    void [value, object]
  }
}

const directValidator = (frame: unknown) =>
  frame !== null &&
  typeof frame === 'object' &&
  'alice' in frame &&
  typeof frame.alice === 'string' &&
  'bob' in frame &&
  typeof frame.bob === 'number'

// @ts-expect-error direct property checks infer boolean rather than a predicate on Frame
const requiredPredicate: ArrayFootageValidator = directValidator

for (const guard of [bundledValueTypeOf, commonJSValueTypeOf]) {
  const object: { alice: unknown } = { alice: 'hello' }
  if (guard(object, 'alice', (value) => typeof value === 'string')) {
    const alice: string = object.alice
    void alice
  }
}

const optional: { alice?: string } = {}
if (valueTypeOf(optional, 'alice', (value) => typeof value === 'string')) {
  const required: { alice: string } = optional
  void required
}

const symbolKey = Symbol('value')
const symbolObject: { [symbolKey]: unknown } = { [symbolKey]: 'hello' }
if (
  valueTypeOf(symbolObject, symbolKey, (value) => typeof value === 'string')
) {
  const value: string = symbolObject[symbolKey]
  void value
}

const numericObject: { 0: unknown } = { 0: 'hello' }
if (valueTypeOf(numericObject, 0, (value) => typeof value === 'string')) {
  const value: string = numericObject[0]
  void value
}

const literalObject: { status: string | number } = { status: 'ready' }
const isReady = (value: string | number): value is 'ready' => value === 'ready'
if (valueTypeOf(literalObject, 'status', isReady)) {
  const status: 'ready' = literalObject.status
  void status
}

// @ts-expect-error the key must already be known to the object's type
valueTypeOf({}, 'alice', (value): value is string => typeof value === 'string')
// @ts-expect-error a boolean-returning callback is not a type predicate
valueTypeOf(frame, 'alice', (_value): boolean => true)
const onlyAcceptsString = (value: string): value is 'hello' => value === 'hello'
// @ts-expect-error the guard must accept the property's current type
valueTypeOf(frame, 'alice', onlyAcceptsString)

const numberObject = { count: 42 }
const isText = (value: unknown): value is string => typeof value === 'string'
// @ts-expect-error the narrowed type must be a subtype of the property's type
valueTypeOf(numberObject, 'count', isText)

void frames
void [directPropertyCheck, containingObjectCheck, requiredPredicate]

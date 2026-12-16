/**
 * Checks whether a property's value has the correct type.
 *
 * @remarks
 * TypeScript can narrow a checked property without refining its containing
 * object. This helper carries that refinement onto the object as `Record<K, V>`.
 *
 * @param object - The object whose property's value type is checked.
 * @param key - The key of the property to check.
 * @param isValidIf - The property's value checker.
 * @returns Whether the specified property's value has the correct type.
 *
 * @example
 * ```ts
 * const object: { message: unknown } = { message: 'hello' }
 * if (valueTypeOf(object, 'message', (value) => typeof value === 'string')) {
 *   const validated: { message: string } = object
 * }
 * ```
 */
export function valueTypeOf<
  O extends object,
  K extends keyof O,
  V extends O[K],
>(
  object: O,
  key: K,
  isValidIf: (value: O[K]) => value is V
): object is O & Record<K, V> {
  return isValidIf(object[key])
}

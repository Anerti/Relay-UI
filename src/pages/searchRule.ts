const SEARCH = /^[0-9a-zA-Z.@_\- éèê]*$/

export function validateSearch(value: string) {
  if (!SEARCH.test(value)) return 'Search may only contain letters, digits, dot, @, underscore, hyphen, space, and éèê'
}

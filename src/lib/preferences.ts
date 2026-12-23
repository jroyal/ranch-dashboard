// Optional preferences must not prevent navigation in storage-restricted browsers.
export function preference(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
export function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* The current selection still lives in the view. */
  }
}

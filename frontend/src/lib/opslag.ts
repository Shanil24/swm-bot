/** Veilige toegang tot LocalStorage. Die kan geblokkeerd of vol zijn; de website moet dan gewoon blijven werken. */
export function leesOpslag(sleutel: string): string | null {
  try {
    return localStorage.getItem(sleutel)
  } catch {
    return null
  }
}

/** Geeft false terug als opslaan niet lukt, bijvoorbeeld omdat de opslag vol is. */
export function schrijfOpslag(sleutel: string, waarde: string): boolean {
  try {
    localStorage.setItem(sleutel, waarde)
    return true
  } catch {
    return false
  }
}

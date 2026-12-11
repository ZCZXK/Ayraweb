// Turns a game name like "Murder Mystery 2" into a URL-safe slug ("murder-mystery-2").
export function gameSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

import { uploadImage } from '../src/utils/uploadImage.js'

const DOWNLOAD_TIMEOUT_MS = 20_000

/** Copies a photo from the web to our image host and gives its new address. */
export async function copyPhoto(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`The photo ${url} answered ${response.status}.`)
  return uploadImage(Buffer.from(await response.arrayBuffer()))
}

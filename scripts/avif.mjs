// Bun usa el códec del sistema. En Linux puede faltar el codificador AV1.
export async function encodeAvif(image, quality) {
  try {
    return await image.avif({ quality }).toBuffer()
  } catch (error) {
    if (error.code !== 'ERR_IMAGE_FORMAT_UNSUPPORTED') throw error
    const { Transformer } = await import('@napi-rs/image')
    const png = await image.png({ compressionLevel: 1 }).bytes()
    return new Transformer(png).avif({ quality, speed: 6, threads: 2 })
  }
}

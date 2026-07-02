import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { deflateSync } from 'zlib'
import pngToIco from 'png-to-ico'
import sharp from 'sharp'

const __dirname = dirname(fileURLToPath(import.meta.url))
const assetsDir = join(__dirname, '../assets')
mkdirSync(assetsDir, { recursive: true })

function makePng(w, h, r, g, b, a = 255) {
  const rows = []
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 4)
    row[0] = 0
    for (let x = 0; x < w; x++) {
      const i = 1 + x * 4
      row[i] = r
      row[i + 1] = g
      row[i + 2] = b
      row[i + 3] = a
    }
    rows.push(row)
  }
  const raw = Buffer.concat(rows)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  function crc32(buf) {
    let c = 0xffffffff
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i]
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
    }
    return (c ^ 0xffffffff) >>> 0
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length, 0)
    const tb = Buffer.from(type)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0)
    return Buffer.concat([len, tb, data, crc])
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

function makeThumbarIcon(drawFn) {
  const w = 16
  const h = 16
  const rows = []
  for (let y = 0; y < h; y++) {
    const row = Buffer.alloc(1 + w * 4)
    row[0] = 0
    for (let x = 0; x < w; x++) {
      const i = 1 + x * 4
      const [r, g, b, a] = drawFn(x, y)
      row[i] = r
      row[i + 1] = g
      row[i + 2] = b
      row[i + 3] = a
    }
    rows.push(row)
  }
  const raw = Buffer.concat(rows)
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8
  ihdr[9] = 6

  function crc32(buf) {
    let c = 0xffffffff
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i]
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
    }
    return (c ^ 0xffffffff) >>> 0
  }

  function chunk(type, data) {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length, 0)
    const tb = Buffer.from(type)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(Buffer.concat([tb, data])), 0)
    return Buffer.concat([len, tb, data, crc])
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ])
}

const white = () => [255, 255, 255, 255]
const clear = () => [0, 0, 0, 0]

writeFileSync(
  join(assetsDir, 'play.png'),
  makeThumbarIcon((x, y) => {
    if (x >= 5 && x <= 12 && y >= 4 && y <= 11) {
      const relX = x - 5
      const relY = y - 4
      if (relX < relY * 0.75 || relX > 7 - relY * 0.75) return clear()
      return white()
    }
    return clear()
  })
)

writeFileSync(
  join(assetsDir, 'pause.png'),
  makeThumbarIcon((x, y) => {
    if ((x >= 5 && x <= 7 && y >= 4 && y <= 11) || (x >= 9 && x <= 11 && y >= 4 && y <= 11)) {
      return white()
    }
    return clear()
  })
)

writeFileSync(
  join(assetsDir, 'prev.png'),
  makeThumbarIcon((x, y) => {
    if (x >= 4 && x <= 11 && y >= 4 && y <= 11) {
      const relX = x - 4
      const relY = y - 4
      if (relX > relY * 0.75 && relX < 7 - relY * 0.75) return white()
    }
    if (x >= 3 && x <= 4 && y >= 5 && y <= 10) return white()
    return clear()
  })
)

writeFileSync(
  join(assetsDir, 'next.png'),
  makeThumbarIcon((x, y) => {
    if (x >= 5 && x <= 12 && y >= 4 && y <= 11) {
      const relX = x - 5
      const relY = y - 4
      if (relX < relY * 0.75 || relX > 7 - relY * 0.75) return white()
    }
    if (x >= 12 && x <= 13 && y >= 5 && y <= 10) return white()
    return clear()
  })
)

const iconPng = join(assetsDir, 'icon.png')
if (!existsSync(iconPng)) {
  writeFileSync(iconPng, makePng(256, 256, 255, 0, 0))
  console.log('Created fallback icon.png')
} else {
  await sharp(iconPng)
    .resize(256, 256, { fit: 'cover', position: 'centre' })
    .png()
    .toFile(iconPng + '.tmp')
  writeFileSync(iconPng, await sharp(iconPng + '.tmp').toBuffer())
  const { unlinkSync } = await import('fs')
  unlinkSync(iconPng + '.tmp')
}

const ico = await pngToIco(iconPng)
writeFileSync(join(assetsDir, 'icon.ico'), ico)
console.log('Assets generated in', assetsDir)

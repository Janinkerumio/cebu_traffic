import { inflateRawSync } from 'node:zlib'

const END_SIGNATURE = 0x06054b50
const DEFLATE = 8

// Reads the KML inside a KMZ, which is a zip file with one doc.kml in it.
export class Kmz {
  static toKml(bytes) {
    const zip = Buffer.from(bytes)
    const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
    if (end < 0 || zip.readUInt32LE(end) !== END_SIGNATURE) throw new Error('not a KMZ file')
    let entry = zip.readUInt32LE(end + 16) // the zip's table of contents
    const count = zip.readUInt16LE(end + 10)
    for (let index = 0; index < count; index++) {
      const method = zip.readUInt16LE(entry + 10)
      const size = zip.readUInt32LE(entry + 20)
      const nameLength = zip.readUInt16LE(entry + 28)
      const extraLength = zip.readUInt16LE(entry + 30)
      const commentLength = zip.readUInt16LE(entry + 32)
      const header = zip.readUInt32LE(entry + 42)
      const name = zip.toString('utf8', entry + 46, entry + 46 + nameLength)
      if (name.endsWith('.kml')) {
        const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28)
        const data = zip.subarray(start, start + size)
        return (method === DEFLATE ? inflateRawSync(data) : data).toString('utf8')
      }
      entry += 46 + nameLength + extraLength + commentLength
    }
    throw new Error('no KML in the KMZ file')
  }
}

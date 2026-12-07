#!/usr/bin/env node
// Turns the full-size originals in portfolio-originals/ (not committed) into
// web-sized media in public/media/, and writes src/data/portfolioMedia.ts
// describing them.
//
//   node scripts/process-portfolio-media.mjs          # convert what's new
//   node scripts/process-portfolio-media.mjs --force  # redo everything
//
// Photos (sips, built into macOS): JPEG, longest edge FULL_EDGE, plus a
// thumbnail at THUMB_EDGE. PNGs with transparency are put on white first.
// Videos (ffmpeg): H.264 MP4, 540 px wide, no audio, at most MAX_SECONDS,
// plus a poster frame as the thumbnail.
//
// Metadata is stripped from everything published: phone photos and videos
// carry the GPS location they were taken at. Photos are turned upright first,
// since that also drops the EXIF orientation tag. Colour profiles are kept.
//
// Each folder of originals becomes a collection, keyed by its path, e.g.
// "art and craft/textile" -> public/media/art-and-craft/textile/.

import { execFile } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, relative } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

const ROOT = join(dirname(new URL(import.meta.url).pathname), '..')
const SOURCE = join(ROOT, 'portfolio-originals')
const OUTPUT = join(ROOT, 'public/media')
const MANIFEST = join(ROOT, 'src/data/portfolioMedia.ts')

const FULL_EDGE = 1600
const FULL_QUALITY = 60
const THUMB_EDGE = 600
const THUMB_QUALITY = 60
const VIDEO_WIDTH = 540
const VIDEO_CRF = 28
const MAX_SECONDS = 30

const PHOTO = new Set(['.jpg', '.jpeg', '.png'])
const VIDEO = new Set(['.mov', '.mp4', '.m4v'])

const force = process.argv.includes('--force')

const slug = text =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? walk(path) : [path]
  })
}

const fresh = (output, input) =>
  !force &&
  existsSync(output) &&
  statSync(output).mtimeMs >= statSync(input).mtimeMs

async function sipsSize(path) {
  const { stdout } = await run('sips', [
    '-g',
    'pixelWidth',
    '-g',
    'pixelHeight',
    '-g',
    'hasAlpha',
    path,
  ])
  const get = key => stdout.match(new RegExp(`${key}: (\\S+)`))?.[1]
  return {
    width: Number(get('pixelWidth')),
    height: Number(get('pixelHeight')),
    alpha: get('hasAlpha') === 'yes',
  }
}

// EXIF orientation of a JPEG (1 if none).
function jpegOrientation(path) {
  const b = readFileSync(path)
  let i = 2
  while (i + 4 < b.length && b[i] === 0xff) {
    const marker = b[i + 1]
    const length = b.readUInt16BE(i + 2)
    if (marker === 0xe1 && b.toString('latin1', i + 4, i + 10) === 'Exif\0\0') {
      const tiff = i + 10
      const little = b.toString('latin1', tiff, tiff + 2) === 'II'
      const u16 = o => (little ? b.readUInt16LE(o) : b.readUInt16BE(o))
      const u32 = o => (little ? b.readUInt32LE(o) : b.readUInt32BE(o))
      const ifd = tiff + u32(tiff + 4)
      for (let n = 0; n < u16(ifd); n++) {
        const entry = ifd + 2 + n * 12
        if (u16(entry) === 0x0112) return u16(entry + 8)
      }
      return 1
    }
    if (marker === 0xda) break
    i += 2 + length
  }
  return 1
}

// sips arguments that turn an image with this EXIF orientation upright.
const UPRIGHT = {
  2: ['-f', 'horizontal'],
  3: ['-r', '180'],
  4: ['-f', 'vertical'],
  5: ['-r', '90', '-f', 'horizontal'],
  6: ['-r', '90'],
  7: ['-r', '270', '-f', 'horizontal'],
  8: ['-r', '270'],
}

// Drops a JPEG's EXIF/XMP (APP1) and IPTC (APP13) segments, keeping the rest
// (including the APP2 colour profile).
function stripJpegMetadata(path) {
  const b = readFileSync(path)
  const parts = [b.subarray(0, 2)]
  let i = 2
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1]
    if (marker === 0xda) break // image data from here on
    const end = i + 2 + b.readUInt16BE(i + 2)
    if (marker !== 0xe1 && marker !== 0xed) parts.push(b.subarray(i, end))
    i = end
  }
  parts.push(b.subarray(i))
  writeFileSync(path, Buffer.concat(parts))
}

async function displaySize(path) {
  const { width, height } = await sipsSize(path)
  return { width, height }
}

async function photo(input, full, thumb) {
  if (!fresh(full, input) || !fresh(thumb, input)) {
    let source = input
    let scratch
    if (
      extname(input).toLowerCase() === '.png' &&
      (await sipsSize(input)).alpha
    ) {
      // Flatten onto white: JPEG has no transparency.
      scratch = mkdtempSync(join(tmpdir(), 'media-'))
      source = join(scratch, 'flat.png')
      await run('ffmpeg', [
        '-v',
        'error',
        '-y',
        '-i',
        input,
        '-filter_complex',
        'color=white[bg];[bg][0:v]scale2ref[bg][fg];[bg][fg]overlay=format=auto,format=rgb24',
        '-frames:v',
        '1',
        source,
      ])
    }
    const upright = /\.jpe?g$/i.test(source)
      ? (UPRIGHT[jpegOrientation(source)] ?? [])
      : []
    const jpeg = async (edge, quality, out) => {
      await run('sips', [
        '-s',
        'format',
        'jpeg',
        '-s',
        'formatOptions',
        String(quality),
        '-Z',
        String(edge),
        ...upright,
        source,
        '--out',
        out,
      ])
      stripJpegMetadata(out)
    }
    await jpeg(FULL_EDGE, FULL_QUALITY, full)
    await jpeg(THUMB_EDGE, THUMB_QUALITY, thumb)
    if (scratch) rmSync(scratch, { recursive: true })
  }
  return displaySize(full)
}

async function video(input, full, thumb) {
  if (!fresh(full, input)) {
    await run(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-i',
        input,
        '-t',
        String(MAX_SECONDS),
        '-vf',
        `scale=${VIDEO_WIDTH}:-2,fps=30`,
        '-an',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        String(VIDEO_CRF),
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        full,
      ],
      { maxBuffer: 1 << 26 },
    )
  }
  if (!fresh(thumb, input)) {
    await run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-ss',
      '0.5',
      '-i',
      full,
      '-map_metadata',
      '-1',
      '-vf',
      `scale='if(gt(iw,ih),${THUMB_EDGE},-2)':'if(gt(iw,ih),-2,${THUMB_EDGE})'`,
      '-frames:v',
      '1',
      '-q:v',
      '4',
      thumb,
    ])
  }
  return displaySize(thumb)
}

// Run jobs a few at a time.
async function pool(items, size, job) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await job(items[i], i)
      }
    }),
  )
  return results
}

const files = walk(SOURCE)
  .filter(path => !basename(path).startsWith('.'))
  .sort((a, b) => a.localeCompare(b))

const skipped = []
const jobs = []
const seen = new Map()
for (const input of files) {
  const ext = extname(input).toLowerCase()
  const type = PHOTO.has(ext) ? 'photo' : VIDEO.has(ext) ? 'video' : undefined
  if (!type) {
    skipped.push(relative(SOURCE, input))
    continue
  }
  const collection = relative(SOURCE, dirname(input))
  const dir = join(OUTPUT, ...collection.split('/').map(slug))
  const name = slug(basename(input, extname(input)))
  const key = join(dir, name)
  if (seen.has(key))
    throw new Error(`Both ${seen.get(key)} and ${input} would be ${key}`)
  seen.set(key, input)
  mkdirSync(join(dir, 'thumbs'), { recursive: true })
  jobs.push({
    input,
    type,
    collection,
    file: name + (type === 'photo' ? '.jpg' : '.mp4'),
    full: join(dir, name + (type === 'photo' ? '.jpg' : '.mp4')),
    thumb: join(dir, 'thumbs', name + '.jpg'),
  })
}

console.log(
  `${jobs.length} files to check (${skipped.length} skipped: ${skipped.join(', ') || 'none'})`,
)
let done = 0
const photos = jobs.filter(j => j.type === 'photo')
const videos = jobs.filter(j => j.type === 'video')
const measure = async job => {
  const size = await (job.type === 'photo' ? photo : video)(
    job.input,
    job.full,
    job.thumb,
  )
  done++
  if (done % 20 === 0 || job.type === 'video')
    console.log(`${done}/${jobs.length} ${relative(SOURCE, job.input)}`)
  return { ...job, ...size }
}
const results = [
  ...(await pool(photos, 6, measure)),
  ...(await pool(videos, 2, measure)),
]

// Single-quoted, as the project's Prettier config has it.
const quote = text => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

// The manifest: collections in folder order, files in name order.
const collections = new Map()
for (const r of results.sort((a, b) => a.input.localeCompare(b.input))) {
  if (!collections.has(r.collection)) collections.set(r.collection, [])
  collections.get(r.collection).push(r)
}

const lines = [
  '// Generated by scripts/process-portfolio-media.mjs: do not edit by hand.',
  '// Media for the /new portfolio, made web-sized from portfolio-originals/.',
  '// Each collection is a folder there; see portfolioMediaUrls() for the paths.',
  '',
  "export type PortfolioMediaType = 'photo' | 'video'",
  '',
  'export interface PortfolioMediaItem {',
  "  /** File name in the collection's folder under public/media. */",
  '  file: string',
  '  type: PortfolioMediaType',
  '  /** Size as displayed, for laying out before it loads. */',
  '  width: number',
  '  height: number',
  '}',
  '',
  'export const PortfolioMedia = {',
]
for (const [collection, items] of collections) {
  lines.push(`  ${quote(collection)}: [`)
  for (const item of items) {
    lines.push(
      `    { file: ${quote(item.file)}, type: '${item.type}', width: ${item.width}, height: ${item.height} },`,
    )
  }
  lines.push('  ],')
}
lines.push(
  '} satisfies Record<string, PortfolioMediaItem[]>',
  '',
  'export type PortfolioCollection = keyof typeof PortfolioMedia',
  '',
  '/** Where a collection\'s files are served from, e.g. "/media/art-and-craft/textile". */',
  'export const collectionPath = (collection: PortfolioCollection) =>',
  "  '/media/' +",
  '  collection',
  "    .split('/')",
  '    .map(part =>',
  '      part',
  "        .normalize('NFC')",
  '        .toLowerCase()',
  "        .replace(/[^\\p{L}\\p{N}]+/gu, '-')",
  "        .replace(/^-+|-+$/g, ''),",
  '    )',
  "    .join('/')",
  '',
  '/** The full-size file and its thumbnail (a poster frame for videos). */',
  'export function portfolioMediaUrls(',
  '  collection: PortfolioCollection,',
  '  item: PortfolioMediaItem,',
  ') {',
  '  const base = collectionPath(collection)',
  "  const name = item.file.replace(/\\.[^.]+$/, '')",
  '  return { full: `${base}/${item.file}`, thumb: `${base}/thumbs/${name}.jpg` }',
  '}',
  '',
)
writeFileSync(MANIFEST, lines.join('\n'))
await run('npx', ['prettier', '--write', MANIFEST], { cwd: ROOT }).catch(() =>
  console.warn('Could not run Prettier on the manifest'),
)
console.log(
  `Wrote ${relative(ROOT, MANIFEST)}: ${results.length} items in ${collections.size} collections`,
)

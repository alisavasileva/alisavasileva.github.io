// Tiles on /new/art-and-craft, from the Figma frame "portfolio 27_art and
// craft" (1440 wide; y measured from the top of the frame, header included).
// Listed bottom to top, as they overlap in the design.

export interface ArtAndCraftTile {
  slug: string
  /** The gallery page the tile opens (see newGalleries.ts). */
  href: string
  /** Label lines, drawn in Inter Bold. */
  label: string[]
  labelColor: 'white' | 'black'
  /** Tile box and label position, in design px. */
  x: number
  y: number
  width: number
  height: number
  labelX: number
  labelY: number
  /** First frame, shown while the video loads (or instead, with reduced motion). */
  poster: string
  /** Looping clip: VP9 WebM, with an H.264 MP4 for older Safari. 540×960, no audio. */
  video: { webm: string; mp4: string }
  /** How the media is cropped into the tile (Figma's crop). */
  crop: { zoom: number; x: string; y: string }
}

export const ArtAndCraftTiles: ArtAndCraftTile[] = [
  {
    // Figma layer "IMG_8483 1"
    slug: 'clay',
    href: '/new/art-and-craft/clay-and-ceramics',
    label: ['clay', 'and', 'ceramic'],
    labelColor: 'white',
    x: 951,
    y: 278,
    width: 298,
    height: 413,
    labelX: 967,
    labelY: 297,
    poster: '/new/art-and-craft/clay.jpg',
    video: {
      webm: '/new/art-and-craft/clay.webm',
      mp4: '/new/art-and-craft/clay.mp4',
    },
    crop: { zoom: 1.2, x: '0%', y: '74%' },
  },
  {
    // Figma layer "all forms of art 1"
    slug: 'painting',
    href: '/new/art-and-craft/painting-and-sketch',
    label: ['painting', 'and', 'sketch'],
    labelColor: 'black',
    x: 778,
    y: 617,
    width: 254,
    height: 385,
    labelX: 892,
    labelY: 736,
    poster: '/new/art-and-craft/painting.jpg',
    video: {
      webm: '/new/art-and-craft/painting.webm',
      mp4: '/new/art-and-craft/painting.mp4',
    },
    crop: { zoom: 1.4, x: '0%', y: '15%' },
  },
  {
    // Figma layer "IMG_0807 1"
    slug: 'textile',
    href: '/new/art-and-craft/textile',
    label: ['textile'],
    labelColor: 'white',
    x: 382,
    y: 341,
    width: 301,
    height: 435,
    labelX: 423,
    labelY: 358,
    poster: '/new/art-and-craft/textile.jpg',
    video: {
      webm: '/new/art-and-craft/textile.webm',
      mp4: '/new/art-and-craft/textile.mp4',
    },
    crop: { zoom: 1.4, x: '100%', y: '72%' },
  },
  {
    // Figma layer "IMG_7743 1"
    slug: 'wood',
    href: '/new/art-and-craft/wood',
    label: ['wood'],
    labelColor: 'white',
    x: 412,
    y: 714,
    width: 239,
    height: 385,
    labelX: 357,
    labelY: 814,
    poster: '/new/art-and-craft/wood.jpg',
    video: {
      webm: '/new/art-and-craft/wood.webm',
      mp4: '/new/art-and-craft/wood.mp4',
    },
    crop: { zoom: 1.3, x: '0%', y: '29%' },
  },
]

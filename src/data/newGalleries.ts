import {
  PortfolioCollection,
  PortfolioMedia,
  PortfolioMediaItem,
  portfolioMediaUrls,
} from './portfolioMedia'

// Which media goes on which page of the /new portfolio. Each gallery is a
// page at /new/<path> showing its collections (folders of
// portfolio-originals, see portfolioMedia.ts) as a ScatterGallery.
//
// To add a page: add an entry here. It gets its route from routes.tsx.

export interface Gallery {
  /** Under /new, e.g. "art-and-craft/textile". */
  path: string
  title: string
  /** Shown in this order. */
  collections: PortfolioCollection[]
  /** File names to leave out, e.g. "img-0281.jpg". */
  exclude?: string[]
  /** Where the back button goes. */
  back: string
}

export const Galleries: Gallery[] = [
  {
    path: 'art-and-craft/textile',
    title: 'textile',
    collections: ['art and craft/textile'],
    back: '/new/art-and-craft',
  },
  {
    path: 'art-and-craft/clay-and-ceramics',
    title: 'clay and ceramics',
    collections: ['art and craft/clay'],
    back: '/new/art-and-craft',
  },
  {
    path: 'art-and-craft/painting-and-sketch',
    title: 'painting and sketch',
    collections: ['art and craft/painting and sketch'],
    back: '/new/art-and-craft',
  },
  {
    path: 'art-and-craft/wood',
    title: 'wood',
    collections: ['art and craft/wood'],
    back: '/new/art-and-craft',
  },
  {
    // No /new/digital-art page yet: it redirects here, and the home page's
    // dot leads straight here.
    path: 'digital-art/posters',
    title: 'posters',
    collections: ['digital art/poster'],
    back: '/new',
  },
  {
    path: 'mentoring-and-workshops/lino-with-classmates',
    title: 'lino with classmates',
    collections: ['workshops/lino with classmates'],
    back: '/new/mentoring-and-workshops',
  },
  {
    path: 'mentoring-and-workshops/lino-with-friends',
    title: 'lino with friends',
    collections: ['workshops/lino with friends'],
    back: '/new/mentoring-and-workshops',
  },
]

export interface GalleryItem extends PortfolioMediaItem {
  /** Unique across the site: also seeds the item's place in the scatter. */
  key: string
  full: string
  thumb: string
}

export function galleryItems(gallery: Gallery): GalleryItem[] {
  return gallery.collections.flatMap(collection =>
    (PortfolioMedia[collection] as PortfolioMediaItem[])
      .filter(item => !gallery.exclude?.includes(item.file))
      .map(item => ({
        ...item,
        ...portfolioMediaUrls(collection, item),
        key: `${collection}/${item.file}`,
      })),
  )
}

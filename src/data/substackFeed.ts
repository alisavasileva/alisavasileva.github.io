// Loads Alisa's Substack posts in the browser from the RSS feed.
//
// Substack sends no CORS headers, so the feed can't be fetched from the
// browser. Instead the "Update Substack feed" GitHub Action saves it daily to
// public/substack-feed.xml, served from this site.
//
// The feed's <language> is set once for the whole channel ("en"), while posts
// come in English/Russian pairs, so each post's language is worked out from
// its own text.

const FEED_URL = '/substack-feed.xml'

export interface SubstackPost {
  title: string
  description: string
  link: string
  date: Date
  image?: string
}

export async function fetchEnglishPosts(): Promise<SubstackPost[]> {
  const xml = await fetchFeed()
  return parseFeed(xml).filter(
    post => detectLanguage(`${post.title} ${post.description}`) === 'en',
  )
}

async function fetchFeed(): Promise<string> {
  const res = await fetch(FEED_URL)
  if (!res.ok) throw new Error(`Feed request failed: ${res.status}`)
  return res.text()
}

function parseFeed(xml: string): SubstackPost[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Could not parse feed')

  return Array.from(doc.querySelectorAll('channel > item')).map(item => {
    const text = (tag: string) =>
      decodeEntities(
        item.getElementsByTagName(tag)[0]?.textContent ?? '',
      ).trim()
    const enclosure = item.getElementsByTagName('enclosure')[0]
    const image = enclosure?.getAttribute('url') ?? undefined

    return {
      title: text('title'),
      description: text('description'),
      link: text('link'),
      date: new Date(text('pubDate')),
      image: image && resizeSubstackImage(image, 1000),
    }
  })
}

// Substack puts HTML entities inside CDATA (e.g. "&#1055;"), so the text
// still needs decoding after XML parsing.
function decodeEntities(value: string): string {
  if (!value.includes('&')) return value
  const doc = new DOMParser().parseFromString(value, 'text/html')
  return doc.documentElement.textContent ?? value
}

function detectLanguage(text: string): 'en' | 'ru' {
  const cyrillic = text.match(/\p{Script=Cyrillic}/gu)?.length ?? 0
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0
  return cyrillic > latin ? 'ru' : 'en'
}

// Enclosures point at the full-size original on substackcdn's image proxy;
// ask it for a width instead of downloading a 6000px JPEG. e_trim crops the
// white border the cover collages have, which read as a gap in the cards.
function resizeSubstackImage(url: string, width: number): string {
  return url.replace(/(\/image\/fetch\/\$s_![^!]+!,)/, `$1e_trim,w_${width},`)
}

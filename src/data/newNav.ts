// Red-dot navigation for the /new redesign (Figma "portfolio 26", node 702:22774).
// x/y are the top-left of each 98×56 dot instance in the 1440px-wide frame.
export interface NewNavItem {
  slug: string
  label: string
  /** Where the dot leads, if not /new/<slug>. */
  href?: string
  x: number
  y: number
}

export const NewNav: NewNavItem[] = [
  { slug: 'writings', label: 'writings', x: 193, y: 386 },
  { slug: 'photography', label: 'photography', x: 416, y: 377 },
  { slug: 'projects', label: 'projects', x: 851, y: 282 },
  {
    slug: 'mentoring-and-workshops',
    label: 'mentoring & workshops',
    x: 1056,
    y: 268,
  },
  {
    slug: 'digital-art',
    label: 'digital art',
    // Straight to the posters until there's more digital art (UI/UX) to
    // group with them.
    href: '/new/digital-art/posters',
    x: 1092,
    y: 523,
  },
  { slug: 'more', label: 'more', x: 1229, y: 477 },
  { slug: 'art-and-craft', label: 'art & craft', x: 550, y: 658 },
]

export const NewSocials = [
  {
    name: 'YouTube',
    icon: '/new/social-youtube.svg',
    href: 'https://www.youtube.com/@jus11ravel',
  },
  {
    name: 'Substack',
    icon: '/new/social-substack.svg',
    href: 'https://substack.com/@alisavasileva',
  },
  {
    name: 'LinkedIn',
    icon: '/new/social-linkedin.svg',
    href: 'https://www.linkedin.com/in/alisa-vasileva-3100621a8/',
  },
  {
    name: 'Instagram',
    icon: '/new/social-instagram.svg',
    href: 'https://www.instagram.com/totally_sspiess/',
  },
]

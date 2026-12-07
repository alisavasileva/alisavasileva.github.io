// Projects listed on /new/projects.
export interface NewProject {
  title: string
  description: string
  href: string
  /** Shown as the link text, e.g. the domain. */
  linkLabel: string
  image: string
  imageAlt: string
}

export const NewProjects: NewProject[] = [
  {
    title: 'Poster Vote',
    description:
      'Two posters, one vote. Pick your favourite and see if the crowd agrees.',
    href: 'https://postervote.com/',
    linkLabel: 'postervote.com',
    image: '/new/projects/poster-vote.png',
    imageAlt: 'Poster Vote! in hand-drawn lettering over scattered pink dots',
  },
  {
    title: 'Creative Diary',
    description:
      'A tactile creative diary for documenting materials, process, and colour.',
    href: 'https://alisa-vasileva.github.io/creative-diary/',
    linkLabel: 'creative diary',
    image: '/new/projects/creative-diary.jpg',
    imageAlt:
      'The Creative Diary home page: a calendar, and the question how shall we begin? over soft blurred colours',
  },
]

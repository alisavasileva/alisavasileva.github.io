import { Navigate, RouteDefinition, RouteSectionProps } from '@solidjs/router'
import { CasesPage } from '@/pages/CasesPage'
import { ProductsPage } from '@/pages/ProductsPage'
import { ExperiencePage } from '@/pages/ExperiencePage'
import { LifePage } from '@/pages/LifePage'
import { MainLayout } from './components/layout/MainLayout'
import { CasesLayout } from './components/layout/CasesLayout'
import { PostersPage } from './pages/life/PostersPage'
import { PhotographyPage } from './pages/life/PhotographyPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { CVPage } from './pages/CVPage'
import { DogPage } from './pages/life/DogPage'
import { NewHomePage } from './pages/new/NewHomePage'
import { NewSectionPage } from './pages/new/NewSectionPage'
import { NewProjectsPage } from './pages/new/NewProjectsPage'
import { NewPhotographyPage } from './pages/new/NewPhotographyPage'
import { NewArtAndCraftPage } from './pages/new/NewArtAndCraftPage'
import { NewWritingsPage } from './pages/new/NewWritingsPage'
import { NewGalleryPage } from './pages/new/NewGalleryPage'
import { NewMentoringPage } from './pages/new/NewMentoringPage'
import { NewTypographyPage } from './pages/new/NewTypographyPage'
import { Galleries } from './data/newGalleries'
import { NewLayout } from './components/layout/NewLayout'

// Links people may have kept to the old site, from before it moved under /old.
// (/photography and /posters aren't here: /photography is the new site's.)
const OLD_SITE_PATHS = ['/case/:id', '/products', '/experience', '/life', '/cv']

export const routes: RouteDefinition[] = [
  // The new site, at the root.
  {
    path: '/',
    component: NewLayout,
    children: [
      { path: '/', component: NewHomePage },
      { path: '/projects', component: NewProjectsPage },
      { path: '/photography', component: NewPhotographyPage },
      // Only posters so far, so straight to them.
      {
        path: '/digital-art',
        component: () => <Navigate href="/digital-art/posters" />,
      },
      { path: '/art-and-craft', component: NewArtAndCraftPage },
      { path: '/writings', component: NewWritingsPage },
      { path: '/mentoring-and-workshops', component: NewMentoringPage },
      { path: '/typography', component: NewTypographyPage },
      ...Galleries.map(gallery => ({
        path: `/${gallery.path}`,
        component: () => <NewGalleryPage gallery={gallery} />,
      })),
      { path: '/:section', component: NewSectionPage },
    ],
  },
  // It used to live at /new.
  {
    path: ['/new', '/new/*rest'],
    component: (props: RouteSectionProps) => (
      <Navigate href={`/${props.params.rest ?? ''}`} />
    ),
  },
  ...OLD_SITE_PATHS.map(path => ({
    path,
    component: (props: RouteSectionProps) => (
      <Navigate href={`/old${props.location.pathname}`} />
    ),
  })),

  // The old site, under /old.
  {
    path: '/old/case/:id',
    component: CasesLayout,
  },
  {
    path: '/old',
    component: MainLayout,
    children: [
      { path: '/', component: CasesPage },
      { path: '/products', component: ProductsPage },
      { path: '/experience', component: ExperiencePage },
      { path: '/life', component: LifePage },
      { path: '/cv', component: CVPage },
      { path: '*', component: NotFoundPage },
    ],
  },
  {
    path: '/old/posters',
    component: PostersPage,
  },
  {
    path: '/old/photography',
    component: PhotographyPage,
  },
  {
    path: '/old/dog',
    component: DogPage,
  },
]

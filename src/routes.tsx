import { Navigate, RouteDefinition } from '@solidjs/router'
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
import { Galleries } from './data/newGalleries'
import { NewLayout } from './components/layout/NewLayout'

export const routes: RouteDefinition[] = [
  {
    path: '/case/:id',
    component: CasesLayout,
  },
  {
    path: '/',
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
    path: '/posters',
    component: PostersPage,
  },
  {
    path: '/photography',
    component: PhotographyPage,
  },
  {
    path: '/dog',
    component: DogPage,
  },
  {
    path: '/new',
    component: NewLayout,
    children: [
      { path: '/', component: NewHomePage },
      { path: '/projects', component: NewProjectsPage },
      { path: '/photography', component: NewPhotographyPage },
      // Only posters so far, so straight to them.
      {
        path: '/digital-art',
        component: () => <Navigate href="/new/digital-art/posters" />,
      },
      { path: '/art-and-craft', component: NewArtAndCraftPage },
      { path: '/writings', component: NewWritingsPage },
      { path: '/mentoring-and-workshops', component: NewMentoringPage },
      ...Galleries.map(gallery => ({
        path: `/${gallery.path}`,
        component: () => <NewGalleryPage gallery={gallery} />,
      })),
      { path: '/:section', component: NewSectionPage },
    ],
  },
]

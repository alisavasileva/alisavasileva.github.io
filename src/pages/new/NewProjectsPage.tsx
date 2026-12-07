import { Component, createSignal, For } from 'solid-js'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import { CardRow, CardRowItem, RowCard } from '@/components/new/CardRow'
import { PageTitle } from '@/components/new/PageTitle'
import { NewProjects } from '@/data/newProjects'

// /new/projects: the projects in a CardRow, like /new/writings.
export const NewProjectsPage: Component = () => {
  const [scrollbar, setScrollbar] = createSignal(0)

  return (
    <main
      class={styles.main}
      style={{ '--back-button-offset': `${scrollbar()}px` }}
    >
      <PageTitle>projects</PageTitle>
      <CardRow onScrollbarChange={setScrollbar}>
        <For each={NewProjects}>
          {project => (
            <CardRowItem seed={project.href}>
              <RowCard
                href={project.href}
                image={project.image}
                imageAlt={project.imageAlt}
                title={project.title}
                description={project.description}
                linkLabel={project.linkLabel}
              />
            </CardRowItem>
          )}
        </For>
      </CardRow>
      <BackButton />
    </main>
  )
}

const styles = {
  main: css({
    animation: 'newFadeIn 0.6s ease both',
    height: 'calc(100dvh - 42px)',
    display: 'flex',
    flexDirection: 'column',
  }),
}

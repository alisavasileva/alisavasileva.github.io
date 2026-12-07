import {
  Component,
  createResource,
  createSignal,
  For,
  Match,
  Switch,
} from 'solid-js'
import { css } from '@style/css'
import { BackButton } from '@/components/new/BackButton'
import {
  CardRow,
  CardRowItem,
  RowCard,
  RowMoreCard,
} from '@/components/new/CardRow'
import { PageTitle } from '@/components/new/PageTitle'
import { fetchEnglishPosts } from '@/data/substackFeed'

// The feed only carries the latest posts; the archive has the rest.
const ARCHIVE_URL = 'https://alisavasileva.substack.com/archive'

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

// /new/writings: English posts from Alisa's Substack in a CardRow, ending
// with a note leading to the rest on Substack.
export const NewWritingsPage: Component = () => {
  const [posts] = createResource(fetchEnglishPosts)
  const [scrollbar, setScrollbar] = createSignal(0)

  return (
    <main
      class={styles.main}
      style={{ '--back-button-offset': `${scrollbar()}px` }}
    >
      <PageTitle>writings</PageTitle>
      <Switch>
        <Match when={posts.error}>
          <p class={styles.status}>
            Couldn’t load the posts right now. Read them on{' '}
            <a
              href={ARCHIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              class={styles.inlineLink}
            >
              Substack ↗
            </a>
          </p>
        </Match>
        <Match when={posts.loading}>
          <p class={styles.status}>Loading…</p>
        </Match>
        <Match when={posts()}>
          <CardRow onScrollbarChange={setScrollbar}>
            <For each={posts()}>
              {post => (
                <CardRowItem seed={post.link}>
                  <RowCard
                    href={post.link}
                    image={post.image}
                    meta={
                      <time datetime={post.date.toISOString()}>
                        {dateFormat.format(post.date)}
                      </time>
                    }
                    title={post.title}
                    description={post.description}
                    linkLabel="Read on Substack"
                  />
                </CardRowItem>
              )}
            </For>
            <CardRowItem seed={ARCHIVE_URL} narrow>
              <RowMoreCard href={ARCHIVE_URL} text="read more on substack" />
            </CardRowItem>
          </CardRow>
        </Match>
      </Switch>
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
  status: css({
    margin: 'auto',
    padding: '0 26px',
  }),
  inlineLink: css({
    color: '#FF0000',
    fontWeight: 700,
    _hover: { textDecoration: 'underline' },
  }),
}

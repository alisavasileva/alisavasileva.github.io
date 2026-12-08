import { Component, For } from 'solid-js'
import { A } from '@solidjs/router'
import { css } from '@style/css'
import { NewSocials } from '@/data/newNav'
import { Eye } from './Eye'

export const NewHeader: Component = () => (
  <>
    <header class={styles.header}>
      <A href="/" class={styles.name}>
        alisa vasileva
      </A>
      <div class={styles.roles}>
        <span>art &amp; craft teacher</span>
        <span class={styles.arrow}>
          <img src="/new/arrow.svg" alt="" width="26.3469" height="23.2846" />
        </span>
        <span>ux/ui designer</span>
      </div>
      {/* The eyes sit in the space left between the text and the socials,
          42% of the way along (where the design has them at 1440px), so they
          never overlap either. */}
      <div class={styles.eyeSpace}>
        <div class={styles.eyes}>
          <Eye size="30px" dodge={false} />
          <Eye size="30px" dodge={false} />
        </div>
      </div>
      <nav class={styles.socials}>
        <For each={NewSocials}>
          {social => (
            <a
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.name}
              class={styles.social}
            >
              <img src={social.icon} alt="" width="18" height="18" />
            </a>
          )}
        </For>
      </nav>
    </header>
    {/* Holds the header's space in the flow, since the header is fixed. */}
    <div class={styles.spacer} />
  </>
)

const styles = {
  header: css({
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    height: '42px',
    display: 'flex',
    alignItems: 'center',
    paddingLeft: '26px',
    paddingRight: '17px',
    background: 'white',
    fontFamily: 'Inter, sans-serif',
  }),
  spacer: css({
    height: '42px',
  }),
  name: css({
    fontFamily: 'Koza, cursive',
    // Koza is a variable font; Figma's "Regular" is wdth 0, but browsers map
    // font-stretch: normal to wdth 100 (the wide "Middle"+ end of the axis).
    fontVariationSettings: '"wdth" 0',
    fontSize: '32px',
    lineHeight: 'normal',
    color: '#FF0000',
    whiteSpace: 'nowrap',
  }),
  roles: css({
    display: 'flex',
    alignItems: 'center',
    gap: '13px',
    marginLeft: '23px',
    fontSize: '16px',
    fontWeight: 500,
    color: 'black',
    whiteSpace: 'nowrap',
    hideBelow: 'lg',
  }),
  arrow: css({
    position: 'relative',
    display: 'block',
    width: '24.026px',
    height: '21.458px',
    '& img': {
      position: 'absolute',
      left: 0,
      bottom: '0.13%',
      maxWidth: 'none',
    },
  }),
  eyeSpace: css({
    flex: 1,
    minWidth: 0,
    display: 'grid',
    gridTemplateColumns: 'minmax(16px, 42fr) auto minmax(16px, 58fr)',
    hideBelow: 'md',
  }),
  eyes: css({
    gridColumn: 2,
    display: 'flex',
    gap: '15px',
  }),
  socials: css({
    display: 'flex',
    gap: '12px',
    marginLeft: 'auto',
  }),
  social: css({
    display: 'block',
    width: '18px',
    height: '18px',
    transition: 'opacity 0.15s',
    _hover: { opacity: 0.6 },
    '& img': { display: 'block' },
  }),
}

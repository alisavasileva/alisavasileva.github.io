import {
  Component,
  For,
  Show,
  createSignal,
  onCleanup,
  onMount,
} from 'solid-js'
import { SetStoreFunction } from 'solid-js/store'
import { css, cva } from '@style/css'
import { BackgroundSettings } from './backgroundShader'

type ToggleId =
  | 'vibrance'
  | 'threshold'
  | 'gradientMap'
  | 'warp'
  | 'defect'
  | 'defectFollow'
  | 'breathe'
  | 'scribbles'
type SliderId =
  | 'shift'
  | 'warpAmount'
  | 'defectStrength'
  | 'defectWidth'
  | 'defectLoop'
  | 'washContrast'
  | 'washVignette'
  | 'breatheAmount'

const TOGGLES: { key: string; id: ToggleId; label: string }[] = [
  { key: '1', id: 'vibrance', label: 'vibrance' },
  { key: '2', id: 'threshold', label: 'threshold 15%' },
  { key: '3', id: 'gradientMap', label: 'gradient 17%' },
  { key: '4', id: 'warp', label: 'scanner warp' },
  { key: '5', id: 'defect', label: 'defect' },
  { key: '6', id: 'defectFollow', label: 'defect follows mouse' },
  { key: '7', id: 'breathe', label: 'breathe' },
  { key: '8', id: 'scribbles', label: 'scribbles' },
]

const SLIDERS: {
  id: SliderId
  label: string
  min: number
  max: number
  step: number
  format: (value: number) => string
}[] = [
  {
    id: 'shift',
    label: 'shift',
    min: 0,
    max: 80,
    step: 1,
    format: v => `${v}px`,
  },
  {
    id: 'warpAmount',
    label: 'warp',
    min: 0,
    max: 2,
    step: 0.05,
    format: v => `${Math.round(v * 100)}%`,
  },
  {
    id: 'defectStrength',
    label: 'defect',
    min: 0,
    max: 2,
    step: 0.05,
    format: v => `${Math.round(v * 100)}%`,
  },
  {
    id: 'defectWidth',
    label: 'defect width',
    min: 40,
    max: 400,
    step: 10,
    format: v => `${v}px`,
  },
  {
    id: 'defectLoop',
    label: 'defect loop',
    min: 2,
    max: 30,
    step: 1,
    format: v => `${v}s`,
  },
  {
    id: 'washContrast',
    label: 'wash contrast',
    min: 1,
    max: 3,
    step: 0.1,
    format: v => `${v.toFixed(1)}×`,
  },
  {
    id: 'washVignette',
    label: 'wash edges',
    min: 0,
    max: 1,
    step: 0.05,
    format: v => `${Math.round(v * 100)}%`,
  },
  {
    id: 'breatheAmount',
    label: 'breathe',
    min: 0,
    max: 0.5,
    step: 0.01,
    format: v => `±${Math.round(v * 100)}%`,
  },
]

interface BackgroundDevPanelProps {
  settings: BackgroundSettings
  setSettings: SetStoreFunction<BackgroundSettings>
}

/**
 * Test panel: keys 1–7 (or clicking) toggle layers and effects; sliders tune
 * them. Hidden by default: ESC shows/hides the panel (the number keys work
 * either way).
 */
export const BackgroundDevPanel: Component<BackgroundDevPanelProps> = props => {
  const toggle = (id: ToggleId) => props.setSettings(id, on => !on)
  const [visible, setVisible] = createSignal(false)

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLTextAreaElement) return
      if (target instanceof HTMLInputElement && target.type !== 'range') return
      if (event.key === 'Escape') {
        setVisible(v => !v)
        return
      }
      const match = TOGGLES.find(t => t.key === event.key)
      if (match) toggle(match.id)
    }
    window.addEventListener('keydown', onKeyDown)
    onCleanup(() => window.removeEventListener('keydown', onKeyDown))
  })

  return (
    <Show when={visible()}>
      <div class={styles.panel}>
        <For each={TOGGLES}>
          {t => (
            <button
              type="button"
              class={styles.toggle({ on: props.settings[t.id] })}
              aria-pressed={props.settings[t.id]}
              onClick={() => toggle(t.id)}
            >
              <kbd class={styles.key}>{t.key}</kbd>
              {t.label}
            </button>
          )}
        </For>
        <For each={SLIDERS}>
          {slider => (
            <label class={styles.slider}>
              {slider.label}
              <input
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={props.settings[slider.id]}
                onInput={e =>
                  props.setSettings(slider.id, e.currentTarget.valueAsNumber)
                }
              />
              <output class={styles.value}>
                {slider.format(props.settings[slider.id])}
              </output>
            </label>
          )}
        </For>
      </div>
    </Show>
  )
}

const styles = {
  panel: css({
    position: 'fixed',
    left: '16px',
    bottom: '16px',
    zIndex: 10,
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px',
    padding: '6px',
    borderRadius: '10px',
    background: 'rgba(0, 0, 0, 0.55)',
    backdropFilter: 'blur(8px)',
    fontFamily: 'Inter, sans-serif',
    fontSize: '13px',
    fontWeight: 500,
    color: 'white',
  }),
  toggle: cva({
    base: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      padding: '4px 10px 4px 4px',
      borderRadius: '6px',
      color: 'rgba(255, 255, 255, 0.6)',
      cursor: 'pointer',
      transition: 'background 0.15s, color 0.15s',
      _hover: { color: 'white' },
    },
    variants: {
      on: {
        true: { background: '#FF0000', color: 'white' },
      },
    },
  }),
  key: css({
    minWidth: '20px',
    padding: '1px 5px',
    borderRadius: '4px',
    background: 'rgba(255, 255, 255, 0.15)',
    fontFamily: 'inherit',
    fontSize: '12px',
    textAlign: 'center',
  }),
  slider: css({
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '0 8px',
    '& input': {
      width: '120px',
      accentColor: '#FF0000',
    },
  }),
  value: css({
    minWidth: '36px',
    fontVariantNumeric: 'tabular-nums',
  }),
}

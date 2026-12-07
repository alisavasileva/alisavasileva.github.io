import { createSignal } from 'solid-js'

// The home page's scribbles are drawn by the background canvas (in NewLayout),
// so the warp moves them with the paper. The home page lays out an empty box
// where they belong and registers it here; the canvas reads its position each
// frame, and fades the scribbles out once the box leaves the page.
export const [scribbleAnchor, setScribbleAnchor] = createSignal<HTMLElement>()

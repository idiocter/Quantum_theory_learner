// ESLint 9+ flat config. `npm run lint` failed outright without this file —
// eslint-config-next was installed but never wired up, so nothing in this app
// had ever been linted.
import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

export default [
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', '*.tsbuildinfo'],
  },
  ...coreWebVitals,
  ...typescript,
]

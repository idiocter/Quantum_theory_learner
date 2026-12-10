import { fixupConfigRules } from '@eslint/compat'
import coreWebVitals from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

export default [
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', '*.tsbuildinfo'],
  },
  ...fixupConfigRules([...coreWebVitals, ...typescript]),
]

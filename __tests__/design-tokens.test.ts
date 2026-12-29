/** Test token desain: warna sesuai DESIGN 2.1 dan setiap kelas font punya file yang dibundel. */
/// <reference types="node" />
import { existsSync } from 'fs'
import { join } from 'path'

import colors from '@/constants/colors'

import { createConfig } from '../app.config'
import tailwindConfig from '../tailwind.config'

const fontFamilies = Object.values(tailwindConfig.theme!.fontFamily as Record<string, string[]>)

describe('token desain', () => {
  it('memakai warna persis dari DESIGN', () => {
    expect(colors.bg).toBe('#F5F7FC')
    expect(colors.primary).toEqual({ DEFAULT: '#2F52E0', pressed: '#2440B8', soft: '#E4EAFF' })
    expect(colors.text).toEqual({ DEFAULT: '#141A2E', muted: '#525A70' })
  })

  it('memakai warna `text` 40% untuk latar sheet', () => {
    const alpha = Math.round(0.4 * 255).toString(16)

    expect(colors.scrim).toBe(`${colors.text.DEFAULT}${alpha}`)
  })

  it('tidak menyisakan warna bawaan Tailwind', () => {
    expect(tailwindConfig.theme?.colors).toEqual({ transparent: 'transparent', ...colors })
  })

  it.each(fontFamilies)('membundel file font %s', (family) => {
    const path = `./assets/fonts/${family}.ttf`

    expect(existsSync(join(__dirname, '..', path))).toBe(true)
    expect(createConfig(undefined).plugins).toContainEqual([
      'expo-font',
      { fonts: expect.arrayContaining([path]) },
    ])
  })
})

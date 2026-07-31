import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import yaml from 'js-yaml'

const siteDir = path.dirname(fileURLToPath(import.meta.url)) // site/src/lib
const corpusRoot = path.resolve(siteDir, '../../..') // raíz del corpus

export function slugify(label) {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function getCatalog() {
  const raw = readFileSync(path.join(corpusRoot, 'index.yaml'), 'utf8')
  const doc = yaml.load(raw)
  const sections = (doc.sections ?? []).map((s) => {
    const leaves = (s.leaves ?? []).map((l) => {
      const filePath = path.join(corpusRoot, l.file)
      let content = ''
      try {
        content = readFileSync(filePath, 'utf8')
      } catch {
        content = `_No se encontró ${l.file}_`
      }
      return {
        id: l.id,
        label: l.label,
        file: l.file,
        slug: slugify(l.label),
        content,
      }
    })
    return { id: s.id, title: s.title, leaves }
  })

  const stats = {
    sections: sections.length,
    patterns: sections.reduce((n, s) => n + (s.leaves?.length ?? 0), 0),
  }
  return { sections, stats }
}

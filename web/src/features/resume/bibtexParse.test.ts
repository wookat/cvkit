import { describe, expect, it } from 'vitest'
import { formatBibtexEntryAsBullet, parseBibtexEntries } from './bibtexParse'

describe('web/src/features/resume/bibtexParse', () => {
  it('parses multiple BibTeX entries and formats clean CV bullets with optional author highlighting', () => {
    const bib = `
@inproceedings{zhang2025layoutgraph,
  author = {Zhang, Zhiyuan and Li, Ming and Wang, Yifan},
  title = {{LayoutGraph}: Hierarchical Attention for Multi-Column Document Parsing},
  booktitle = {CVPR},
  year = {2025},
  pages = {1204--1213},
  doi = {10.1109/CVPR.2025.00123}
}

@article{zhang2024edge,
  author = "Zhiyuan Zhang and Alice Chen",
  title = "Zero-Copy Edge Rendering",
  journal = "IEEE TPDS",
  year = 2024,
  url = "https://example.org/paper.pdf"
}
`
    const entries = parseBibtexEntries(bib)
    expect(entries).toHaveLength(2)
    expect(entries[0].title).toBe('LayoutGraph: Hierarchical Attention for Multi-Column Document Parsing')
    expect(entries[0].venue).toBe('CVPR')
    expect(entries[0].pages).toBe('1204–1213')

    const b1 = formatBibtexEntryAsBullet(entries[0], 'Zhiyuan Zhang')
    expect(b1).toContain('**Zhiyuan Zhang**')
    expect(b1).toContain('*LayoutGraph: Hierarchical Attention for Multi-Column Document Parsing*')
    expect(b1).toContain('**CVPR**')
    expect(b1).toContain('[DOI](https://doi.org/10.1109/CVPR.2025.00123)')

    const b2 = formatBibtexEntryAsBullet(entries[1], 'Zhiyuan Zhang')
    expect(b2).toContain('**Zhiyuan Zhang**')
    expect(b2).toContain('**IEEE TPDS**')
    expect(b2).toContain('[Paper](https://example.org/paper.pdf)')
  })
})

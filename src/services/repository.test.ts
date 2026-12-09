import { beforeEach, describe, expect, it } from 'vitest'
import { LocalCatalogRepository, STORAGE_FULL_MESSAGE, STORAGE_KEY } from './repository'
import { SEED_DATA } from '../data/seed'

class MemoryStorage {
  private data = new Map<string, string>()
  getItem(key: string) {
    return this.data.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
}

const FIXED_NOW = '2026-12-02T10:00:00.000Z'
const clock = () => FIXED_NOW

describe('LocalCatalogRepository', () => {
  let storage: MemoryStorage
  let repository: LocalCatalogRepository

  beforeEach(() => {
    storage = new MemoryStorage()
    repository = new LocalCatalogRepository(storage, SEED_DATA, clock)
  })

  it('starts from the seed when storage is empty', () => {
    expect(repository.load().works).toHaveLength(SEED_DATA.works.length)
  })

  it('returns copies, so changing a loaded snapshot does not change the repository', () => {
    const loaded = repository.load()
    loaded.works.pop()
    expect(repository.load().works).toHaveLength(SEED_DATA.works.length)
  })

  it('adds a work with a generated id and saves it', () => {
    const created = repository.addWork({
      kind: 'game',
      title: 'Novo',
      year: 2024,
      genres: ['Puzzle'],
      synopsis: '',
      coverUrl: '',
      createdBy: 'me',
    })
    expect(created.id).toMatch(/^work-/)
    expect(repository.load().works.some((work) => work.id === created.id)).toBe(true)
    expect(storage.getItem(STORAGE_KEY)).toContain('Novo')
  })

  it('adds a review stamped with the clock', () => {
    const created = repository.addReview({ workId: 'hades', memberId: 'me', rating: 3, text: 'ok' })
    expect(created.createdAt).toBe(FIXED_NOW)
    expect(repository.load().reviews.at(-1)?.id).toBe(created.id)
  })

  it('keeps one review per member and work: a second save updates it instead of adding one', () => {
    const first = repository.addReview({ workId: 'hades', memberId: 'me', rating: 2, text: 'primeira' })
    const count = () =>
      repository.load().reviews.filter((item) => item.workId === 'hades' && item.memberId === 'me').length
    expect(count()).toBe(1)

    const second = repository.addReview({ workId: 'hades', memberId: 'me', rating: 5, text: 'segunda' })
    expect(count()).toBe(1)
    expect(second.id).toBe(first.id)
    expect(second).toMatchObject({ rating: 5, text: 'segunda', createdAt: FIXED_NOW })
    expect(repository.load().reviews.find((item) => item.id === first.id)).toMatchObject({ rating: 5, text: 'segunda' })
  })

  it('does not merge reviews of different members or works', () => {
    const before = repository.load().reviews.length
    repository.addReview({ workId: 'blade-dawn', memberId: 'ana', rating: 3, text: '' })
    repository.addReview({ workId: 'hades', memberId: 'me', rating: 3, text: '' })
    expect(repository.load().reviews.length).toBe(before + 2)
  })

  it('adds a watchlist entry as "want" and can mark it done or remove it', () => {
    const entry = repository.addWatchEntry({ memberId: 'me', workId: 'hades' })
    expect(entry.status).toBe('want')

    repository.setWatchStatus(entry.id, 'done')
    expect(repository.load().watchlist.find((item) => item.id === entry.id)?.status).toBe('done')

    repository.removeWatchEntry(entry.id)
    expect(repository.load().watchlist.some((item) => item.id === entry.id)).toBe(false)
  })

  it('ignores status changes for unknown entries', () => {
    expect(() => repository.setWatchStatus('nope', 'done')).not.toThrow()
  })

  it('reads back what was saved by a previous instance', () => {
    repository.addReview({ workId: 'hades', memberId: 'me', rating: 1, text: '' })
    const reopened = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(reopened.load().reviews.some((review) => review.workId === 'hades' && review.rating === 1)).toBe(true)
  })

  it('falls back to the seed when saved data is corrupted', () => {
    storage.setItem(STORAGE_KEY, '{not json')
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(repo.load().works).toHaveLength(SEED_DATA.works.length)
  })

  it('falls back to the seed when saved data has the wrong shape', () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ works: 'x' }))
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(repo.load().members).toHaveLength(SEED_DATA.members.length)
  })

  it('finds a member by id', () => {
    expect(repository.getMember('ana')?.name).toBe('Ana Lima')
    expect(repository.getMember('ninguem')).toBeUndefined()
  })
})

describe('storage quota', () => {
  class FullStorage extends MemoryStorage {
    full = true
    override setItem(key: string, value: string) {
      if (this.full) throw new Error('QuotaExceededError')
      super.setItem(key, value)
    }
  }

  it('does not throw when the browser cannot save; the change stays in memory and is reported', () => {
    const storage = new FullStorage()
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(() =>
      repo.addWork({
        kind: 'movie',
        title: 'Sem espaço',
        year: 2024,
        genres: ['Drama'],
        synopsis: '',
        coverUrl: '',
        createdBy: 'me',
      }),
    ).not.toThrow()
    expect(repo.load().works.some((work) => work.title === 'Sem espaço')).toBe(true)
    expect(repo.lastSaveFailed()).toBe(true)
  })

  it('clears the failure flag after a save that succeeds', () => {
    const storage = new FullStorage()
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    repo.addReview({ workId: 'hades', memberId: 'me', rating: 3, text: '' })
    expect(repo.lastSaveFailed()).toBe(true)
    storage.full = false
    repo.addReview({ workId: 'hades', memberId: 'me', rating: 4, text: 'ok' })
    expect(repo.lastSaveFailed()).toBe(false)
  })

  it('does not throw when reading the stored data fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {},
    }
    const repo = new LocalCatalogRepository(broken, SEED_DATA, clock)
    expect(repo.load().works).toHaveLength(SEED_DATA.works.length)
  })
})

describe('local http in stored data', () => {
  it('keeps a localhost cover only when the repository runs in development mode', () => {
    const data = JSON.parse(JSON.stringify(SEED_DATA))
    data.works[0].coverUrl = 'http://localhost:5173/capa.png'
    const dev = new MemoryStorage()
    dev.setItem(STORAGE_KEY, JSON.stringify(data))
    expect(new LocalCatalogRepository(dev, SEED_DATA, clock, true).load().works[0].coverUrl).toBe(
      'http://localhost:5173/capa.png',
    )

    const prod = new MemoryStorage()
    prod.setItem(STORAGE_KEY, JSON.stringify(data))
    expect(new LocalCatalogRepository(prod, SEED_DATA, clock, false).load().works[0].coverUrl).toBe('')
  })
})

describe('tampered storage', () => {
  it('keeps the other reviews when one stored rating is wrong', () => {
    const storage = new MemoryStorage()
    const data = JSON.parse(JSON.stringify(SEED_DATA))
    data.reviews[0].rating = 'muito'
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(repo.load().reviews.some((item) => item.id === 'r1')).toBe(false)
    expect(repo.load().reviews).toHaveLength(SEED_DATA.reviews.length - 1)
  })

  it('falls back to the seed when the stored top level is an array', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify([1, 2, 3]))
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(repo.load().works).toHaveLength(SEED_DATA.works.length)
  })

  it('does not run scripts or keep unsafe covers that were stored', () => {
    const storage = new MemoryStorage()
    const data = JSON.parse(JSON.stringify(SEED_DATA))
    data.works[0].coverUrl = 'javascript:alert(1)'
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(repo.load().works[0].coverUrl).toBe('')
  })
})

describe('profile updates', () => {
  it('saves profile fields for a member and keeps the rest unchanged', () => {
    const storage = new MemoryStorage()
    const repo = new LocalCatalogRepository(storage, SEED_DATA, clock)
    const updated = repo.updateMember('me', {
      name: 'Eu',
      topMovieIds: ['interstellar'],
      avatarUrl: 'data:image/jpeg;base64,AAA',
    })
    expect(updated).toMatchObject({ name: 'Eu', topMovieIds: ['interstellar'] })
    const reopened = new LocalCatalogRepository(storage, SEED_DATA, clock)
    expect(reopened.getMember('me')).toMatchObject({
      name: 'Eu',
      avatarUrl: 'data:image/jpeg;base64,AAA',
      handle: 'voce',
    })
  })

  it('ignores unknown members', () => {
    const repo = new LocalCatalogRepository(new MemoryStorage(), SEED_DATA, clock)
    expect(repo.updateMember('ninguem', { name: 'x' })).toBeUndefined()
  })

  it('reports a clear error when the browser storage is full', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    const repo = new LocalCatalogRepository(full, SEED_DATA, clock)
    expect(repo.updateMember('me', { name: 'x' })?.name).toBe('x')
    expect(repo.lastSaveFailed()).toBe(true)
    expect(STORAGE_FULL_MESSAGE).toMatch(/espaço cheio/)
  })
})

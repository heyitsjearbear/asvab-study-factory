import { IDBDatabase, IDBFactory, IDBObjectStore, forceCloseDatabase } from 'fake-indexeddb'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { plan } from '../src/domain/planner'
import { questions } from '../src/content/bank'

let access: typeof import('../src/storage/sandbox').access

beforeEach(async () => {
  vi.resetModules()
  vi.stubGlobal('indexedDB', new IDBFactory())
  const storage = await import('../src/storage/sandbox')
  access = storage.access
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('a retry, a stale tab and a reset cannot double-log or restore an old answer', async () => {
  const { snapshot: seed } = await access()
  const mission = plan(seed.state)[0]
  const { snapshot } = await access({
    expected: seed.revision,
    id: 's1',
    command: { type: 'start', mission },
  })
  const questionId = snapshot.state.session!.questionId
  const choice = questions.find((q) => q.id === questionId)!.answer
  const update = { expected: 's1', id: 'grade', command: { type: 'answer' as const, questionId, choice } }
  const [result, retry, stale] = await Promise.all([
    access(update),
    access(update),
    access({ ...update, id: 'other' }),
  ])
  expect(result.snapshot.state.attempts).toHaveLength(1)
  expect(result.snapshot).toEqual(retry.snapshot)
  expect(stale.stale).toBe(true)
  expect((await access()).snapshot).toEqual(result.snapshot)

  const reset = { expected: 'grade', id: 'reset', command: { type: 'reset' as const } }
  const [cleared, staleTab] = await Promise.all([
    access(reset),
    access({ expected: 'grade', id: 'old-tab', command: { type: 'home' } }),
  ])
  expect(cleared.snapshot.state).toEqual(seed.state)
  expect(staleTab).toEqual({ snapshot: cleared.snapshot, stale: true })
  expect((await access(update)).stale).toBe(true)

  const { snapshot: restarted } = await access({
    expected: cleared.snapshot.revision,
    id: 's2',
    command: { type: 'start', mission },
  })
  expect(await access(reset)).toEqual({ snapshot: restarted, stale: true })
})

test('an invalid command leaves the current revision available for a valid command', async () => {
  const { snapshot: seed } = await access()
  const [invalid, valid] = await Promise.all([
    access({
      expected: seed.revision,
      id: 'invalid',
      command: { type: 'answer', questionId: 'no-active-question', choice: 0 },
    }),
    access({
      expected: seed.revision,
      id: 'start',
      command: { type: 'start', mission: plan(seed.state)[0] },
    }),
  ])
  expect(invalid.snapshot).toEqual(seed)
  expect(valid.stale).toBe(false)
  expect(valid.snapshot.state.session?.phase).toBe('question')
  expect((await access()).snapshot).toEqual(valid.snapshot)
})

test('a transient IndexedDB open error can be retried', async () => {
  const open = vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => {
    throw new DOMException('Storage temporarily unavailable', 'SecurityError')
  })
  await expect(access()).rejects.toMatchObject({ name: 'SecurityError' })
  expect((await access()).snapshot.revision).toBe('initial')
  expect(open).toHaveBeenCalledTimes(2)
})

test('an unexpected connection close can reopen the last saved session', async () => {
  const open = vi.spyOn(indexedDB, 'open')
  const { snapshot: seed } = await access()
  const { snapshot: started } = await access({
    expected: seed.revision,
    id: 'start',
    command: { type: 'start', mission: plan(seed.state)[0] },
  })
  const { snapshot: paused } = await access({
    expected: started.revision,
    id: 'pause',
    command: { type: 'pause' },
  })
  // fake-indexeddb's declaration names the constructor, but this helper takes an instance.
  forceCloseDatabase(open.mock.results[0].value.result as unknown as typeof IDBDatabase)
  expect(paused.state.session?.paused).toBe(true)
  expect((await access()).snapshot).toEqual(paused)
  expect(open).toHaveBeenCalledTimes(2)
})

test('an aborted transaction preserves the previous snapshot and can be retried', async () => {
  const { snapshot: seed } = await access()
  const put = IDBObjectStore.prototype.put
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(
    function (this: IDBObjectStore, value, key) {
      const request = put.call(this, value, key)
      request.addEventListener('success', () => this.transaction.abort(), { once: true })
      return request
    },
  )
  const update = {
    expected: seed.revision,
    id: 'start',
    command: { type: 'start' as const, mission: plan(seed.state)[0] },
  }
  await expect(access(update)).rejects.toThrow()
  expect((await access()).snapshot).toEqual(seed)
  expect((await access(update)).snapshot.state.events).toHaveLength(1)
})

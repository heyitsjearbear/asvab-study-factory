import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, rename, writeFile, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Keychain items can be too small for several JWTs. Only the AES key lives there.
export class Vault<T> {
  private readonly dir = join(homedir(), '.asvab-study-factory')
  private readonly file = join(this.dir, 'oauth.enc')

  private async key(create: boolean) {
    const { AsyncEntry } = await import('@napi-rs/keyring')
    const entry = new AsyncEntry('ASVAB Study Factory', 'oauth-v1', { linux: { store: 'secret-service' } })
    let value = await entry.getPassword()
    if (!value && create) {
      value = randomBytes(32).toString('base64')
      await entry.setPassword(value)
    }
    if (!value) throw Error('vault')
    return Buffer.from(value, 'base64')
  }

  private async check(path: string, directory: boolean) {
    const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error
    })
    if (!info) return false
    if (!(directory ? info.isDirectory() : info.isFile()) || info.uid !== process.getuid?.() || info.mode & 0o077)
      throw Error('vault')
    return true
  }

  async read(): Promise<T | undefined> {
    try {
      if (!await this.check(this.dir, true) || !await this.check(this.file, false)) return
      const data = await readFile(this.file)
      const cipher = createDecipheriv('aes-256-gcm', await this.key(false), data.subarray(0, 12))
      cipher.setAuthTag(data.subarray(12, 28))
      return JSON.parse(Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString())
    } catch {
      throw Error('vault')
    }
  }

  async write(value: T, initialize = false) {
    const temp = join(this.dir, randomUUID())
    try {
      await mkdir(this.dir, { recursive: true, mode: 0o700 })
      if (!await this.check(this.dir, true)) throw Error('vault')
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', await this.key(initialize), iv)
      const body = cipher.update(JSON.stringify(value))
      const end = cipher.final()
      await writeFile(temp, Buffer.concat([iv, cipher.getAuthTag(), body, end]),
        { flag: 'wx', mode: 0o600, flush: true })
      await rename(temp, this.file)
    } catch {
      await unlink(temp).catch(() => {})
      throw Error('vault')
    }
  }
}

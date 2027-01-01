import { test, expect, type Page } from '@playwright/test'
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchShell, closeAndSaveVideo, screenshotPath } from './helpers'

/**
 * Home deletes only files kept in a sidebar folder. A file that was merely
 * opened from elsewhere can leave the list, never the disk.
 */
test('only files in a sidebar folder can be deleted from Home', async () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'genoffice-e2e-delete-')))
  const saved = join(base, 'saved')
  // starts with the folder's own name, so a plain prefix check would let it in
  const elsewhere = join(base, 'saved-elsewhere')
  const added = join(base, 'added')
  const userDataDir = join(base, 'profile')
  for (const dir of [saved, elsewhere, added, userDataDir]) mkdirSync(dir)
  const mine = join(saved, 'mine.md')
  const also = join(added, 'also.md')
  const viewed = join(elsewhere, 'viewed.md')
  for (const file of [mine, also, viewed]) writeFileSync(file, '# text')
  writeFileSync(join(userDataDir, 'recent.json'), JSON.stringify([mine, also, viewed]))

  const launched = await launchShell({
    onboardingSeen: true,
    userDataDir,
    settings: { defaultSaveDir: saved, folderRoots: [added] },
    videoDir: 'home-delete-scope',
  })
  const { app, page } = launched
  const row = (name: string) =>
    page.locator('.recent-row', { has: page.locator('.recent-name', { hasText: name }) })
  const menuDelete = page.locator('.row-menu button.danger')
  const barDelete = page.locator('.selection-bar .selection-action.danger')
  const openMenu = async (name: string) => {
    await row(name).locator('.more-btn').click()
    await expect(page.locator('.row-menu')).toBeVisible()
  }
  try {
    // keep the test's files out of the real Trash
    await app.evaluate(({ shell }) => {
      const fs = process.getBuiltinModule('node:fs')
      shell.trashItem = async (path) => fs.rmSync(path)
    })
    await expect(row('viewed.md')).toBeVisible()

    await openMenu('viewed.md')
    await expect(menuDelete).toHaveCount(0)
    await expect(page.locator('.row-menu button', { hasText: 'Remove from list' })).toBeVisible()
    await page.screenshot({ path: screenshotPath('home-delete-scope-viewed') })
    await page.keyboard.press('Escape')
    await openMenu('also.md')
    await expect(menuDelete).toBeVisible()
    await page.keyboard.press('Escape')

    // nothing in the selection may be deleted: the action stays, switched off
    await row('viewed.md').locator('input[type=checkbox]').check({ force: true })
    await expect(barDelete).toBeDisabled()
    const note = page.locator('.delete-scope-note')
    await expect(note).toHaveText('Only files in sidebar folders can be deleted')

    // a mixed selection: it takes the one it may and says what stays
    await row('mine.md').locator('input[type=checkbox]').check({ force: true })
    await expect(barDelete).toHaveText('Delete files (1)')
    await page.screenshot({ path: screenshotPath('home-delete-scope-mixed') })
    await barDelete.click()
    const dialog = page.locator('.home-modal')
    await expect(dialog).toContainText('mine.md')
    await expect(dialog).not.toContainText('viewed.md')
    await expect(dialog.locator('.delete-scope-kept')).toContainText('will be kept: 1')
    await page.screenshot({ path: screenshotPath('home-delete-scope-confirm') })
    await dialog.locator('.btn-danger').click()
    await expect(row('mine.md')).toHaveCount(0)
    expect(existsSync(mine)).toBe(false)
    expect(existsSync(viewed)).toBe(true)

    // the main process refuses on its own, whatever a page asks for
    await askMainToDelete(page, [viewed, also])
    expect(existsSync(also)).toBe(false)
    expect(existsSync(viewed)).toBe(true)

    await openMenu('viewed.md')
    await page.locator('.row-menu button', { hasText: 'Remove from list' }).click()
    await expect(row('viewed.md')).toHaveCount(0)
    expect(existsSync(viewed)).toBe(true)
  } finally {
    await closeAndSaveVideo(launched, 'home-delete-scope')
    rmSync(base, { recursive: true, force: true })
  }
})

function askMainToDelete(page: Page, paths: string[]): Promise<void> {
  return page.evaluate(
    (list) =>
      (
        window as unknown as { aiOffice: { deleteFiles(paths: string[]): Promise<void> } }
      ).aiOffice.deleteFiles(list),
    paths,
  )
}

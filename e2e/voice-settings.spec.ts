import { test, expect } from '@playwright/test'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  closeAndSaveVideo,
  launchShell,
  openVoicePanel,
  screenshotPath,
  waitForPageWithUrl,
} from './helpers'

/** Voice has one thing to set up, the key of the model that listens, and says so until it is there. */
test('voice asks for its key and takes it under Settings › Voice', async () => {
  test.setTimeout(90_000)
  const userDataDir = await mkdtemp(join(tmpdir(), 'genoffice-voice-settings-'))
  const launched = await launchShell({
    onboardingSeen: true,
    userDataDir,
    videoDir: 'voice-settings',
    env: { GENOFFICE_VOICE_CONTROL: '1', GENOFFICE_LIVE_KEY_FILE: '' },
  })
  try {
    const page = await waitForPageWithUrl(launched.app, 'renderer/index.html')
    const voice = await waitForPageWithUrl(launched.app, 'voice.html')
    const said = voice.locator('#said')
    await expect(said).toContainText('Gemini')

    // without a key there is nothing to listen with: the microphone leads to where the key goes
    await voice.locator('#mic').click()
    const key = page.locator('#set-voice-key')
    await expect(key).toBeVisible()
    await expect(voice.locator('#mic')).toHaveAttribute('data-on', 'false')
    await expect(page.locator('.set-voice-model .set-ai-status.err')).toBeVisible()
    await page.screenshot({ path: screenshotPath('voice-settings') })

    await key.fill('test-key')
    await page.locator('.set-voice-model .set-btn.primary').click()
    await expect(page.locator('.set-voice-model .set-ai-status.ok')).toBeVisible()
    const stored = JSON.parse(await readFile(join(userDataDir, 'voice-preferences.json'), 'utf8'))
    expect(stored).toMatchObject({ apiKey: 'test-key', model: '' })
    await expect(said).not.toContainText('Gemini', { timeout: 10_000 })

    await openVoicePanel(voice)
    await expect(voice.locator('#text')).toBeVisible()
  } finally {
    await closeAndSaveVideo(launched, 'voice-settings')
  }
})

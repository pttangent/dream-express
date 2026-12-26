import { chromium } from 'playwright'
import { build } from 'vite'
import { createServer } from 'node:http'
import { mkdir, readFile, stat } from 'node:fs/promises'
import { join, resolve, sep, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
// which carriages are open and in which order is written in one place only
import { STOPS, isOpen, nextOpen, stop } from './src/curation.js'

const ROOT = fileURLToPath(new URL('.', import.meta.url))
const RELEASE_DIR = resolve(ROOT, '.work/test-site')
const DEFAULT_URL = 'http://localhost:5177/'
const LOAD_TIMEOUT = Number(process.env.TEST_LOAD_TIMEOUT || 120000)
const ACTION_TIMEOUT = Number(process.env.TEST_ACTION_TIMEOUT || 60000)

const diagnostics = {
  errors: [],
  warnings: [],
  failedRequests: []
}

function addUnique(list, value) {
  if (!list.includes(value)) list.push(value)
}

function attachDiagnostics(page, label) {
  page.on('pageerror', error => {
    addUnique(diagnostics.errors, `[${label}] pageerror: ${error.stack || error.message}`)
  })
  page.on('console', message => {
    const text = message.text().slice(0, 1200)
    if (message.type() === 'error') addUnique(diagnostics.errors, `[${label}] console.error: ${text}`)
    if (message.type() === 'warning') addUnique(diagnostics.warnings, `[${label}] console.warn: ${text}`)
  })
  page.on('requestfailed', request => {
    addUnique(diagnostics.failedRequests, `[${label}] ${request.method()} ${request.url()} — ${request.failure()?.errorText || 'failed'}`)
  })
}

function normalizeHost(raw) {
  const url = new URL(raw)
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url.href
}

function pageUrl(host, room) {
  const url = new URL(host)
  url.search = ''
  url.searchParams.set('study', '1')
  // every door open, and the old ways of getting about; the doors themselves are tools/doors-walk.mjs
  url.searchParams.set('free', '1')
  if (room !== undefined) url.searchParams.set('room', String(room))
  return url.href
}

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
}

async function serveDirectory(directory) {
  const server = createServer(async (request, response) => {
    try {
      const requestUrl = new URL(request.url || '/', 'http://127.0.0.1')
      const pathname = decodeURIComponent(requestUrl.pathname)
      if (pathname.includes('\0')) {
        response.writeHead(400)
        response.end('Bad request')
        return
      }

      let file = resolve(directory, `.${pathname === '/' ? '/index.html' : pathname}`)
      if (file !== directory && !file.startsWith(`${directory}${sep}`)) {
        response.writeHead(400)
        response.end('Bad request')
        return
      }

      try {
        const fileStat = await stat(file)
        if (fileStat.isDirectory()) file = join(file, 'index.html')
      } catch {
        // Vite's app is a single-page entry. A path without an extension gets
        // the entry document so that this server behaves like the dev server.
        if (!extname(file)) file = join(directory, 'index.html')
      }

      const body = await readFile(file)
      response.writeHead(200, {
        'Content-Type': CONTENT_TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': body.byteLength,
        'Cache-Control': 'no-cache'
      })
      response.end(request.method === 'HEAD' ? undefined : body)
    } catch (error) {
      const status = error?.code === 'ENOENT' ? 404 : 500
      response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end(status === 404 ? 'Not found' : 'Server error')
    }
  })

  await new Promise((resolvePromise, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolvePromise)
  })
  const address = server.address()
  return {
    host: `http://127.0.0.1:${address.port}/`,
    close: () => new Promise(resolvePromise => server.close(resolvePromise))
  }
}

async function buildRelease() {
  console.log(`Building isolated release in ${RELEASE_DIR}`)
  await build({
    root: ROOT,
    logLevel: 'error',
    build: {
      outDir: RELEASE_DIR,
      emptyOutDir: true
    }
  })
  return serveDirectory(RELEASE_DIR)
}

async function reachable(host) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 1200)
  try {
    const response = await fetch(host, { method: 'HEAD', signal: controller.signal })
    return response.ok
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

async function targetServer() {
  // URL is an explicit escape hatch for the requested dev server (or any
  // deployed preview). By default, use the requested 5177 server when it is
  // up; when no server is running, fall back to an isolated release build so
  // `npm test` remains useful on a clean checkout. Set RELEASE=1 to force the
  // isolated build even when Vite is running (avoids HMR invalidating a run).
  if (process.env.URL?.trim()) return { host: normalizeHost(process.env.URL), close: async () => {} }
  const devHost = normalizeHost(DEFAULT_URL)
  if (process.env.RELEASE !== '1' && await reachable(devHost)) return { host: devHost, close: async () => {} }
  return buildRelease()
}

async function waitDrawn(page) {
  await page.waitForSelector('body[data-drawn="true"]', { state: 'attached', timeout: LOAD_TIMEOUT })
  await page.waitForFunction(() => document.body.classList.contains('ready'), undefined, { timeout: LOAD_TIMEOUT })
}

async function waitRoom(page, id) {
  await page.waitForFunction(expected => (
    Number(document.body.dataset.room) === expected &&
    !document.body.classList.contains('travel') &&
    window.study?.current?.p?.id === expected
  ), id, { timeout: ACTION_TIMEOUT })
  // Let the first post-transition frame settle before reading camera/UI state.
  await page.waitForTimeout(90)
}

async function cameraState(page) {
  return page.evaluate(() => ({
    position: study.camera.position.toArray(),
    rotation: [study.camera.rotation.x, study.camera.rotation.y, study.camera.rotation.z]
  }))
}

function distance(a, b) {
  return Math.hypot(...a.map((value, index) => value - b[index]))
}

/**
 * Return screen coordinates for the actual rendered door groups.
 *
 * A guessed center of the viewport is deliberately not used here. Each mesh
 * below is bounded in world space and projected with the live camera matrices,
 * matching the raycast that main.js uses for door activation.
 */
async function projectedDoors(page) {
  return page.evaluate(() => {
    const camera = study.camera
    camera.updateMatrixWorld(true)
    study.current.scene.updateMatrixWorld(true)

    function bounds(group) {
      const min = [Infinity, Infinity, Infinity]
      const max = [-Infinity, -Infinity, -Infinity]
      group.traverse(object => {
        if (!object.isMesh || !object.geometry) return
        const geometry = object.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        const box = geometry.boundingBox
        const matrix = object.matrixWorld.elements
        for (const ix of [0, 1]) for (const iy of [0, 1]) for (const iz of [0, 1]) {
          const x = ix ? box.max.x : box.min.x
          const y = iy ? box.max.y : box.min.y
          const z = iz ? box.max.z : box.min.z
          const world = [
            matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
            matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
            matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]
          ]
          for (let axis = 0; axis < 3; axis++) {
            min[axis] = Math.min(min[axis], world[axis])
            max[axis] = Math.max(max[axis], world[axis])
          }
        }
      })
      return { min, max, center: min.map((value, axis) => (value + max[axis]) / 2) }
    }

    function project(point) {
      const view = camera.matrixWorldInverse.elements
      const projection = camera.projectionMatrix.elements
      const x = view[0] * point[0] + view[4] * point[1] + view[8] * point[2] + view[12]
      const y = view[1] * point[0] + view[5] * point[1] + view[9] * point[2] + view[13]
      const z = view[2] * point[0] + view[6] * point[1] + view[10] * point[2] + view[14]
      const clipX = projection[0] * x + projection[4] * y + projection[8] * z + projection[12]
      const clipY = projection[1] * x + projection[5] * y + projection[9] * z + projection[13]
      const clipW = projection[3] * x + projection[7] * y + projection[11] * z + projection[15]
      return {
        x: (clipX / clipW + 1) * innerWidth / 2,
        y: (1 - clipY / clipW) * innerHeight / 2,
        depth: clipW
      }
    }

    return study.current.doors.map(group => {
      const box = bounds(group)
      return { ...project(box.center), world: box.center }
    })
  })
}

async function clickProjectedDoor(page, expectedRoom) {
  const doors = await projectedDoors(page)
  assert.ok(doors.length >= 2, `expected two door groups, got ${doors.length}`)
  const viewport = page.viewportSize()
  const point = doors.find(({ x, y, depth }) => (
    Number.isFinite(x) && Number.isFinite(y) && depth > 0 &&
    x > 0 && x < viewport.width && y > 0 && y < viewport.height
  ))
  assert.ok(point, `no visible projected door: ${JSON.stringify(doors)}`)

  await page.mouse.move(point.x, point.y, { steps: 3 })
  const cursor = await page.evaluate(() => {
    const canvas = document.querySelector('body > canvas')
    return { className: canvas.className, cursor: getComputedStyle(canvas).cursor }
  })
  assert.match(cursor.className, /(^|\s)door(?:\s|$)/, `door hover did not set canvas class: ${JSON.stringify(cursor)}`)
  assert.equal(cursor.cursor, 'pointer', `door hover cursor was ${cursor.cursor}`)
  await page.mouse.click(point.x, point.y)
  await waitRoom(page, expectedRoom)
}

async function openInfo(page, expectedText) {
  await page.locator('#info').click()
  await page.waitForFunction(() => document.querySelector('#panel')?.open, undefined, { timeout: 5000 })
  const text = await page.locator('#panel section').innerText()
  assert.ok(text.includes(expectedText), `info overlay did not include ${JSON.stringify(expectedText)}: ${text}`)
  await page.locator('#close').click()
  await page.waitForFunction(() => !document.querySelector('#panel')?.open, undefined, { timeout: 5000 })
  return text
}

async function saveFailure(page, label) {
  if (!page) return
  try {
    const directory = resolve(ROOT, '.work/test-artifacts')
    await mkdir(directory, { recursive: true })
    const path = join(directory, `${label}-${Date.now()}.png`)
    await page.screenshot({ path })
    console.error(`Saved ${label} failure screenshot to ${path}`)
  } catch (error) {
    console.error(`Could not save ${label} failure screenshot: ${error.message}`)
  }
}

async function runDesktop(browser, host) {
  const context = await browser.newContext({
    viewport: { width: 1100, height: 700 },
    reducedMotion: 'reduce',
    acceptDownloads: true
  })
  const page = await context.newPage()
  attachDiagnostics(page, 'desktop')
  try {
    await page.goto(pageUrl(host), { waitUntil: 'domcontentloaded', timeout: LOAD_TIMEOUT })
    await waitDrawn(page)

    assert.equal(await page.locator('body').getAttribute('data-room'), '0', 'landing room id')
    assert.equal(await page.locator('h1').innerText(), '夢遊列車', 'landing heading')
    assert.equal(await page.locator('#go span').innerText(), '上車', 'landing action')
    assert.equal(await page.locator('#count span').innerText(), '00 / 10', 'initial stamp count')
    assert.ok(await page.locator('#previous').isHidden(), 'previous button should be hidden on landing')
    assert.equal(await page.locator('nav button').count(), 10, 'ten route stops')
    await openInfo(page, '參觀方式')
    assert.ok((await page.locator('#hint').innerText()).includes('WASD'), 'desktop controls hint')
    console.log('desktop ✓ landing and information overlay')

    // Boarding and carriage travel are both validated through the real raycast
    // path, including the hand cursor, rather than invoking study.jump().
    // The first carriage is the waiting car, which is not one of the ten and gives no stamp.
    await clickProjectedDoor(page, 11)
    assert.equal(await page.locator('h1').innerText(), '等待室', 'waiting car heading')
    assert.equal(await page.locator('#count span').innerText(), '00 / 10', 'the waiting car gives no stamp')
    console.log('desktop ✓ projected landing door click')
    await clickProjectedDoor(page, 1)
    assert.equal(await page.locator('h1').innerText(), '花核', 'first room heading')
    const second = nextOpen(1, 1)
    await clickProjectedDoor(page, second)
    console.log('desktop ✓ projected room door click')

    await page.locator('#previous').click()
    await waitRoom(page, 1)
    await page.locator('#go').click()
    await waitRoom(page, second)
    await page.locator('#previous').click()
    await waitRoom(page, 1)
    console.log('desktop ✓ next and back controls')

    const beforeWalk = await cameraState(page)
    await page.keyboard.down('w')
    await page.waitForTimeout(520)
    await page.keyboard.up('w')
    const afterWalk = await cameraState(page)
    assert.ok(distance(beforeWalk.position, afterWalk.position) > 0.12, `WASD did not move camera: ${JSON.stringify({ beforeWalk, afterWalk })}`)
    console.log('desktop ✓ keyboard walk')

    const beforeDrag = await cameraState(page)
    await page.mouse.move(470, 340)
    await page.mouse.down()
    await page.mouse.move(620, 390, { steps: 8 })
    await page.mouse.up()
    const afterDrag = await cameraState(page)
    assert.ok(distance(beforeDrag.rotation, afterDrag.rotation) > 0.08, `drag did not rotate camera: ${JSON.stringify({ beforeDrag, afterDrag })}`)
    assert.equal(await page.locator('body').getAttribute('data-room'), '1', 'drag should not navigate')
    console.log('desktop ✓ drag-to-look')

    await page.locator('nav button').nth(4).click()
    await waitRoom(page, 5)
    assert.equal(await page.locator('nav button').nth(4).getAttribute('aria-current'), 'step', 'route jump current stop')
    console.log('desktop ✓ route-map jump')

    const open = STOPS.filter(isOpen)
    for (const room of open) {
      const current = Number(await page.locator('body').getAttribute('data-room'))
      if (current !== room) {
        await page.locator('nav button').nth(stop(room) - 1).click()
        await waitRoom(page, room)
      }
      assert.equal(await page.locator('nav button').nth(stop(room) - 1).getAttribute('aria-current'), 'step', `current route stop ${room}`)
    }
    assert.equal(await page.locator('#count span').innerText(), `${String(open.length).padStart(2, '0')} / 10`, 'a stamp for every open carriage')
    assert.equal(await page.locator('nav button.visited').count(), open.length, 'route markers visited')
    console.log(`desktop ✓ stamps of all ${open.length} open carriages`)

    await page.locator('#count').click()
    await page.waitForFunction(() => document.querySelector('#panel')?.open, undefined, { timeout: 5000 })
    const ticketText = await page.locator('#panel section').innerText()
    const full = open.length === STOPS.length
    assert.ok(ticketText.includes(full ? '夢醒票根' : '沿途印章'), 'ticket overlay title')
    assert.ok(ticketText.includes(full ? '全線十節' : `還有 ${STOPS.length - open.length} 節未抵達`), 'ticket overlay summary')
    assert.equal(await page.locator('#ledger button').count(), 10, 'ticket ledger entries')
    assert.equal(await page.locator('#ledger button.done').count(), open.length, 'ticket ledger stamps')
    assert.equal(await page.locator('#ledger button.locked').count(), STOPS.length - open.length, 'ticket ledger locks')
    assert.equal(await page.locator('#save').count(), full ? 1 : 0, 'the ticket can only be saved once all ten are open and stamped')

    if (full) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 10000 }),
        page.locator('#save').click()
      ])
      const filename = download.suggestedFilename()
      assert.match(filename, /\.png$/i, `ticket filename should be PNG: ${filename}`)
      const downloadedPath = await download.path()
      assert.ok(downloadedPath, 'download should have a temporary file')
      const png = await readFile(downloadedPath)
      assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'ticket PNG signature')
    }
    await page.locator('#close').click()
    console.log(`desktop ✓ ticket overlay${full ? ' and PNG download' : ''}`)
  } catch (error) {
    await saveFailure(page, 'desktop')
    throw error
  } finally {
    await context.close()
  }
}

async function dispatchTouchSwipe(page, deltaY) {
  await page.evaluate(change => {
    const canvas = document.querySelector('body > canvas')
    // Synthetic pointer events exercise the same handler as a touchscreen. A
    // real browser pointer capture is unavailable to an untrusted event, so
    // only the capture primitive is shimmed; app state and navigation remain
    // entirely in the production handlers.
    canvas.setPointerCapture = () => {}
    const x = innerWidth * .62
    const y = innerHeight * .52
    const base = {
      bubbles: true,
      cancelable: true,
      pointerId: 71,
      pointerType: 'touch',
      isPrimary: true,
      clientX: x,
      clientY: y
    }
    canvas.dispatchEvent(new PointerEvent('pointerdown', base))
    canvas.dispatchEvent(new PointerEvent('pointerup', { ...base, clientY: y + change }))
  }, deltaY)
}

async function exerciseJoystick(page) {
  const before = await cameraState(page)
  await page.evaluate(() => {
    const joystick = document.querySelector('#joystick')
    joystick.setPointerCapture = () => {}
    joystick.hasPointerCapture = () => true
    const box = joystick.getBoundingClientRect()
    const x = box.left + box.width / 2
    const y = box.top + box.height / 2
    const base = {
      bubbles: true,
      cancelable: true,
      pointerId: 72,
      pointerType: 'touch',
      isPrimary: true,
      clientX: x,
      clientY: y
    }
    joystick.dispatchEvent(new PointerEvent('pointerdown', base))
    joystick.dispatchEvent(new PointerEvent('pointermove', { ...base, clientX: x + 28 }))
  })
  await page.waitForTimeout(600)
  const after = await cameraState(page)
  const nubTransform = await page.locator('#joystick > div').getAttribute('style')
  assert.ok(nubTransform?.includes('translate('), `joystick nub did not move: ${nubTransform}`)
  assert.ok(distance(before.position, after.position) > 0.12, `joystick did not move camera: ${JSON.stringify({ before, after })}`)
  await page.evaluate(() => {
    const joystick = document.querySelector('#joystick')
    joystick.dispatchEvent(new PointerEvent('lostpointercapture', { bubbles: true, pointerId: 72, pointerType: 'touch' }))
  })
  assert.equal(await page.locator('#joystick > div').getAttribute('style'), '', 'joystick releases to center')
}

async function runMobile(browser, host) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    acceptDownloads: true
  })
  const page = await context.newPage()
  attachDiagnostics(page, 'mobile')
  try {
    await page.goto(pageUrl(host, 1), { waitUntil: 'domcontentloaded', timeout: LOAD_TIMEOUT })
    await waitDrawn(page)
    const mobileUi = await page.evaluate(() => ({
      coarse: matchMedia('(pointer:coarse)').matches,
      joystick: getComputedStyle(document.querySelector('#joystick')).display,
      touchHint: getComputedStyle(document.querySelector('.touch')).display
    }))
    assert.equal(mobileUi.coarse, true, 'mobile context should expose coarse pointer')
    assert.equal(mobileUi.joystick, 'grid', 'mobile joystick should be visible')
    assert.notEqual(mobileUi.touchHint, 'none', 'mobile hint should be visible')
    await openInfo(page, '用左下搖桿移動')
    console.log('mobile ✓ touch information overlay and joystick visibility')

    await dispatchTouchSwipe(page, -140)
    await waitRoom(page, nextOpen(1, 1))
    await dispatchTouchSwipe(page, 140)
    await waitRoom(page, 1)
    console.log('mobile ✓ upward/downward navigation swipes')

    await exerciseJoystick(page)
    assert.equal(await page.locator('body').getAttribute('data-room'), '1', 'joystick should not navigate')
    console.log('mobile ✓ joystick movement and release')
  } catch (error) {
    await saveFailure(page, 'mobile')
    throw error
  } finally {
    await context.close()
  }
}

async function main() {
  let target
  let browser
  const failures = []
  try {
    target = await targetServer()
    console.log(`Testing ${target.host}`)
    browser = await chromium.launch({
      channel: process.env.CHROME_CHANNEL || 'chrome',
      args: ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : process.platform === 'win32' ? 'd3d11' : 'gl'), '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader']
    })

    try {
      await runDesktop(browser, target.host)
    } catch (error) {
      failures.push(`desktop: ${error.stack || error.message}`)
    }
    try {
      await runMobile(browser, target.host)
    } catch (error) {
      failures.push(`mobile: ${error.stack || error.message}`)
    }

    if (diagnostics.errors.length || diagnostics.failedRequests.length) {
      console.error('\nBrowser diagnostics (errors):')
      for (const entry of diagnostics.errors) console.error(`- ${entry}`)
      for (const entry of diagnostics.failedRequests) console.error(`- requestfailed: ${entry}`)
      failures.push('browser emitted console/page errors or failed requests')
    }
    if (diagnostics.warnings.length) {
      console.warn('\nBrowser diagnostics (warnings):')
      for (const entry of diagnostics.warnings) console.warn(`- ${entry}`)
    }

    if (failures.length) {
      console.error('\nRegression failures:')
      for (const failure of failures) console.error(failure)
      process.exitCode = 1
    } else {
      console.log('\nPASS — desktop and mobile exhibition journeys completed without browser errors.')
    }
  } catch (error) {
    console.error(`Regression runner failed: ${error.stack || error.message}`)
    process.exitCode = 1
  } finally {
    await browser?.close()
    await target?.close()
  }
}

await main()

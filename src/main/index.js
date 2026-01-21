import { app, shell, BrowserWindow, ipcMain, globalShortcut, desktopCapturer } from 'electron'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 900,
        height: 670,
        show: false,
        frame: false, // Remove window frame (no title bar, borders)
        transparent: true, // Make window background transparent
        autoHideMenuBar: true,
        skipTaskbar: true, // Hide from taskbar
        alwaysOnTop: true, // Keep window on top
        resizable: false, // Prevent resizing
        webPreferences: {
            preload: join(__dirname, 'preload.mjs'),
            sandbox: false,
            contextIsolation: true,
            nodeIntegration: false
        }
    })

    mainWindow.on('ready-to-show', () => {
        mainWindow.show()
        // Open DevTools in development
        if (!app.isPackaged) {
            mainWindow.webContents.openDevTools()
        }
    })

    mainWindow.webContents.setWindowOpenHandler((details) => {
        shell.openExternal(details.url)
        return { action: 'deny' }
    })

    // Load the Vite dev server in development, or the built files in production
    if (!app.isPackaged) {
        // Development mode - load from Vite dev server
        mainWindow.loadURL('http://localhost:5174')
    } else {
        // Production build
        mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
    }

    return mainWindow
}

app.whenReady().then(() => {
    // Set app user model id for windows
    electronApp.setAppUserModelId('com.electron')

    app.on('browser-window-created', (_, window) => {
        optimizer.watchWindowShortcuts(window)
    })

    const mainWindow = createWindow()

    // IPC handlers for window controls
    ipcMain.on('window-minimize', () => {
        console.log('Minimize button clicked!')
        mainWindow.minimize()
    })
    ipcMain.on('window-close', () => {
        console.log('Close button clicked!')
        mainWindow.close()
    })

    // Screenshot functionality
    let screenshotInterval = null
    let screenshotCount = 0
    let analysisCounter = 0 // Counter to track when to analyze (every 3 screenshots)
    let selectedWindowId = null // Store selected window ID
    const screenshotsDir = join(app.getPath('pictures'), 'VeilCue-Screenshots')

    // Create screenshots directory if it doesn't exist
    if (!existsSync(screenshotsDir)) {
        mkdirSync(screenshotsDir, { recursive: true })
    }

    async function captureScreenshot() {
        try {
            // Only hide our window if we're capturing full screen
            // If capturing a specific window, no need to hide
            const shouldHide = !selectedWindowId // Hide only for full screen capture
            const wasVisible = mainWindow.isVisible()

            if (shouldHide && wasVisible) {
                mainWindow.hide()
                // Wait a bit for window to hide
                await new Promise(resolve => setTimeout(resolve, 100))
            }

            // Get all available sources
            const sources = await desktopCapturer.getSources({
                types: ['window', 'screen'],
                thumbnailSize: { width: 1920, height: 1080 }
            })

            let screenshot = null
            let sourceName = 'screen'

            // If user selected a specific window, use that
            if (selectedWindowId) {
                const source = sources.find(s => s.id === selectedWindowId)
                if (source) {
                    screenshot = source.thumbnail.toPNG()
                    sourceName = source.name
                    console.log(`Capturing selected window: ${source.name}`)
                } else {
                    console.log('Selected window not found, falling back to screen')
                }
            }

            // Fallback to primary screen if no window selected or not found
            if (!screenshot) {
                const screenSource = sources.find(s => s.id.startsWith('screen:'))
                if (screenSource) {
                    screenshot = screenSource.thumbnail.toPNG()
                    sourceName = 'full-screen'
                    console.log('Capturing full screen')
                }
            }

            if (screenshot) {
                const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0]
                const sanitizedName = sourceName.replace(/[^a-zA-Z0-9]/g, '-')
                const filename = `screenshot-${sanitizedName}-${timestamp}.png`
                const filepath = join(screenshotsDir, filename)

                await writeFile(filepath, screenshot)
                screenshotCount++
                analysisCounter++
                console.log(`Screenshot saved: ${filename} (Total: ${screenshotCount})`)

                // Send screenshot to Roboflow API for analysis (every 3 seconds)
                if (analysisCounter >= 3) {
                    console.log(`🔥 Sending to API for analysis (every 3rd screenshot)`)
                    analyzeScreenshot(screenshot, filename)
                    analysisCounter = 0 // Reset counter
                } else {
                    console.log(`⏭️  Skipping analysis (${analysisCounter}/3)`)
                }
            }

            // Show window again if it was hidden
            if (shouldHide && wasVisible) {
                mainWindow.show()
            }
        } catch (error) {
            console.error('Screenshot error:', error)
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.show() // Make sure window is visible again
            }
        }
    }

    // Analyze screenshot using Roboflow API
    async function analyzeScreenshot(screenshotBuffer, filename) {
        try {
            const base64Image = screenshotBuffer.toString('base64')

            const response = await fetch('https://serverless.roboflow.com/rsrk/workflows/find-fires-and-smokes-2', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    api_key: 'n6sZVJrLGrrEhsi45gc6',
                    inputs: {
                        image: {
                            type: 'base64',
                            value: base64Image
                        }
                    }
                })
            })

            if (response.ok) {
                const result = await response.json()
                console.log(`Analysis result for ${filename}:`, result)

                // Save visualization image to file
                let visualizationPath = null
                if (result.outputs && result.outputs[0] && result.outputs[0].visualization) {
                    const viz = result.outputs[0].visualization
                    console.log('Visualization type:', typeof viz)
                    console.log('Visualization keys:', Object.keys(viz || {}))

                    let base64Data = null

                    // Handle different formats
                    if (typeof viz === 'string') {
                        base64Data = viz
                    } else if (typeof viz === 'object') {
                        base64Data = viz.value || viz.data || viz.base64
                    }

                    if (base64Data) {
                        try {
                            const vizBuffer = Buffer.from(base64Data, 'base64')
                            const vizFilename = `viz-${filename}`
                            const vizPath = join(screenshotsDir, vizFilename)
                            await writeFile(vizPath, vizBuffer)

                            // Convert to data URL for UI
                            const dataUrl = `data:image/png;base64,${base64Data}`
                            visualizationPath = dataUrl

                            console.log(`✅ Visualization saved: ${vizFilename}`)
                        } catch (err) {
                            console.error('❌ Failed to save visualization:', err)
                        }
                    } else {
                        console.error('❌ Could not extract base64 from viz:', viz)
                    }
                }

                // Send result to renderer with visualization path
                mainWindow.webContents.send('screenshot-analysis', {
                    filename,
                    visualizationPath,
                    result
                })
            } else {
                const errorText = await response.text()
                console.error(`API Error for ${filename}:`, response.status, errorText)
            }
        } catch (error) {
            console.error(`Failed to analyze ${filename}:`, error)
        }
    }

    // Get list of available windows
    ipcMain.handle('screenshot-get-windows', async () => {
        try {
            const sources = await desktopCapturer.getSources({
                types: ['window', 'screen'],
                thumbnailSize: { width: 150, height: 150 }
            })

            return sources.map(source => ({
                id: source.id,
                name: source.name,
                thumbnail: source.thumbnail.toDataURL()
            }))
        } catch (error) {
            console.error('Error getting windows:', error)
            return []
        }
    })

    ipcMain.on('screenshot-start', (event, windowId) => {
        if (!screenshotInterval) {
            selectedWindowId = windowId || null
            console.log('Starting screenshot capture (1 per second)')
            if (selectedWindowId) {
                console.log('Selected window ID:', selectedWindowId)
            } else {
                console.log('No window selected, will capture full screen')
            }
            captureScreenshot() // Take first screenshot immediately
            screenshotInterval = setInterval(captureScreenshot, 1000)
            mainWindow.webContents.send('screenshot-status', { running: true, count: screenshotCount })
        }
    })

    ipcMain.on('screenshot-stop', () => {
        if (screenshotInterval) {
            console.log('Stopping screenshot capture')
            clearInterval(screenshotInterval)
            screenshotInterval = null
            selectedWindowId = null // Reset selected window
            mainWindow.webContents.send('screenshot-status', { running: false, count: screenshotCount })
        }
    })

    ipcMain.on('screenshot-open-folder', () => {
        shell.openPath(screenshotsDir)
        console.log('Opening screenshots folder:', screenshotsDir)
    })

    // Register global shortcut Ctrl+Shift+S to toggle screenshot capture
    const captureShortcut = globalShortcut.register('CommandOrControl+Shift+S', () => {
        if (screenshotInterval) {
            // STOP
            console.log('Stopping capture via shortcut')
            clearInterval(screenshotInterval)
            screenshotInterval = null
            selectedWindowId = null
            mainWindow.webContents.send('screenshot-status', { running: false, count: screenshotCount })
        } else {
            // START (Defaults to full screen if no window selected)
            console.log('Starting capture via shortcut')
            captureScreenshot()
            screenshotInterval = setInterval(captureScreenshot, 1000)
            mainWindow.webContents.send('screenshot-status', { running: true, count: screenshotCount })
        }
    })

    if (!captureShortcut) {
        console.log('Toggle capture shortcut registration failed')
    }

    // Register global shortcut Ctrl+Shift+X to toggle window visibility
    const ret = globalShortcut.register('CommandOrControl+Shift+X', () => {
        if (mainWindow.isVisible()) {
            mainWindow.hide()
            console.log('Window hidden via shortcut')
        } else {
            mainWindow.show()
            console.log('Window shown via shortcut')
        }
    })

    if (!ret) {
        console.log('Global shortcut registration failed')
    }

    console.log('Shortcut Ctrl+Shift+X registered:', globalShortcut.isRegistered('CommandOrControl+Shift+X'))

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})

app.on('will-quit', () => {
    // Unregister all shortcuts
    globalShortcut.unregisterAll()
})

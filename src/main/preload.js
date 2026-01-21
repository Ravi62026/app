import { contextBridge, ipcRenderer } from 'electron'

if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('electron', {
            windowControls: {
                minimize: () => ipcRenderer.send('window-minimize'),
                close: () => ipcRenderer.send('window-close')
            },
            screenshot: {
                getWindows: () => ipcRenderer.invoke('screenshot-get-windows'),
                start: (windowId) => ipcRenderer.send('screenshot-start', windowId),
                stop: () => ipcRenderer.send('screenshot-stop'),
                openFolder: () => ipcRenderer.send('screenshot-open-folder'),
                onStatus: (callback) => ipcRenderer.on('screenshot-status', (_, status) => callback(status)),
                onAnalysis: (callback) => ipcRenderer.on('screenshot-analysis', (_, data) => callback(data))
            }
        })
    } catch (error) {
        console.error(error)
    }
} else {
    // window.electron = electronAPI
}

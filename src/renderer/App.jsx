import { useState, useEffect } from 'react'

function App() {
    const [isCapturing, setIsCapturing] = useState(false)
    const [screenshotCount, setScreenshotCount] = useState(0)
    const [showWindowSelector, setShowWindowSelector] = useState(false)
    const [availableWindows, setAvailableWindows] = useState([])
    const [analysisResults, setAnalysisResults] = useState([])
    const [showDashboard, setShowDashboard] = useState(false)

    useEffect(() => {
        if (window.electron?.screenshot?.onStatus) {
            window.electron.screenshot.onStatus((status) => {
                setIsCapturing(status.running)
                setScreenshotCount(status.count)
                if (status.running) {
                    setShowDashboard(true)
                }
            })
        }

        if (window.electron?.screenshot?.onAnalysis) {
            window.electron.screenshot.onAnalysis((data) => {
                console.log('Analysis received:', data)
                setAnalysisResults(prev => [data, ...prev].slice(0, 20)) // Keep last 20
            })
        }
    }, [])

    const minimizeWindow = () => {
        if (window.electron?.windowControls?.minimize) {
            window.electron.windowControls.minimize()
        }
    }

    const closeWindow = () => {
        if (window.electron?.windowControls?.close) {
            window.electron.windowControls.close()
        }
    }

    const showWindowPicker = async () => {
        const windows = await window.electron?.screenshot?.getWindows()
        if (windows && windows.length > 0) {
            setAvailableWindows(windows)
            setShowWindowSelector(true)
        }
    }

    const startCapture = (windowId) => {
        setShowWindowSelector(false)
        setShowDashboard(true)
        window.electron?.screenshot?.start(windowId)
    }

    const toggleScreenshot = () => {
        if (isCapturing) {
            window.electron?.screenshot?.stop()
        } else {
            showWindowPicker()
        }
    }

    const openFolder = () => {
        window.electron?.screenshot?.openFolder()
    }

    return (
        <div style={{
            height: '100vh',
            width: '100vw',
            display: 'flex',
            flexDirection: 'column',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            fontFamily: 'Arial, sans-serif',
            overflow: 'hidden'
        }}>
            {/* Draggable Header */}
            <div style={{
                WebkitAppRegion: 'drag',
                height: '40px',
                background: 'rgba(0, 0, 0, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 15px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
                <div style={{
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '600',
                    userSelect: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    🔥 VeilCue - Fire Detection
                    {isCapturing && (
                        <span style={{
                            fontSize: '10px',
                            background: '#f5576c',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            animation: 'pulse 1.5s ease-in-out infinite'
                        }}>
                            LIVE
                        </span>
                    )}
                </div>

                <div style={{
                    display: 'flex',
                    gap: '8px',
                    WebkitAppRegion: 'no-drag'
                }}>
                    <button
                        onClick={minimizeWindow}
                        style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: 'none',
                            color: 'white',
                            width: '30px',
                            height: '30px',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: 'bold'
                        }}
                        title="Minimize"
                    >
                        −
                    </button>

                    <button
                        onClick={closeWindow}
                        style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            border: 'none',
                            color: 'white',
                            width: '30px',
                            height: '30px',
                            borderRadius: '5px',
                            cursor: 'pointer',
                            fontSize: '16px'
                        }}
                        title="Close"
                    >
                        ✕
                    </button>
                </div>
            </div>

            {/* Main Content */}
            {!showDashboard ? (
                // Start Screen
                <div style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}>
                    <div style={{
                        textAlign: 'center',
                        padding: '40px',
                        background: 'rgba(255, 255, 255, 0.1)',
                        borderRadius: '20px',
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
                    }}>
                        <h1 style={{
                            fontSize: '48px',
                            fontWeight: 'bold',
                            color: 'white',
                            marginBottom: '20px'
                        }}>
                            🔥 Fire Detection System
                        </h1>
                        <p style={{
                            fontSize: '18px',
                            color: '#f0f0f0',
                            marginBottom: '30px'
                        }}>
                            AI-Powered Real-time Monitoring
                        </p>

                        <button
                            onClick={toggleScreenshot}
                            style={{
                                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                                border: 'none',
                                color: 'white',
                                padding: '15px 40px',
                                borderRadius: '30px',
                                fontSize: '16px',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                margin: '0 auto'
                            }}
                        >
                            <span style={{ fontSize: '20px' }}>📸</span>
                            Start Monitoring
                        </button>
                    </div>
                </div>
            ) : (
                // Dashboard
                <div style={{
                    flex: 1,
                    display: 'flex',
                    padding: '20px',
                    gap: '20px',
                    overflow: 'hidden'
                }}>
                    {/* Left Panel - Stats */}
                    <div style={{
                        width: '300px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '15px'
                    }}>
                        {/* Stats Cards */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            borderRadius: '15px',
                            padding: '20px',
                            backdropFilter: 'blur(10px)'
                        }}>
                            <div style={{ color: '#4facfe', fontSize: '12px', marginBottom: '5px' }}>
                                SCREENSHOTS CAPTURED
                            </div>
                            <div style={{ color: 'white', fontSize: '32px', fontWeight: 'bold' }}>
                                {screenshotCount}
                            </div>
                        </div>

                        <div style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            borderRadius: '15px',
                            padding: '20px',
                            backdropFilter: 'blur(10px)'
                        }}>
                            <div style={{ color: '#f5576c', fontSize: '12px', marginBottom: '5px' }}>
                                ANALYZED
                            </div>
                            <div style={{ color: 'white', fontSize: '32px', fontWeight: 'bold' }}>
                                {analysisResults.length}
                            </div>
                        </div>

                        {/* Control Buttons */}
                        <button
                            onClick={toggleScreenshot}
                            style={{
                                background: isCapturing
                                    ? 'linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)' // Hot red for stop
                                    : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                                border: 'none',
                                color: 'white',
                                padding: '18px',
                                borderRadius: '15px',
                                fontSize: '16px',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '10px',
                                boxShadow: isCapturing ? '0 0 20px rgba(255, 65, 108, 0.4)' : '0 4px 15px rgba(0, 0, 0, 0.2)',
                                transition: 'all 0.3s'
                            }}
                        >
                            <span style={{ fontSize: '20px' }}>{isCapturing ? '🛑' : '▶️'}</span>
                            {isCapturing ? 'STOP MONITORING' : 'START MONITORING'}
                        </button>

                        <div style={{
                            textAlign: 'center',
                            fontSize: '11px',
                            color: 'rgba(255, 255, 255, 0.5)',
                            marginTop: '-5px'
                        }}>
                            Hint: Press <b>Ctrl+Shift+S</b> to Toggle
                        </div>

                        <button
                            onClick={openFolder}
                            style={{
                                background: 'rgba(255, 255, 255, 0.15)',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                color: 'white',
                                padding: '12px',
                                borderRadius: '15px',
                                fontSize: '13px',
                                cursor: 'pointer'
                            }}
                        >
                            📂 Open Folder
                        </button>
                    </div>

                    {/* Right Panel - Analysis Results */}
                    <div style={{
                        flex: 1,
                        background: 'rgba(0, 0, 0, 0.3)',
                        borderRadius: '15px',
                        padding: '20px',
                        overflow: 'auto',
                        backdropFilter: 'blur(10px)'
                    }}>
                        <h2 style={{
                            color: 'white',
                            fontSize: '20px',
                            marginBottom: '20px',
                            borderBottom: '2px solid rgba(255, 255, 255, 0.2)',
                            paddingBottom: '10px'
                        }}>
                            🔍 Detection Results
                        </h2>

                        {analysisResults.length === 0 ? (
                            <div style={{
                                textAlign: 'center',
                                color: 'rgba(255, 255, 255, 0.5)',
                                marginTop: '50px'
                            }}>
                                <div style={{ fontSize: '48px', marginBottom: '10px' }}>⏳</div>
                                <div>Waiting for analysis results...</div>
                            </div>
                        ) : (
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                                gap: '15px'
                            }}>
                                {analysisResults.map((item, index) => (
                                    <div key={index} style={{
                                        background: 'rgba(255, 255, 255, 0.05)',
                                        borderRadius: '12px',
                                        padding: '15px',
                                        border: '1px solid rgba(255, 255, 255, 0.1)',
                                        transition: 'all 0.3s',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px'
                                    }}>
                                        <div style={{
                                            fontSize: '11px',
                                            color: '#4facfe',
                                            fontWeight: 'bold',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {item.filename}
                                        </div>

                                        {/* Show Visualization Image */}
                                        {item.visualizationPath && (
                                            <div style={{
                                                width: '100%',
                                                borderRadius: '8px',
                                                overflow: 'hidden',
                                                border: '2px solid #f5576c',
                                                boxShadow: '0 4px 15px rgba(245, 87, 108, 0.2)'
                                            }}>
                                                <img
                                                    src={item.visualizationPath}
                                                    alt="Fire Detection Analysis"
                                                    style={{ width: '100%', display: 'block' }}
                                                    onError={(e) => {
                                                        console.error('Image load error for:', item.filename)
                                                        e.target.style.display = 'none'
                                                    }}
                                                />
                                            </div>
                                        )}

                                        <div style={{
                                            background: 'rgba(0, 0, 0, 0.3)',
                                            borderRadius: '8px',
                                            padding: '8px',
                                        }}>
                                            <div style={{ color: '#aaa', fontSize: '9px', marginBottom: '4px' }}>JSON DATA:</div>
                                            <pre style={{
                                                margin: 0,
                                                fontSize: '9px',
                                                color: '#888',
                                                maxHeight: '80px',
                                                overflow: 'auto',
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-word'
                                            }}>
                                                {JSON.stringify(item.result?.outputs?.[0]?.predictions || item.result, null, 2)}
                                            </pre>
                                        </div>

                                        <div style={{
                                            fontSize: '10px',
                                            color: 'rgba(255, 255, 255, 0.3)',
                                            textAlign: 'right'
                                        }}>
                                            Analysis #{analysisResults.length - index}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Window Selector Modal */}
            {showWindowSelector && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.8)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    backdropFilter: 'blur(5px)'
                }}>
                    <div style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        borderRadius: '20px',
                        padding: '30px',
                        maxWidth: '800px',
                        maxHeight: '80vh',
                        overflow: 'auto',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)'
                    }}>
                        <h2 style={{
                            color: 'white',
                            marginBottom: '20px',
                            textAlign: 'center',
                            fontSize: '24px'
                        }}>
                            Select Window to Monitor
                        </h2>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '15px',
                            marginBottom: '20px'
                        }}>
                            {availableWindows.map((window) => (
                                <div
                                    key={window.id}
                                    onClick={() => startCapture(window.id)}
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.1)',
                                        borderRadius: '10px',
                                        padding: '15px',
                                        cursor: 'pointer',
                                        transition: 'all 0.3s',
                                        border: '2px solid transparent'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'
                                        e.currentTarget.style.transform = 'scale(1.05)'
                                        e.currentTarget.style.borderColor = '#4facfe'
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'
                                        e.currentTarget.style.transform = 'scale(1)'
                                        e.currentTarget.style.borderColor = 'transparent'
                                    }}
                                >
                                    <img
                                        src={window.thumbnail}
                                        alt={window.name}
                                        style={{
                                            width: '100%',
                                            height: '120px',
                                            objectFit: 'cover',
                                            borderRadius: '5px',
                                            marginBottom: '10px'
                                        }}
                                    />
                                    <p style={{
                                        color: 'white',
                                        fontSize: '12px',
                                        textAlign: 'center',
                                        margin: 0,
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap'
                                    }}>
                                        {window.name}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowWindowSelector(false)}
                            style={{
                                background: 'rgba(255, 255, 255, 0.2)',
                                border: 'none',
                                color: 'white',
                                padding: '10px 30px',
                                borderRadius: '20px',
                                cursor: 'pointer',
                                display: 'block',
                                margin: '0 auto',
                                fontSize: '14px'
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes pulse {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.3; }
                }
            `}</style>
        </div>
    )
}

export default App

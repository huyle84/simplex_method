import { useState } from 'react'
import TheoryModule from './components/TheoryModule'
import SimplexVisualizer from './components/SimplexVisualizer'

function App() {
  const [activeTab, setActiveTab] = useState('theory')

  return (
    <div className="app-container">
      <header className="header">
        <h1>Phương pháp Đơn hình</h1>
        <p>Học thuật toán Quy hoạch Tuyến tính một cách trực quan</p>
      </header>

      <div className="tabs">
        <button 
          className={`tab-btn ${activeTab === 'theory' ? 'active' : ''}`}
          onClick={() => setActiveTab('theory')}
        >
          Lý thuyết & Ví dụ
        </button>
        <button 
          className={`tab-btn ${activeTab === 'visualizer' ? 'active' : ''}`}
          onClick={() => setActiveTab('visualizer')}
        >
          Công cụ Giải trực quan
        </button>
      </div>

      <main>
        {activeTab === 'theory' ? <TheoryModule /> : <SimplexVisualizer />}
      </main>
    </div>
  )
}

export default App

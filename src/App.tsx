import TimesheetSystem from './TimesheetSystem'

function App() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f8f9fa',
      padding: '2rem',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        <TimesheetSystem />
      </div>
    </div>
  )
}

export default App

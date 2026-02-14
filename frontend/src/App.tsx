import { Routes, Route } from 'react-router-dom'
import UploadPage from './pages/UploadPage'
import FilePage from './pages/FilePage'
import Layout from './components/Layout'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/f/:fileId" element={<FilePage />} />
      </Routes>
    </Layout>
  )
}

export default App

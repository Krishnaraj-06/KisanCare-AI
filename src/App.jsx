import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { TranslationProvider } from './context/TranslationContext'
import Homepage from './pages/Homepage'
import Login from './pages/Login'
import Register from './pages/Register'
import ModernDashboard from './pages/ModernDashboard'
import Profile from './pages/Profile'
import Weather from './pages/Weather'
import CropHealth from './pages/CropHealth'
import FarmTracker from './pages/FarmTracker'
import MandiPrices from './pages/MandiPrices'
import ProtectedRoute from './components/ProtectedRoute'
import './App.css'

function App() {
  return (
    <TranslationProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Homepage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <ModernDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/weather"
              element={
                <ProtectedRoute>
                  <Weather />
                </ProtectedRoute>
              }
            />
            <Route
              path="/crop-health"
              element={
                <ProtectedRoute>
                  <CropHealth />
                </ProtectedRoute>
              }
            />
            <Route
              path="/farm-tracker"
              element={
                <ProtectedRoute>
                  <FarmTracker />
                </ProtectedRoute>
              }
            />
            <Route
              path="/mandi"
              element={
                <ProtectedRoute>
                  <MandiPrices />
                </ProtectedRoute>
              }
            />
          </Routes>
        </Router>
      </AuthProvider>
    </TranslationProvider>
  )
}

export default App
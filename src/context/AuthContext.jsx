import React, { createContext, useContext, useState, useEffect } from 'react'
import { readJSON, writeJSON } from '../engine/storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJSON('currentUser', null))
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate loading check
    setIsLoading(false)
  }, [])

  const login = (email, password) => {
    // Simple demo: check if user exists in localStorage
    const users = readJSON('users', [])
    const foundUser = users.find(
      (u) => u.email === email && u.password === password
    )

    if (foundUser) {
      const { password: _, ...userWithoutPassword } = foundUser
      setUser(userWithoutPassword)
      writeJSON('currentUser', userWithoutPassword)
      return { success: true, user: userWithoutPassword }
    }

    return { success: false, error: 'Invalid email or password' }
  }

  const register = (userData) => {
    const users = readJSON('users', [])
    
    // Check if email already exists
    if (users.some((u) => u.email === userData.email)) {
      return { success: false, error: 'Email already registered' }
    }

    const newUser = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    }

    users.push(newUser)
    writeJSON('users', users)

    const { password: _, ...userWithoutPassword } = newUser
    setUser(userWithoutPassword)
    writeJSON('currentUser', userWithoutPassword)

    return { success: true, user: userWithoutPassword }
  }

  const logout = () => {
    setUser(null)
    writeJSON('currentUser', null)
  }

  const updateProfile = (updates) => {
    if (!user) return { success: false, error: 'Not authenticated' }

    const users = readJSON('users', [])
    const userIndex = users.findIndex((u) => u.id === user.id)

    if (userIndex === -1) return { success: false, error: 'User not found' }

    const updatedUser = { ...users[userIndex], ...updates }
    users[userIndex] = updatedUser
    writeJSON('users', users)

    const { password: _, ...userWithoutPassword } = updatedUser
    setUser(userWithoutPassword)
    writeJSON('currentUser', userWithoutPassword)

    return { success: true, user: userWithoutPassword }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

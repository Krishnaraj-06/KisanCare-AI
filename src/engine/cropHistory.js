// Generate crop history and trends
import { getCropProfile } from './cropProfiles'

export function generateCropHistory(cropId, months = 6) {
  const crop = getCropProfile(cropId)
  const history = []

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date()
    date.setMonth(date.getMonth() - i)
    
    // Simulate monthly variations
    const variation = 0.85 + (Math.random() * 0.3) // 0.85 to 1.15
    const yieldValue = (crop.baseYield * variation).toFixed(1)
    
    history.push({
      month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      yield: parseFloat(yieldValue),
      health: Math.round(70 + Math.random() * 25),
      waterUsed: Math.round(500 + Math.random() * 200),
      cost: Math.round(10000 + Math.random() * 5000),
    })
  }

  return history
}
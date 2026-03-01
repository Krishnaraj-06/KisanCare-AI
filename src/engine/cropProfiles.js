// Crop profiles with distinct characteristics for realistic variability

export const CROP_PROFILES = {
  wheat: {
    id: 'wheat',
    name: 'Wheat',
    icon: '🌾',
    baseYield: 4.2, // tons/hectare
    waterRequirement: 'medium', // low|medium|high
    growthRate: 0.85,
    idealTemp: { min: 12, max: 26 },
    idealHumidity: { min: 50, max: 70 },
    riskFactors: ['frost', 'excessive_rain'],
    season: 'rabi',
    growthStage: 'vegetative', // vegetative|flowering|maturity
    daysToHarvest: 120,
    fertilizerNeeds: { nitrogen: 'high', phosphorus: 'medium', potassium: 'medium' },
    pestSusceptibility: 0.3, // 0-1 scale
    diseaseResistance: 0.7,
  },
  rice: {
    id: 'rice',
    name: 'Rice',
    icon: '🌾',
    baseYield: 4.8,
    waterRequirement: 'high',
    growthRate: 0.9,
    idealTemp: { min: 20, max: 35 },
    idealHumidity: { min: 70, max: 90 },
    riskFactors: ['drought', 'pest_outbreak'],
    season: 'kharif',
    growthStage: 'flowering',
    daysToHarvest: 150,
    fertilizerNeeds: { nitrogen: 'high', phosphorus: 'high', potassium: 'medium' },
    pestSusceptibility: 0.5,
    diseaseResistance: 0.6,
  },
  cotton: {
    id: 'cotton',
    name: 'Cotton',
    icon: '🌿',
    baseYield: 2.2,
    waterRequirement: 'medium',
    growthRate: 0.75,
    idealTemp: { min: 21, max: 37 },
    idealHumidity: { min: 50, max: 70 },
    riskFactors: ['pest_outbreak', 'boll_rot'],
    season: 'kharif',
    growthStage: 'vegetative',
    daysToHarvest: 180,
    fertilizerNeeds: { nitrogen: 'medium', phosphorus: 'high', potassium: 'high' },
    pestSusceptibility: 0.7,
    diseaseResistance: 0.5,
  },
  sugarcane: {
    id: 'sugarcane',
    name: 'Sugarcane',
    icon: '🌾',
    baseYield: 75, // tons/hectare (sugarcane is high-volume)
    waterRequirement: 'high',
    growthRate: 0.8,
    idealTemp: { min: 20, max: 38 },
    idealHumidity: { min: 60, max: 80 },
    riskFactors: ['drought', 'red_rot'],
    season: 'kharif',
    growthStage: 'vegetative',
    daysToHarvest: 365,
    fertilizerNeeds: { nitrogen: 'high', phosphorus: 'medium', potassium: 'high' },
    pestSusceptibility: 0.4,
    diseaseResistance: 0.6,
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    icon: '🍅',
    baseYield: 25,
    waterRequirement: 'medium',
    growthRate: 0.88,
    idealTemp: { min: 15, max: 30 },
    idealHumidity: { min: 50, max: 70 },
    riskFactors: ['blight', 'pest_outbreak', 'heat_stress'],
    season: 'rabi',
    growthStage: 'flowering',
    daysToHarvest: 90,
    fertilizerNeeds: { nitrogen: 'medium', phosphorus: 'high', potassium: 'high' },
    pestSusceptibility: 0.6,
    diseaseResistance: 0.5,
  },
}

export function getCropProfile(cropId) {
  return CROP_PROFILES[cropId] || CROP_PROFILES.wheat
}

// Calculate dynamic metrics based on crop profile and conditions
export function calculateCropMetrics(cropId, weather = null, soilCondition = 'normal') {
  const crop = getCropProfile(cropId)
  
  // Base values from crop profile
  let yieldMultiplier = 1.0
  let waterEfficiency = 75
  let growthScore = 80
  let soilScore = 75
  let waterScore = 70
  let nutrientsScore = 78

  // Weather impact
  if (weather) {
    const { temperature, humidity, condition } = weather
    
    // Temperature stress
    if (temperature < crop.idealTemp.min) {
      const stress = (crop.idealTemp.min - temperature) * 2
      growthScore -= stress
      yieldMultiplier -= stress * 0.01
    } else if (temperature > crop.idealTemp.max) {
      const stress = (temperature - crop.idealTemp.max) * 2.5
      growthScore -= stress
      yieldMultiplier -= stress * 0.01
    }

    // Humidity impact
    if (humidity < crop.idealHumidity.min) {
      waterScore -= (crop.idealHumidity.min - humidity) * 0.5
    } else if (humidity > crop.idealHumidity.max) {
      growthScore -= (humidity - crop.idealHumidity.max) * 0.3
    }

    // Condition impact
    if (condition === 'Rain' && crop.waterRequirement === 'high') {
      waterScore += 10
    } else if (condition === 'Rain' && crop.waterRequirement === 'low') {
      growthScore -= 5
    }
  }

  // Soil condition impact
  if (soilCondition === 'good') {
    soilScore += 10
    nutrientsScore += 8
    yieldMultiplier += 0.1
  } else if (soilCondition === 'poor') {
    soilScore -= 15
    nutrientsScore -= 12
    yieldMultiplier -= 0.15
  }

  // Crop-specific adjustments
  if (crop.waterRequirement === 'high') {
    waterEfficiency = Math.max(65, waterEfficiency - 5)
  } else if (crop.waterRequirement === 'low') {
    waterEfficiency = Math.min(95, waterEfficiency + 8)
  }

  // Clamp values
  growthScore = Math.max(35, Math.min(98, growthScore))
  soilScore = Math.max(40, Math.min(95, soilScore))
  waterScore = Math.max(45, Math.min(95, waterScore))
  nutrientsScore = Math.max(50, Math.min(92, nutrientsScore))
  yieldMultiplier = Math.max(0.5, Math.min(1.3, yieldMultiplier))

  const overallHealth = Math.round(
    (growthScore * 0.35 + soilScore * 0.25 + waterScore * 0.25 + nutrientsScore * 0.15)
  )

  const expectedYield = crop.baseYield * yieldMultiplier
  const costSavings = Math.round(
    (waterEfficiency - 70) * 600 + (nutrientsScore - 70) * 300 + (overallHealth - 70) * 200
  )

  return {
    overallHealth,
    growth: Math.round(growthScore),
    soil: Math.round(soilScore),
    water: Math.round(waterScore),
    nutrients: Math.round(nutrientsScore),
    expectedYield: crop.id === 'cotton' ? expectedYield.toFixed(2) : expectedYield.toFixed(1),
    yieldUnit: crop.id === 'sugarcane' ? 'tons/hectare' : crop.id === 'tomato' ? 'tons/hectare' : 'tons/hectare',
    waterEfficiency: Math.round(waterEfficiency),
    costSavings: Math.max(2000, Math.min(25000, costSavings)),
    yieldChange: Math.round((yieldMultiplier - 1) * 100),
    waterChange: Math.round((waterEfficiency - 75) / 2),
    costChange: Math.round((costSavings - 10000) / 1200),
  }
}

// Generate crop-specific alerts
export function generateCropAlerts(cropId, weather, metrics) {
  const crop = getCropProfile(cropId)
  const alerts = []

  if (weather) {
    const { temperature, humidity, condition } = weather

    // Temperature alerts
    if (temperature < crop.idealTemp.min) {
      alerts.push({
        id: `temp-low-${Date.now()}`,
        type: 'warning',
        title: 'Low Temperature Alert',
        message: `Temperature (${temperature}°C) is below ideal range for ${crop.name}. Consider protective measures.`,
        time: 'just now',
        action: 'View Details',
      })
    } else if (temperature > crop.idealTemp.max) {
      alerts.push({
        id: `temp-high-${Date.now()}`,
        type: 'warning',
        title: 'Heat Stress Warning',
        message: `High temperature (${temperature}°C) may stress ${crop.name} crops. Increase irrigation frequency.`,
        time: 'just now',
        action: 'Mitigation Steps',
      })
    }

    // Humidity alerts
    if (humidity > crop.idealHumidity.max && crop.pestSusceptibility > 0.5) {
      alerts.push({
        id: `pest-risk-${Date.now()}`,
        type: 'warning',
        title: 'Pest Risk Elevated',
        message: `High humidity (${humidity}%) increases pest risk for ${crop.name}. Schedule preventive spray.`,
        time: 'just now',
        action: 'Pest Control',
      })
    }

    // Weather condition alerts
    if (condition === 'Rain' && crop.waterRequirement === 'low') {
      alerts.push({
        id: `water-excess-${Date.now()}`,
        type: 'info',
        title: 'Excess Water Warning',
        message: `${crop.name} may be overwatered. Ensure proper drainage.`,
        time: 'just now',
        action: 'Drainage Check',
      })
    }
  }

  // Health-based alerts
  if (metrics.overallHealth < 60) {
    alerts.push({
      id: `health-critical-${Date.now()}`,
      type: 'warning',
      title: 'Crop Health Critical',
      message: `${crop.name} health is below optimal. Review all management practices.`,
      time: 'just now',
      action: 'Health Review',
    })
  } else if (metrics.overallHealth >= 85) {
    alerts.push({
      id: `health-excellent-${Date.now()}`,
      type: 'success',
      title: 'Excellent Crop Health',
      message: `${crop.name} is performing well. Maintain current practices.`,
      time: 'just now',
      action: 'Continue',
    })
  }

  return alerts
}

// Generate crop-specific recommendations
export function generateCropRecommendations(cropId, weather, metrics) {
  const crop = getCropProfile(cropId)
  const recommendations = []

  // Irrigation recommendations
  if (crop.waterRequirement === 'high' && metrics.water < 75) {
    recommendations.push({
      id: `irr-${cropId}-${Date.now()}`,
      category: 'Irrigation',
      title: 'Increase Irrigation Frequency',
      description: `${crop.name} requires high water. Current water level is ${metrics.water}%. Schedule additional irrigation sessions.`,
      priority: 'high',
    })
  } else if (crop.waterRequirement === 'low' && metrics.water > 80) {
    recommendations.push({
      id: `irr-${cropId}-${Date.now()}`,
      category: 'Irrigation',
      title: 'Reduce Water Application',
      description: `${crop.name} prefers moderate water. Current level is high. Adjust irrigation schedule.`,
      priority: 'medium',
    })
  }

  // Fertilizer recommendations based on crop needs
  if (crop.fertilizerNeeds.nitrogen === 'high' && metrics.nutrients < 80) {
    recommendations.push({
      id: `fert-${cropId}-${Date.now()}`,
      category: 'Fertilizer',
      title: 'Nitrogen Boost Required',
      description: `${crop.name} has high nitrogen needs. Apply urea or ammonium-based fertilizer to improve nutrient levels.`,
      priority: 'high',
    })
  }

  // Growth stage recommendations
  if (crop.growthStage === 'flowering') {
    recommendations.push({
      id: `stage-${cropId}-${Date.now()}`,
      category: 'Growth Management',
      title: 'Flowering Stage Care',
      description: `${crop.name} is in flowering stage. Avoid stress, maintain optimal water and nutrients for best yield.`,
      priority: 'high',
    })
  }

  // Pest control recommendations
  if (crop.pestSusceptibility > 0.6) {
    recommendations.push({
      id: `pest-${cropId}-${Date.now()}`,
      category: 'Pest Control',
      title: 'Preventive Pest Management',
      description: `${crop.name} is susceptible to pests. Schedule regular scouting and preventive sprays.`,
      priority: 'medium',
    })
  }

  // Harvest planning
  if (crop.daysToHarvest <= 30) {
    recommendations.push({
      id: `harvest-${cropId}-${Date.now()}`,
      category: 'Harvest',
      title: 'Harvest Preparation',
      description: `${crop.name} will be ready for harvest in approximately ${crop.daysToHarvest} days. Prepare equipment and storage.`,
      priority: 'low',
    })
  }

  return recommendations
}

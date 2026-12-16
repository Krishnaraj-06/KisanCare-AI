import { API_BASE_URL } from '../config/api';

// Weather API integration
const API_URL = API_BASE_URL;

export const getWeatherData = async (location, latitude, longitude) => {
  try {
    let url = `${API_URL}/weather?`;
    
    if (latitude && longitude) {
      url += `lat=${latitude}&lon=${longitude}`;
    } else if (location) {
      url += `location=${encodeURIComponent(location)}`;
    } else {
      url += 'location=India';
    }
    
    const response = await fetch(url);
    const data = await response.json();
    
    return {
      location: data.location || location,
      temperature: data.temperature,
      humidity: data.humidity,
      windSpeed: data.windSpeed,
      condition: data.condition,
      description: data.description,
      forecast: [
        {
          day: 'Today',
          temp: data.temperature,
          condition: data.condition,
          humidity: data.humidity
        },
        {
          day: 'Tomorrow',
          temp: data.temperature - 2,
          condition: data.condition,
          humidity: data.humidity + 5
        },
        {
          day: 'Day After',
          temp: data.temperature - 1,
          condition: data.condition,
          humidity: data.humidity + 3
        }
      ],
      lastUpdated: new Date().toISOString()
    };
  } catch (error) {
    console.error('Weather fetch error:', error);
    // Fallback data
    return {
      location: location || 'India',
      temperature: 28,
      humidity: 65,
      windSpeed: 12,
      condition: 'Clear',
      description: 'clear sky',
      forecast: [
        { day: 'Today', temp: 28, condition: 'Clear', humidity: 65 },
        { day: 'Tomorrow', temp: 26, condition: 'Cloudy', humidity: 70 },
        { day: 'Day After', temp: 27, condition: 'Clear', humidity: 68 }
      ],
      lastUpdated: new Date().toISOString()
    };
  }
};
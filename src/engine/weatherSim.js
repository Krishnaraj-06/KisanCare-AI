// Weather Simulation Engine
export const getWeatherData = async (location) => {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const conditions = ['വെയിൽ', 'മേഘം', 'മഴ', 'കാറ്റ്'];
  const currentCondition = conditions[Math.floor(Math.random() * conditions.length)];
  
  const weatherData = {
    location: location,
    temperature: Math.floor(Math.random() * 10) + 25, // 25-35°C
    humidity: Math.floor(Math.random() * 30) + 60, // 60-90%
    windSpeed: Math.floor(Math.random() * 15) + 5, // 5-20 km/h
    condition: currentCondition,
    forecast: [
      {
        day: 'ഇന്ന്',
        temp: Math.floor(Math.random() * 8) + 26,
        condition: currentCondition,
        humidity: Math.floor(Math.random() * 20) + 65
      },
      {
        day: 'നാളെ',
        temp: Math.floor(Math.random() * 8) + 24,
        condition: conditions[Math.floor(Math.random() * conditions.length)],
        humidity: Math.floor(Math.random() * 20) + 60
      },
      {
        day: 'മറ്റന്നാൾ',
        temp: Math.floor(Math.random() * 8) + 23,
        condition: conditions[Math.floor(Math.random() * conditions.length)],
        humidity: Math.floor(Math.random() * 20) + 70
      }
    ],
    lastUpdated: new Date().toISOString()
  };
  
  return weatherData;
};
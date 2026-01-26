// Advisory Engine for KisanCare AI
export const getAdvisoryData = async (crop, location) => {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const advisoryData = {
    cropHealth: {
      score: Math.floor(Math.random() * 20) + 80, // 80-100
      status: 'good',
      lastUpdated: new Date().toISOString()
    },
    expectedYield: (Math.random() * 2 + 2).toFixed(1), // 2-4 tons
    waterEfficiency: Math.floor(Math.random() * 15) + 80, // 80-95%
    costSavings: Math.floor(Math.random() * 10000) + 10000, // 10k-20k
    alerts: [
      {
        id: 1,
        type: 'warning',
        title: 'കീടനാശിനി സ്പ്രേ ആവശ്യം',
        message: 'ഇലകളിൽ കീടങ്ങളുടെ ലക്ഷണങ്ങൾ കാണുന്നു',
        time: '2 മണിക്കൂർ മുമ്പ്',
        action: 'കാണുക'
      },
      {
        id: 2,
        type: 'info',
        title: 'ജലസേചന സമയം',
        message: 'അടുത്ത ജലസേചനം നാളെ രാവിലെ',
        time: '5 മണിക്കൂർ മുമ്പ്',
        action: 'കാണുക'
      }
    ]
  };
  
  return advisoryData;
};

export const generateRecommendations = (weatherData, advisoryData, selectedCrop) => {
  const recommendations = [
    {
      id: 1,
      category: 'ജലസേചനം',
      title: 'രാവിലെ ജലസേചനം നടത്തുക',
      description: 'കാലാവസ്ഥ അനുസരിച്ച് രാവിലെ 6-8 മണിക്ക് ജലസേചനം നടത്തുക',
      priority: 'high',
      action: 'ഇപ്പോൾ ചെയ്യുക'
    },
    {
      id: 2,
      category: 'വളം',
      title: 'യൂറിയ വളം പ്രയോഗിക്കുക',
      description: 'വളർച്ചാ ഘട്ടത്തിനനുസരിച്ച് യൂറിയ വളം പ്രയോഗിക്കുക',
      priority: 'medium',
      action: 'ഈ ആഴ്ച'
    },
    {
      id: 3,
      category: 'കീടനിയന്ത്രണം',
      title: 'ഇലകൾ പരിശോധിക്കുക',
      description: 'കീടങ്ങളുടെയും രോഗങ്ങളുടെയും ലക്ഷണങ്ങൾക്കായി ഇലകൾ പരിശോധിക്കുക',
      priority: 'low',
      action: 'ദിവസേന'
    }
  ];
  
  return recommendations;
};
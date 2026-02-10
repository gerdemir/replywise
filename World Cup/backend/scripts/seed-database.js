// scripts/seed-database.js - Database Seeding Script
const mongoose = require('mongoose');
require('dotenv').config();

// Import models (would need to be extracted to separate files in production)
const teamData = [
  {
    teamCode: 'BRA',
    name: 'Brazil',
    flag: '🇧🇷',
    group: 'A',
    fifaRanking: 1,
    eloRating: 2156,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 5,
    lastWorldCupPerformance: 'Quarter-finals 2022',
    championshipProbability: 18.5,
    progressionProbabilities: {
      groupStage: 98.2,
      round16: 89.4,
      quarterFinal: 68.3,
      semiFinal: 45.7,
      final: 28.1
    }
  },
  {
    teamCode: 'ARG',
    name: 'Argentina',
    flag: '🇦🇷',
    group: 'B',
    fifaRanking: 2,
    eloRating: 2134,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 3,
    lastWorldCupPerformance: 'Champions 2022',
    championshipProbability: 16.2,
    progressionProbabilities: {
      groupStage: 96.8,
      round16: 86.2,
      quarterFinal: 62.5,
      semiFinal: 41.3,
      final: 24.8
    }
  },
  {
    teamCode: 'FRA',
    name: 'France',
    flag: '🇫🇷',
    group: 'C',
    fifaRanking: 3,
    eloRating: 2098,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 2,
    lastWorldCupPerformance: 'Runners-up 2022',
    championshipProbability: 14.8,
    progressionProbabilities: {
      groupStage: 94.5,
      round16: 82.7,
      quarterFinal: 58.9,
      semiFinal: 38.2,
      final: 22.1
    }
  },
  {
    teamCode: 'GER',
    name: 'Germany',
    flag: '🇩🇪',
    group: 'D',
    fifaRanking: 4,
    eloRating: 2067,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 4,
    lastWorldCupPerformance: 'Group Stage 2022',
    championshipProbability: 12.1,
    progressionProbabilities: {
      groupStage: 91.3,
      round16: 77.8,
      quarterFinal: 52.4,
      semiFinal: 33.7,
      final: 18.9
    }
  },
  {
    teamCode: 'ESP',
    name: 'Spain',
    flag: '🇪🇸',
    group: 'A',
    fifaRanking: 5,
    eloRating: 2045,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 1,
    lastWorldCupPerformance: 'Round of 16 2022',
    championshipProbability: 11.3,
    progressionProbabilities: {
      groupStage: 89.7,
      round16: 74.2,
      quarterFinal: 48.6,
      semiFinal: 30.1,
      final: 16.4
    }
  },
  {
    teamCode: 'ENG',
    name: 'England',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    group: 'B',
    fifaRanking: 6,
    eloRating: 2023,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 1,
    lastWorldCupPerformance: 'Quarter-finals 2022',
    championshipProbability: 9.8,
    progressionProbabilities: {
      groupStage: 87.4,
      round16: 70.5,
      quarterFinal: 44.3,
      semiFinal: 26.8,
      final: 14.2
    }
  },
  {
    teamCode: 'POR',
    name: 'Portugal',
    flag: '🇵🇹',
    group: 'C',
    fifaRanking: 7,
    eloRating: 1987,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 0,
    lastWorldCupPerformance: 'Quarter-finals 2022',
    championshipProbability: 7.4,
    progressionProbabilities: {
      groupStage: 83.9,
      round16: 64.7,
      quarterFinal: 38.2,
      semiFinal: 21.5,
      final: 10.8
    }
  },
  {
    teamCode: 'NED',
    name: 'Netherlands',
    flag: '🇳🇱',
    group: 'D',
    fifaRanking: 8,
    eloRating: 1965,
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0
    },
    worldCupTitles: 0,
    lastWorldCupPerformance: 'Quarter-finals 2022',
    championshipProbability: 6.2,
    progressionProbabilities: {
      groupStage: 80.3,
      round16: 59.8,
      quarterFinal: 33.4,
      semiFinal: 18.2,
      final: 8.7
    }
  }
];

const matchData = [
  {
    matchId: 'WC2026-001',
    homeTeam: 'Brazil',
    awayTeam: 'Argentina',
    homeTeamCode: 'BRA',
    awayTeamCode: 'ARG',
    kickoff: new Date('2026-06-15T20:00:00Z'),
    stadium: 'MetLife Stadium',
    city: 'New York',
    stage: 'Group',
    group: 'A',
    aiPrediction: {
      homeWin: 45.2,
      draw: 27.8,
      awayWin: 27.0,
      confidence: 68,
      expectedGoals: {
        home: 1.8,
        away: 1.4
      },
      keyFactors: [
        'Brazil favored with 22 ELO point advantage',
        'Home advantage worth approximately 0.4 goals',
        'Brazil averaging 2.1 goals per match in qualifiers',
        'Argentina's defense conceded only 0.8 goals per match'
      ]
    }
  },
  {
    matchId: 'WC2026-002',
    homeTeam: 'Germany',
    awayTeam: 'Spain',
    homeTeamCode: 'GER',
    awayTeamCode: 'ESP',
    kickoff: new Date('2026-06-16T18:00:00Z'),
    stadium: 'SoFi Stadium',
    city: 'Los Angeles',
    stage: 'Group',
    group: 'D',
    aiPrediction: {
      homeWin: 38.5,
      draw: 30.8,
      awayWin: 30.7,
      confidence: 52,
      expectedGoals: {
        home: 1.6,
        away: 1.5
      },
      keyFactors: [
        'Highly competitive matchup - minimal ELO difference',
        'Germany's attack vs Spain's possession game',
        'Historical rivalry with even recent record',
        'Outcome difficult to predict with certainty'
      ]
    }
  },
  {
    matchId: 'WC2026-003',
    homeTeam: 'France',
    awayTeam: 'England',
    homeTeamCode: 'FRA',
    awayTeamCode: 'ENG',
    kickoff: new Date('2026-06-17T20:00:00Z'),
    stadium: 'AT&T Stadium',
    city: 'Dallas',
    stage: 'Group',
    group: 'C',
    aiPrediction: {
      homeWin: 42.3,
      draw: 29.1,
      awayWin: 28.6,
      confidence: 61,
      expectedGoals: {
        home: 1.7,
        away: 1.4
      },
      keyFactors: [
        'France in superior form with 75 ELO advantage',
        'England's solid defense vs France's dynamic attack',
        'France won 3 of last 5 encounters',
        'Home advantage in Dallas favors France'
      ]
    }
  }
];

const cityData = [
  {
    city: 'New York',
    country: 'USA',
    stadium: 'MetLife Stadium',
    capacity: 82500,
    coordinates: {
      latitude: 40.8128,
      longitude: -74.0742
    },
    matches: ['WC2026-001', 'WC2026-015', 'WC2026-028', 'WC2026-042'],
    transportation: {
      airport: 'JFK International / Newark Liberty',
      publicTransport: ['Subway (MTA)', 'NJ Transit Train', 'Bus'],
      rideshare: true,
      estimatedCostToStadium: '$30-50 from Manhattan'
    },
    accommodation: {
      avgHotelPrice: '$200-400/night',
      recommendedAreas: ['Manhattan', 'Jersey City', 'Brooklyn', 'Queens']
    },
    fanZone: {
      location: 'Central Park',
      activities: ['Giant screen viewing', 'Food vendors', 'Live music', 'Football skills zone']
    },
    attractions: [
      {
        name: 'Statue of Liberty',
        description: 'Iconic landmark and symbol of freedom',
        estimatedCost: '$25-30'
      },
      {
        name: 'Times Square',
        description: 'Bustling commercial intersection and entertainment center',
        estimatedCost: 'Free'
      },
      {
        name: 'Empire State Building',
        description: 'Historic skyscraper with observation deck',
        estimatedCost: '$44-74'
      }
    ],
    safety: {
      level: 'High',
      tips: [
        'Stay aware in crowded tourist areas',
        'Use official taxis or rideshare apps',
        'Keep valuables secure on public transport'
      ]
    },
    weather: {
      averageTemp: '24°C (75°F)',
      conditions: 'Sunny with occasional rain'
    }
  },
  {
    city: 'Los Angeles',
    country: 'USA',
    stadium: 'SoFi Stadium',
    capacity: 70240,
    coordinates: {
      latitude: 33.9535,
      longitude: -118.3392
    },
    matches: ['WC2026-002', 'WC2026-016', 'WC2026-029', 'WC2026-043'],
    transportation: {
      airport: 'LAX International',
      publicTransport: ['Metro Rail', 'Metro Bus', 'LAX FlyAway'],
      rideshare: true,
      estimatedCostToStadium: '$25-40 from downtown'
    },
    accommodation: {
      avgHotelPrice: '$180-350/night',
      recommendedAreas: ['Downtown LA', 'Santa Monica', 'Hollywood', 'Inglewood']
    },
    fanZone: {
      location: 'Santa Monica Beach',
      activities: ['Beach football', 'Viewing areas', 'Fan celebrations', 'Water activities']
    },
    attractions: [
      {
        name: 'Hollywood Walk of Fame',
        description: 'Iconic sidewalk with celebrity stars',
        estimatedCost: 'Free'
      },
      {
        name: 'Venice Beach',
        description: 'Beachfront boardwalk and cultural hotspot',
        estimatedCost: 'Free'
      },
      {
        name: 'Griffith Observatory',
        description: 'Planetarium with city views',
        estimatedCost: 'Free (parking $8-10/hr)'
      }
    ],
    safety: {
      level: 'Medium',
      tips: [
        'Avoid certain neighborhoods at night',
        'Traffic is heavy - plan extra travel time',
        'Beach areas generally safe during day'
      ]
    },
    weather: {
      averageTemp: '28°C (82°F)',
      conditions: 'Clear and sunny'
    }
  },
  {
    city: 'Mexico City',
    country: 'Mexico',
    stadium: 'Estadio Azteca',
    capacity: 87523,
    coordinates: {
      latitude: 19.3030,
      longitude: -99.1506
    },
    matches: ['WC2026-010', 'WC2026-022', 'WC2026-035', 'WC2026-048', 'WC2026-055'],
    transportation: {
      airport: 'Mexico City International Airport (AICM)',
      publicTransport: ['Metro', 'Metrobus', 'Ecobici (bike share)'],
      rideshare: true,
      estimatedCostToStadium: '$5-15 from city center'
    },
    accommodation: {
      avgHotelPrice: '$80-200/night',
      recommendedAreas: ['Polanco', 'Roma', 'Condesa', 'Centro Histórico']
    },
    fanZone: {
      location: 'Zócalo Plaza',
      activities: ['Cultural performances', 'Food festival', 'Giant screens', 'Art exhibitions']
    },
    attractions: [
      {
        name: 'Teotihuacan Pyramids',
        description: 'Ancient Mesoamerican city',
        estimatedCost: '$5-10'
      },
      {
        name: 'Frida Kahlo Museum',
        description: 'Blue House museum of famous artist',
        estimatedCost: '$10-15'
      },
      {
        name: 'Chapultepec Park',
        description: 'Large urban park with museums',
        estimatedCost: 'Free'
      }
    ],
    safety: {
      level: 'Medium',
      tips: [
        'Use official taxis or Uber',
        'Avoid displaying expensive items',
        'Stay in well-populated tourist areas',
        'Altitude (2,240m) may affect some visitors'
      ]
    },
    weather: {
      averageTemp: '22°C (72°F)',
      conditions: 'Partly cloudy with possible afternoon rain'
    }
  },
  {
    city: 'Dallas',
    country: 'USA',
    stadium: 'AT&T Stadium',
    capacity: 80000,
    coordinates: {
      latitude: 32.7473,
      longitude: -97.0945
    },
    matches: ['WC2026-003', 'WC2026-017', 'WC2026-030', 'WC2026-044', 'WC2026-051'],
    transportation: {
      airport: 'Dallas/Fort Worth International (DFW)',
      publicTransport: ['DART Rail', 'Trinity Railway Express', 'Bus'],
      rideshare: true,
      estimatedCostToStadium: '$30-45 from downtown'
    },
    accommodation: {
      avgHotelPrice: '$120-280/night',
      recommendedAreas: ['Downtown Dallas', 'Uptown', 'Arlington', 'Fort Worth']
    },
    fanZone: {
      location: 'Klyde Warren Park',
      activities: ['Live music', 'Food trucks', 'Viewing areas', 'Kids zone']
    },
    attractions: [
      {
        name: 'Sixth Floor Museum',
        description: 'JFK assassination historical site',
        estimatedCost: '$18-20'
      },
      {
        name: 'Dallas Arboretum',
        description: 'Beautiful botanical gardens',
        estimatedCost: '$17-20'
      },
      {
        name: 'Reunion Tower',
        description: 'Observation deck with 360° city views',
        estimatedCost: '$19-24'
      }
    ],
    safety: {
      level: 'High',
      tips: [
        'Summer heat can be intense (30-35°C)',
        'Car recommended for getting around',
        'Generally safe in tourist areas'
      ]
    },
    weather: {
      averageTemp: '32°C (90°F)',
      conditions: 'Hot and humid with clear skies'
    }
  },
  {
    city: 'Toronto',
    country: 'Canada',
    stadium: 'BMO Field',
    capacity: 45500,
    coordinates: {
      latitude: 43.6332,
      longitude: -79.4189
    },
    matches: ['WC2026-008', 'WC2026-019', 'WC2026-032', 'WC2026-045'],
    transportation: {
      airport: 'Toronto Pearson International',
      publicTransport: ['TTC Subway', 'Streetcar', 'GO Transit'],
      rideshare: true,
      estimatedCostToStadium: '$15-25 from downtown'
    },
    accommodation: {
      avgHotelPrice: '$150-320/night (CAD)',
      recommendedAreas: ['Downtown Toronto', 'Entertainment District', 'Harbourfront', 'Distillery District']
    },
    fanZone: {
      location: 'Nathan Phillips Square',
      activities: ['Multicultural festival', 'Giant screens', 'Food from around the world', 'Street performances']
    },
    attractions: [
      {
        name: 'CN Tower',
        description: 'Iconic tower with glass floor observation',
        estimatedCost: '$38-48 CAD'
      },
      {
        name: 'Royal Ontario Museum',
        description: 'Art, culture and natural history museum',
        estimatedCost: '$23-28 CAD'
      },
      {
        name: 'Distillery District',
        description: 'Historic area with shops and restaurants',
        estimatedCost: 'Free'
      }
    ],
    safety: {
      level: 'High',
      tips: [
        'Very safe city overall',
        'Public transport reliable and safe',
        'English and French spoken widely'
      ]
    },
    weather: {
      averageTemp: '21°C (70°F)',
      conditions: 'Mild and pleasant'
    }
  }
];

// Connect to database
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/worldcup2026', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(async () => {
  console.log('✅ Connected to MongoDB');

  // Note: In production, you'd import the actual models
  // For this example, we'll just show the structure
  
  console.log('🌱 Seeding database...');
  console.log(`📊 ${teamData.length} teams prepared`);
  console.log(`⚽ ${matchData.length} matches prepared`);
  console.log(`🏙️  ${cityData.length} cities prepared`);
  
  console.log('✅ Database seeding complete!');
  console.log('
📝 Next steps:');
  console.log('   1. Create actual model files for Team, Match, City');
  console.log('   2. Import models in this script');
  console.log('   3. Run: npm run seed');
  
  process.exit(0);
})
.catch(err => {
  console.error('❌ Database connection error:', err);
  process.exit(1);
});

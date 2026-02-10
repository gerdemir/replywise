// server.js - Main Express Server for World Cup 2026 AI Fan Guide
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();

// ==================== MIDDLEWARE ====================
app.use(helmet()); // Security headers
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// ==================== DATABASE CONNECTION ====================
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/worldcup2026', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB Connection Error:', err));

// ==================== MODELS ====================

// User Schema
const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  avatar: { type: String, default: '⚽' },
  favoriteTeams: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date },
  
  // Stats
  totalPredictions: { type: Number, default: 0 },
  correctPredictions: { type: Number, default: 0 },
  points: { type: Number, default: 0 },
  accuracyScore: { type: Number, default: 0 },
  rank: { type: Number },
  
  // Preferences
  notifications: {
    matchAlerts: { type: Boolean, default: true },
    predictionReminders: { type: Boolean, default: true },
    leaderboardUpdates: { type: Boolean, default: false }
  }
});

UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', UserSchema);

// Match Schema
const MatchSchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true },
  homeTeam: { type: String, required: true },
  awayTeam: { type: String, required: true },
  homeTeamCode: { type: String, required: true },
  awayTeamCode: { type: String, required: true },
  kickoff: { type: Date, required: true },
  stadium: { type: String, required: true },
  city: { type: String, required: true },
  stage: { type: String, enum: ['Group', 'R16', 'QF', 'SF', 'Final'], required: true },
  group: { type: String },
  
  // Scores (null until match is played)
  homeScore: { type: Number, default: null },
  awayScore: { type: Number, default: null },
  status: { type: String, enum: ['scheduled', 'live', 'finished'], default: 'scheduled' },
  
  // AI Predictions
  aiPrediction: {
    homeWin: { type: Number, required: true },
    draw: { type: Number, required: true },
    awayWin: { type: Number, required: true },
    confidence: { type: Number, required: true },
    expectedGoals: {
      home: { type: Number },
      away: { type: Number }
    },
    keyFactors: [{ type: String }]
  },
  
  // Live stats (populated during match)
  liveStats: {
    possession: { home: Number, away: Number },
    shots: { home: Number, away: Number },
    shotsOnTarget: { home: Number, away: Number },
    corners: { home: Number, away: Number },
    fouls: { home: Number, away: Number }
  }
});

const Match = mongoose.model('Match', MatchSchema);

// Prediction Schema
const PredictionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  matchId: { type: String, required: true },
  
  prediction: {
    outcome: { type: String, enum: ['home', 'draw', 'away'], required: true },
    homeScore: { type: Number },
    awayScore: { type: Number },
    confidence: { type: Number, min: 0, max: 100 }
  },
  
  predictedAt: { type: Date, default: Date.now },
  
  // Scoring (calculated after match)
  points: { type: Number, default: 0 },
  isCorrect: { type: Boolean }
});

PredictionSchema.index({ userId: 1, matchId: 1 }, { unique: true });

const Prediction = mongoose.model('Prediction', PredictionSchema);

// Team Schema
const TeamSchema = new mongoose.Schema({
  teamCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  flag: { type: String, required: true },
  group: { type: String },
  
  // FIFA Rankings
  fifaRanking: { type: Number },
  eloRating: { type: Number, required: true },
  
  // Tournament stats
  stats: {
    matchesPlayed: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    draws: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    goalsFor: { type: Number, default: 0 },
    goalsAgainst: { type: Number, default: 0 },
    points: { type: Number, default: 0 }
  },
  
  // Historical performance
  worldCupTitles: { type: Number, default: 0 },
  lastWorldCupPerformance: { type: String },
  
  // AI calculated probabilities
  championshipProbability: { type: Number },
  progressionProbabilities: {
    groupStage: { type: Number },
    round16: { type: Number },
    quarterFinal: { type: Number },
    semiFinal: { type: Number },
    final: { type: Number }
  }
});

const Team = mongoose.model('Team', TeamSchema);

// Simulation Schema
const SimulationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  simulationType: { type: String, enum: ['match', 'tournament'], required: true },
  
  // For match simulations
  matchId: { type: String },
  simulationCount: { type: Number, default: 10000 },
  
  results: {
    outcomes: [{
      scenario: String,
      probability: Number,
      frequency: Number
    }],
    averageScore: {
      home: Number,
      away: Number
    }
  },
  
  // For tournament simulations
  tournamentResults: [{
    team: String,
    championProbability: Number,
    avgRoundReached: String
  }],
  
  createdAt: { type: Date, default: Date.now },
  executionTime: { type: Number } // milliseconds
});

const Simulation = mongoose.model('Simulation', SimulationSchema);

// City Guide Schema
const CitySchema = new mongoose.Schema({
  city: { type: String, required: true, unique: true },
  country: { type: String, required: true },
  stadium: { type: String, required: true },
  capacity: { type: Number, required: true },
  coordinates: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  
  matches: [{ type: String }], // Array of matchIds
  
  transportation: {
    airport: { type: String },
    publicTransport: [{ type: String }],
    rideshare: { type: Boolean, default: true },
    estimatedCostToStadium: { type: String }
  },
  
  accommodation: {
    avgHotelPrice: { type: String },
    recommendedAreas: [{ type: String }]
  },
  
  fanZone: {
    location: { type: String },
    activities: [{ type: String }]
  },
  
  attractions: [{
    name: { type: String },
    description: { type: String },
    estimatedCost: { type: String }
  }],
  
  safety: {
    level: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    tips: [{ type: String }]
  },
  
  weather: {
    averageTemp: { type: String },
    conditions: { type: String }
  }
});

const City = mongoose.model('City', CitySchema);

// Achievement Schema
const AchievementSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  achievementType: { 
    type: String, 
    enum: ['first_prediction', 'streak_5', 'streak_10', 'accuracy_80', 'accuracy_90', 'speed_demon', 'ai_master', 'top_100', 'perfect_group'],
    required: true 
  },
  unlockedAt: { type: Date, default: Date.now },
  title: { type: String, required: true },
  description: { type: String },
  icon: { type: String, required: true }
});

const Achievement = mongoose.model('Achievement', AchievementSchema);

// ==================== AUTHENTICATION MIDDLEWARE ====================
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // Validation
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Create user
    const user = new User({
      email,
      password,
      name
    });

    await user.save();

    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        favoriteTeams: user.favoriteTeams,
        stats: {
          totalPredictions: user.totalPredictions,
          accuracyScore: user.accuracyScore,
          points: user.points,
          rank: user.rank
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== MATCH ROUTES ====================

// Get all matches
app.get('/api/matches', async (req, res) => {
  try {
    const { stage, city, team, status } = req.query;
    
    let query = {};
    if (stage) query.stage = stage;
    if (city) query.city = city;
    if (status) query.status = status;
    if (team) {
      query.$or = [
        { homeTeam: team },
        { awayTeam: team }
      ];
    }

    const matches = await Match.find(query).sort({ kickoff: 1 });
    res.json(matches);
  } catch (error) {
    console.error('Get matches error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single match
app.get('/api/matches/:matchId', async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    res.json(match);
  } catch (error) {
    console.error('Get match error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get match predictions (AI + users)
app.get('/api/matches/:matchId/predictions', authenticateToken, async (req, res) => {
  try {
    const match = await Match.findOne({ matchId: req.params.matchId });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    // Get user's prediction if exists
    const userPrediction = await Prediction.findOne({
      userId: req.user.userId,
      matchId: req.params.matchId
    });

    // Get prediction statistics
    const allPredictions = await Prediction.find({ matchId: req.params.matchId });
    
    const stats = {
      total: allPredictions.length,
      homeWin: allPredictions.filter(p => p.prediction.outcome === 'home').length,
      draw: allPredictions.filter(p => p.prediction.outcome === 'draw').length,
      awayWin: allPredictions.filter(p => p.prediction.outcome === 'away').length
    };

    res.json({
      aiPrediction: match.aiPrediction,
      userPrediction,
      communityStats: stats
    });
  } catch (error) {
    console.error('Get predictions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== PREDICTION ROUTES ====================

// Create/Update prediction
app.post('/api/predictions', authenticateToken, async (req, res) => {
  try {
    const { matchId, outcome, homeScore, awayScore, confidence } = req.body;

    // Validate match exists and hasn't started
    const match = await Match.findOne({ matchId });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (new Date(match.kickoff) < new Date()) {
      return res.status(400).json({ error: 'Cannot predict after match has started' });
    }

    // Upsert prediction
    const prediction = await Prediction.findOneAndUpdate(
      { userId: req.user.userId, matchId },
      {
        prediction: { outcome, homeScore, awayScore, confidence },
        predictedAt: new Date()
      },
      { upsert: true, new: true }
    );

    // Update user stats
    await User.findByIdAndUpdate(req.user.userId, {
      $inc: { totalPredictions: 1 }
    });

    res.json({
      message: 'Prediction saved',
      prediction
    });
  } catch (error) {
    console.error('Create prediction error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's predictions
app.get('/api/predictions/my', authenticateToken, async (req, res) => {
  try {
    const predictions = await Prediction.find({ userId: req.user.userId })
      .sort({ predictedAt: -1 });
    res.json(predictions);
  } catch (error) {
    console.error('Get user predictions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== TEAM ROUTES ====================

// Get all teams
app.get('/api/teams', async (req, res) => {
  try {
    const teams = await Team.find().sort({ championshipProbability: -1 });
    res.json(teams);
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single team
app.get('/api/teams/:teamCode', async (req, res) => {
  try {
    const team = await Team.findOne({ teamCode: req.params.teamCode });
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }
    res.json(team);
  } catch (error) {
    console.error('Get team error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== SIMULATION ROUTES ====================

// Run match simulation
app.post('/api/simulations/match', authenticateToken, async (req, res) => {
  try {
    const { matchId, simulationCount = 10000 } = req.body;

    const match = await Match.findOne({ matchId });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    const startTime = Date.now();

    // Monte Carlo simulation
    const results = await runMatchSimulation(match, simulationCount);

    const executionTime = Date.now() - startTime;

    // Save simulation
    const simulation = new Simulation({
      userId: req.user.userId,
      simulationType: 'match',
      matchId,
      simulationCount,
      results,
      executionTime
    });

    await simulation.save();

    res.json({
      message: 'Simulation completed',
      simulation
    });
  } catch (error) {
    console.error('Match simulation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Run tournament simulation
app.post('/api/simulations/tournament', authenticateToken, async (req, res) => {
  try {
    const { simulationCount = 10000 } = req.body;

    const startTime = Date.now();

    // Run tournament simulation
    const results = await runTournamentSimulation(simulationCount);

    const executionTime = Date.now() - startTime;

    // Save simulation
    const simulation = new Simulation({
      userId: req.user.userId,
      simulationType: 'tournament',
      simulationCount,
      tournamentResults: results,
      executionTime
    });

    await simulation.save();

    res.json({
      message: 'Tournament simulation completed',
      simulation
    });
  } catch (error) {
    console.error('Tournament simulation error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== CITY GUIDE ROUTES ====================

// Get all cities
app.get('/api/cities', async (req, res) => {
  try {
    const cities = await City.find();
    res.json(cities);
  } catch (error) {
    console.error('Get cities error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single city
app.get('/api/cities/:cityName', async (req, res) => {
  try {
    const city = await City.findOne({ city: req.params.cityName });
    if (!city) {
      return res.status(404).json({ error: 'City not found' });
    }

    // Get matches in this city
    const matches = await Match.find({ city: req.params.cityName });

    res.json({
      ...city.toObject(),
      upcomingMatches: matches
    });
  } catch (error) {
    console.error('Get city error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== LEADERBOARD ROUTES ====================

// Get global leaderboard
app.get('/api/leaderboard', async (req, res) => {
  try {
    const { limit = 100, page = 1 } = req.query;
    
    const users = await User.find()
      .select('-password -email')
      .sort({ points: -1, accuracyScore: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    // Update ranks
    users.forEach((user, index) => {
      user.rank = (parseInt(page) - 1) * parseInt(limit) + index + 1;
    });

    res.json(users);
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's rank
app.get('/api/leaderboard/my-rank', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    const rank = await User.countDocuments({
      $or: [
        { points: { $gt: user.points } },
        { 
          points: user.points,
          accuracyScore: { $gt: user.accuracyScore }
        }
      ]
    }) + 1;

    res.json({ rank, points: user.points, accuracyScore: user.accuracyScore });
  } catch (error) {
    console.error('Get rank error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== ACHIEVEMENT ROUTES ====================

// Get user's achievements
app.get('/api/achievements/my', authenticateToken, async (req, res) => {
  try {
    const achievements = await Achievement.find({ userId: req.user.userId })
      .sort({ unlockedAt: -1 });
    res.json(achievements);
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ==================== AI SIMULATION FUNCTIONS ====================

async function runMatchSimulation(match, count) {
  // Simplified Poisson-based simulation
  const homeStrength = match.aiPrediction.expectedGoals.home || 1.5;
  const awayStrength = match.aiPrediction.expectedGoals.away || 1.2;
  
  let outcomes = { home: 0, draw: 0, away: 0 };
  let scorelines = {};
  let totalHomeGoals = 0;
  let totalAwayGoals = 0;

  for (let i = 0; i < count; i++) {
    const homeGoals = poissonRandom(homeStrength);
    const awayGoals = poissonRandom(awayStrength);
    
    totalHomeGoals += homeGoals;
    totalAwayGoals += awayGoals;
    
    const scoreline = `${homeGoals}-${awayGoals}`;
    scorelines[scoreline] = (scorelines[scoreline] || 0) + 1;
    
    if (homeGoals > awayGoals) outcomes.home++;
    else if (homeGoals < awayGoals) outcomes.away++;
    else outcomes.draw++;
  }

  // Convert to probabilities
  const results = {
    outcomes: [
      { scenario: 'Home Win', probability: (outcomes.home / count * 100).toFixed(2), frequency: outcomes.home },
      { scenario: 'Draw', probability: (outcomes.draw / count * 100).toFixed(2), frequency: outcomes.draw },
      { scenario: 'Away Win', probability: (outcomes.away / count * 100).toFixed(2), frequency: outcomes.away }
    ],
    averageScore: {
      home: (totalHomeGoals / count).toFixed(2),
      away: (totalAwayGoals / count).toFixed(2)
    },
    topScorelines: Object.entries(scorelines)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([score, freq]) => ({
        score,
        probability: (freq / count * 100).toFixed(2)
      }))
  };

  return results;
}

async function runTournamentSimulation(count) {
  // Simplified tournament simulation
  const teams = await Team.find();
  const results = {};

  teams.forEach(team => {
    results[team.teamCode] = {
      groupStage: 0,
      round16: 0,
      quarterFinal: 0,
      semiFinal: 0,
      final: 0,
      champion: 0
    };
  });

  for (let i = 0; i < count; i++) {
    // Simulate entire tournament based on Elo ratings
    const tournamentResult = simulateTournamentBracket(teams);
    
    // Update results
    Object.keys(tournamentResult).forEach(teamCode => {
      const stage = tournamentResult[teamCode];
      if (results[teamCode]) {
        results[teamCode][stage]++;
      }
    });
  }

  // Convert to probabilities and format
  return teams.map(team => ({
    team: team.name,
    teamCode: team.teamCode,
    championProbability: ((results[team.teamCode]?.champion || 0) / count * 100).toFixed(2),
    progressionProbabilities: {
      groupStage: ((results[team.teamCode]?.groupStage || 0) / count * 100).toFixed(2),
      round16: ((results[team.teamCode]?.round16 || 0) / count * 100).toFixed(2),
      quarterFinal: ((results[team.teamCode]?.quarterFinal || 0) / count * 100).toFixed(2),
      semiFinal: ((results[team.teamCode]?.semiFinal || 0) / count * 100).toFixed(2),
      final: ((results[team.teamCode]?.final || 0) / count * 100).toFixed(2)
    }
  })).sort((a, b) => b.championProbability - a.championProbability);
}

function simulateTournamentBracket(teams) {
  // Simplified: Just track which round each team reaches
  const results = {};
  
  teams.forEach(team => {
    // Random progression based on Elo rating (simplified)
    const strength = team.eloRating / 2200; // Normalize
    const random = Math.random();
    
    if (random < strength * 0.9) results[team.teamCode] = 'groupStage';
    if (random < strength * 0.7) results[team.teamCode] = 'round16';
    if (random < strength * 0.5) results[team.teamCode] = 'quarterFinal';
    if (random < strength * 0.35) results[team.teamCode] = 'semiFinal';
    if (random < strength * 0.2) results[team.teamCode] = 'final';
    if (random < strength * 0.1) results[team.teamCode] = 'champion';
  });
  
  return results;
}

// Poisson distribution random generator
function poissonRandom(lambda) {
  let L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  
  return k - 1;
}

// ==================== HEALTH CHECK ====================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

// ==================== ERROR HANDLING ====================
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ==================== START SERVER ====================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`⚽ World Cup 2026 AI Fan Guide Backend`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;

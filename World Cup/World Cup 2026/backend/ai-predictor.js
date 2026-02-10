// ai-predictor.js - Machine Learning Prediction Engine
const tf = require('@tensorflow/tfjs-node');

class WorldCupAIPredictor {
  constructor() {
    this.model = null;
    this.isModelLoaded = false;
  }

  /**
   * Initialize and train the neural network model
   */
  async initializeModel() {
    console.log('🧠 Initializing AI Prediction Model...');

    // Create neural network architecture
    this.model = tf.sequential({
      layers: [
        // Input layer: team stats features
        tf.layers.dense({
          inputShape: [14], // Features: ELO, form, goals, possession, etc.
          units: 64,
          activation: 'relu',
          kernelInitializer: 'heNormal'
        }),
        
        // Hidden layers with dropout for regularization
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({ units: 128, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({ units: 64, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 32, activation: 'relu' }),
        
        // Output layer: [home_win, draw, away_win] probabilities
        tf.layers.dense({ units: 3, activation: 'softmax' })
      ]
    });

    // Compile model
    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    this.isModelLoaded = true;
    console.log('✅ AI Model initialized successfully');
  }

  /**
   * Train model on historical World Cup data
   */
  async trainModel(historicalData) {
    if (!this.isModelLoaded) {
      await this.initializeModel();
    }

    console.log('📚 Training model on historical data...');

    // Prepare training data
    const features = historicalData.map(match => this.extractFeatures(match));
    const labels = historicalData.map(match => this.createLabel(match));

    const xs = tf.tensor2d(features);
    const ys = tf.tensor2d(labels);

    // Train model
    const history = await this.model.fit(xs, ys, {
      epochs: 100,
      batchSize: 32,
      validationSplit: 0.2,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          if (epoch % 10 === 0) {
            console.log(`Epoch ${epoch}: loss = ${logs.loss.toFixed(4)}, accuracy = ${logs.acc.toFixed(4)}`);
          }
        }
      }
    });

    // Cleanup tensors
    xs.dispose();
    ys.dispose();

    console.log('✅ Model training completed');
    return history;
  }

  /**
   * Predict match outcome
   */
  async predictMatch(homeTeam, awayTeam) {
    if (!this.isModelLoaded) {
      await this.initializeModel();
    }

    // Extract features
    const features = this.extractMatchFeatures(homeTeam, awayTeam);
    const inputTensor = tf.tensor2d([features]);

    // Make prediction
    const prediction = this.model.predict(inputTensor);
    const probabilities = await prediction.array();

    inputTensor.dispose();
    prediction.dispose();

    const [homeWin, draw, awayWin] = probabilities[0];

    // Calculate expected goals using Poisson model
    const expectedGoals = this.calculateExpectedGoals(homeTeam, awayTeam);

    // Generate key factors
    const keyFactors = this.generateKeyFactors(homeTeam, awayTeam, probabilities[0]);

    return {
      homeWin: (homeWin * 100).toFixed(1),
      draw: (draw * 100).toFixed(1),
      awayWin: (awayWin * 100).toFixed(1),
      confidence: this.calculateConfidence(probabilities[0]),
      expectedGoals,
      keyFactors
    };
  }

  /**
   * Extract features from historical match
   */
  extractFeatures(match) {
    return [
      match.homeTeam.eloRating / 2200,           // Normalized ELO
      match.awayTeam.eloRating / 2200,
      match.homeTeam.recentForm / 15,             // Recent form (0-15)
      match.awayTeam.recentForm / 15,
      match.homeTeam.goalsScored / 50,            // Goals in last 10 matches
      match.awayTeam.goalsScored / 50,
      match.homeTeam.goalsConceded / 50,
      match.awayTeam.goalsConceded / 50,
      match.homeTeam.possession / 100,            // Average possession %
      match.awayTeam.possession / 100,
      match.headToHead.homeWins / 20,             // H2H record
      match.headToHead.draws / 20,
      match.headToHead.awayWins / 20,
      match.isNeutralVenue ? 0.5 : (match.homeAdvantage || 0.7)
    ];
  }

  /**
   * Extract features for real-time prediction
   */
  extractMatchFeatures(homeTeam, awayTeam) {
    // Calculate recent form (last 5 matches)
    const homeForm = this.calculateForm(homeTeam.recentResults || []);
    const awayForm = this.calculateForm(awayTeam.recentResults || []);

    return [
      homeTeam.eloRating / 2200,
      awayTeam.eloRating / 2200,
      homeForm / 15,
      awayForm / 15,
      (homeTeam.stats?.goalsFor || 0) / 50,
      (awayTeam.stats?.goalsFor || 0) / 50,
      (homeTeam.stats?.goalsAgainst || 0) / 50,
      (awayTeam.stats?.goalsAgainst || 0) / 50,
      (homeTeam.avgPossession || 50) / 100,
      (awayTeam.avgPossession || 50) / 100,
      0.33, // Default H2H values if not available
      0.33,
      0.33,
      0.7   // Home advantage
    ];
  }

  /**
   * Create label from match result
   */
  createLabel(match) {
    if (match.homeScore > match.awayScore) return [1, 0, 0]; // Home win
    if (match.homeScore < match.awayScore) return [0, 0, 1]; // Away win
    return [0, 1, 0]; // Draw
  }

  /**
   * Calculate team form from recent results
   */
  calculateForm(results) {
    let points = 0;
    results.slice(0, 5).forEach(result => {
      if (result === 'W') points += 3;
      else if (result === 'D') points += 1;
    });
    return points;
  }

  /**
   * Calculate expected goals using Poisson distribution
   */
  calculateExpectedGoals(homeTeam, awayTeam) {
    // Attack strength vs defense strength
    const leagueAvgGoals = 1.5;
    
    const homeAttackStrength = (homeTeam.stats?.goalsFor || 15) / 10;
    const homeDefenseStrength = (homeTeam.stats?.goalsAgainst || 10) / 10;
    const awayAttackStrength = (awayTeam.stats?.goalsFor || 15) / 10;
    const awayDefenseStrength = (awayTeam.stats?.goalsAgainst || 10) / 10;

    const homeExpectedGoals = homeAttackStrength * awayDefenseStrength * leagueAvgGoals * 1.1; // Home advantage
    const awayExpectedGoals = awayAttackStrength * homeDefenseStrength * leagueAvgGoals;

    return {
      home: Math.max(0.5, Math.min(3.5, homeExpectedGoals)).toFixed(2),
      away: Math.max(0.5, Math.min(3.5, awayExpectedGoals)).toFixed(2)
    };
  }

  /**
   * Calculate prediction confidence
   */
  calculateConfidence(probabilities) {
    // Higher confidence when one outcome is clearly dominant
    const maxProb = Math.max(...probabilities);
    const entropy = -probabilities.reduce((sum, p) => sum + (p > 0 ? p * Math.log(p) : 0), 0);
    const maxEntropy = Math.log(3); // Max entropy for 3 outcomes
    
    const confidence = (1 - entropy / maxEntropy) * 100;
    return Math.round(confidence);
  }

  /**
   * Generate AI insights and key factors
   */
  generateKeyFactors(homeTeam, awayTeam, probabilities) {
    const factors = [];

    // ELO difference
    const eloDiff = homeTeam.eloRating - awayTeam.eloRating;
    if (Math.abs(eloDiff) > 100) {
      const favorite = eloDiff > 0 ? homeTeam.name : awayTeam.name;
      factors.push(`${favorite} heavily favored with ${Math.abs(eloDiff)} ELO advantage`);
    }

    // Recent form
    const homeForm = this.calculateForm(homeTeam.recentResults || []);
    const awayForm = this.calculateForm(awayTeam.recentResults || []);
    if (homeForm > awayForm + 4) {
      factors.push(`${homeTeam.name} in superior form (${homeForm} vs ${awayForm} points in last 5)`);
    } else if (awayForm > homeForm + 4) {
      factors.push(`${awayTeam.name} in superior form (${awayForm} vs ${homeForm} points in last 5)`);
    }

    // Goals scored/conceded
    const homeGF = homeTeam.stats?.goalsFor || 0;
    const awayGA = awayTeam.stats?.goalsAgainst || 0;
    if (homeGF > 15 && awayGA > 10) {
      factors.push(`${homeTeam.name}'s potent attack (${homeGF} goals) vs ${awayTeam.name}'s leaky defense (${awayGA} conceded)`);
    }

    // Home advantage
    factors.push('Home advantage worth approximately 0.4 goals in World Cup matches');

    // Confidence level
    const maxProb = Math.max(...probabilities);
    if (maxProb < 0.4) {
      factors.push('Highly competitive match - outcome difficult to predict with certainty');
    }

    return factors.slice(0, 4); // Return top 4 factors
  }

  /**
   * Simulate match using Monte Carlo method
   */
  async simulateMatch(homeTeam, awayTeam, iterations = 10000) {
    const expectedGoals = this.calculateExpectedGoals(homeTeam, awayTeam);
    
    let outcomes = { homeWin: 0, draw: 0, awayWin: 0 };
    let scorelines = {};

    for (let i = 0; i < iterations; i++) {
      const homeGoals = this.poissonRandom(parseFloat(expectedGoals.home));
      const awayGoals = this.poissonRandom(parseFloat(expectedGoals.away));

      const scoreline = `${homeGoals}-${awayGoals}`;
      scorelines[scoreline] = (scorelines[scoreline] || 0) + 1;

      if (homeGoals > awayGoals) outcomes.homeWin++;
      else if (awayGoals > homeGoals) outcomes.awayWin++;
      else outcomes.draw++;
    }

    return {
      probabilities: {
        homeWin: (outcomes.homeWin / iterations * 100).toFixed(1),
        draw: (outcomes.draw / iterations * 100).toFixed(1),
        awayWin: (outcomes.awayWin / iterations * 100).toFixed(1)
      },
      topScorelines: Object.entries(scorelines)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([score, count]) => ({
          score,
          probability: (count / iterations * 100).toFixed(1)
        })),
      expectedGoals
    };
  }

  /**
   * Poisson random number generator
   */
  poissonRandom(lambda) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;

    do {
      k++;
      p *= Math.random();
    } while (p > L);

    return k - 1;
  }

  /**
   * Save model to disk
   */
  async saveModel(path = 'file://./models/worldcup-predictor') {
    if (!this.isModelLoaded) {
      throw new Error('No model to save');
    }
    await this.model.save(path);
    console.log(`✅ Model saved to ${path}`);
  }

  /**
   * Load model from disk
   */
  async loadModel(path = 'file://./models/worldcup-predictor/model.json') {
    this.model = await tf.loadLayersModel(path);
    this.isModelLoaded = true;
    console.log(`✅ Model loaded from ${path}`);
  }
}

// ==================== ELO RATING SYSTEM ====================

class EloRatingSystem {
  constructor(kFactor = 40) {
    this.kFactor = kFactor;
  }

  /**
   * Calculate expected score
   */
  expectedScore(ratingA, ratingB) {
    return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  }

  /**
   * Update ratings after match
   */
  updateRatings(homeRating, awayRating, homeScore, awayScore, homeAdvantage = 100) {
    // Adjust for home advantage
    const adjustedHomeRating = homeRating + homeAdvantage;

    const expectedHome = this.expectedScore(adjustedHomeRating, awayRating);
    const expectedAway = this.expectedScore(awayRating, adjustedHomeRating);

    let actualHome, actualAway;
    if (homeScore > awayScore) {
      actualHome = 1;
      actualAway = 0;
    } else if (awayScore > homeScore) {
      actualHome = 0;
      actualAway = 1;
    } else {
      actualHome = 0.5;
      actualAway = 0.5;
    }

    // Calculate goal difference multiplier
    const goalDiff = Math.abs(homeScore - awayScore);
    const multiplier = Math.log(goalDiff + 1) * 1.5;

    const newHomeRating = homeRating + this.kFactor * multiplier * (actualHome - expectedHome);
    const newAwayRating = awayRating + this.kFactor * multiplier * (actualAway - expectedAway);

    return {
      homeRating: Math.round(newHomeRating),
      awayRating: Math.round(newAwayRating),
      homeChange: Math.round(newHomeRating - homeRating),
      awayChange: Math.round(newAwayRating - awayRating)
    };
  }
}

// ==================== EXPORT ====================

module.exports = {
  WorldCupAIPredictor,
  EloRatingSystem
};

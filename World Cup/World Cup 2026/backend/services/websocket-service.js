// services/websocket-service.js - Real-time Updates with Socket.IO
const socketIO = require('socket.io');
const jwt = require('jsonwebtoken');

class WebSocketService {
  constructor(server) {
    this.io = socketIO(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    this.connectedUsers = new Map();
    this.matchRooms = new Map();
    
    this.initialize();
  }

  /**
   * Initialize Socket.IO with authentication and event handlers
   */
  initialize() {
    // Authentication middleware
    this.io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication required'));
      }

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
        socket.userId = decoded.userId;
        next();
      } catch (err) {
        next(new Error('Invalid token'));
      }
    });

    // Connection event
    this.io.on('connection', (socket) => {
      console.log(`✅ User connected: ${socket.userId}`);
      this.connectedUsers.set(socket.userId, socket.id);

      // Handle joining match room
      socket.on('join_match', (matchId) => {
        socket.join(`match_${matchId}`);
        
        if (!this.matchRooms.has(matchId)) {
          this.matchRooms.set(matchId, new Set());
        }
        this.matchRooms.get(matchId).add(socket.userId);
        
        console.log(`📺 User ${socket.userId} joined match room: ${matchId}`);
        
        // Send current match viewers count
        const viewerCount = this.matchRooms.get(matchId).size;
        this.io.to(`match_${matchId}`).emit('viewer_count', viewerCount);
      });

      // Handle leaving match room
      socket.on('leave_match', (matchId) => {
        socket.leave(`match_${matchId}`);
        
        if (this.matchRooms.has(matchId)) {
          this.matchRooms.get(matchId).delete(socket.userId);
          const viewerCount = this.matchRooms.get(matchId).size;
          this.io.to(`match_${matchId}`).emit('viewer_count', viewerCount);
        }
        
        console.log(`👋 User ${socket.userId} left match room: ${matchId}`);
      });

      // Handle predictions in real-time
      socket.on('prediction_made', (data) => {
        const { matchId, prediction } = data;
        
        // Broadcast to other users watching the match
        socket.to(`match_${matchId}`).emit('community_prediction_update', {
          userId: socket.userId,
          prediction,
          timestamp: new Date()
        });
      });

      // Handle leaderboard updates
      socket.on('join_leaderboard', () => {
        socket.join('leaderboard');
        console.log(`📊 User ${socket.userId} joined leaderboard room`);
      });

      socket.on('leave_leaderboard', () => {
        socket.leave('leaderboard');
      });

      // Disconnect event
      socket.on('disconnect', () => {
        console.log(`❌ User disconnected: ${socket.userId}`);
        this.connectedUsers.delete(socket.userId);
        
        // Remove from all match rooms
        this.matchRooms.forEach((users, matchId) => {
          if (users.has(socket.userId)) {
            users.delete(socket.userId);
            const viewerCount = users.size;
            this.io.to(`match_${matchId}`).emit('viewer_count', viewerCount);
          }
        });
      });
    });

    console.log('🔌 WebSocket service initialized');
  }

  /**
   * Broadcast live match score update
   */
  broadcastScoreUpdate(matchId, scoreData) {
    this.io.to(`match_${matchId}`).emit('score_update', {
      matchId,
      homeScore: scoreData.homeScore,
      awayScore: scoreData.awayScore,
      minute: scoreData.minute,
      timestamp: new Date()
    });
    
    console.log(`⚽ Score update broadcast for match ${matchId}: ${scoreData.homeScore}-${scoreData.awayScore}`);
  }

  /**
   * Broadcast live match event (goal, card, substitution)
   */
  broadcastMatchEvent(matchId, eventData) {
    this.io.to(`match_${matchId}`).emit('match_event', {
      matchId,
      type: eventData.type, // 'goal', 'yellow_card', 'red_card', 'substitution'
      team: eventData.team,
      player: eventData.player,
      minute: eventData.minute,
      description: eventData.description,
      timestamp: new Date()
    });
    
    console.log(`🎯 Match event broadcast: ${eventData.type} in match ${matchId}`);
  }

  /**
   * Broadcast live stats update
   */
  broadcastLiveStats(matchId, statsData) {
    this.io.to(`match_${matchId}`).emit('live_stats', {
      matchId,
      stats: statsData,
      timestamp: new Date()
    });
  }

  /**
   * Broadcast AI prediction update
   */
  broadcastAIPredictionUpdate(matchId, predictionData) {
    this.io.to(`match_${matchId}`).emit('ai_prediction_update', {
      matchId,
      prediction: predictionData,
      timestamp: new Date()
    });
    
    console.log(`🤖 AI prediction update broadcast for match ${matchId}`);
  }

  /**
   * Broadcast leaderboard update
   */
  broadcastLeaderboardUpdate(leaderboardData) {
    this.io.to('leaderboard').emit('leaderboard_update', {
      leaderboard: leaderboardData,
      timestamp: new Date()
    });
    
    console.log('📊 Leaderboard update broadcast');
  }

  /**
   * Send notification to specific user
   */
  sendUserNotification(userId, notification) {
    const socketId = this.connectedUsers.get(userId);
    
    if (socketId) {
      this.io.to(socketId).emit('notification', {
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        timestamp: new Date()
      });
      
      console.log(`🔔 Notification sent to user ${userId}`);
      return true;
    }
    
    return false;
  }

  /**
   * Broadcast to all connected users
   */
  broadcastToAll(event, data) {
    this.io.emit(event, {
      ...data,
      timestamp: new Date()
    });
  }

  /**
   * Get viewer count for a match
   */
  getMatchViewerCount(matchId) {
    return this.matchRooms.get(matchId)?.size || 0;
  }

  /**
   * Get total connected users
   */
  getTotalConnectedUsers() {
    return this.connectedUsers.size;
  }

  /**
   * Get all active match rooms
   */
  getActiveMatchRooms() {
    const rooms = [];
    this.matchRooms.forEach((users, matchId) => {
      if (users.size > 0) {
        rooms.push({
          matchId,
          viewerCount: users.size
        });
      }
    });
    return rooms;
  }
}

module.exports = WebSocketService;

/**
 * Real-time Updates with WebSockets
 * Provides WebSocket support for live dashboard updates
 * Requirements: 5.5
 */

import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { EventEmitter } from 'events';
import type { StatusUpdate } from '../types/index.js';

/**
 * Event emitter for status updates
 * Emits events that should be broadcast to WebSocket clients
 */
export class StatusUpdateEmitter extends EventEmitter {
  /**
   * Emit a status update event
   * Requirements: 5.5
   */
  emitStatusUpdate(update: StatusUpdate): void {
    this.emit('statusUpdate', update);
  }

  /**
   * Subscribe to status updates
   * Requirements: 5.5
   */
  onStatusUpdate(callback: (update: StatusUpdate) => void): void {
    this.on('statusUpdate', callback);
  }

  /**
   * Unsubscribe from status updates
   */
  offStatusUpdate(callback: (update: StatusUpdate) => void): void {
    this.off('statusUpdate', callback);
  }
}

/**
 * Global status update emitter instance
 * Used throughout the application to emit status updates
 */
export const statusUpdateEmitter = new StatusUpdateEmitter();

/**
 * WebSocket manager for real-time updates
 * Requirements: 5.5
 */
export class RealtimeUpdateManager {
  private wss: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();

  /**
   * Initialize WebSocket server
   * Requirements: 5.5
   */
  initialize(server: Server): void {
    // Create WebSocket server attached to HTTP server
    this.wss = new WebSocketServer({ server, path: '/ws' });

    // Handle new WebSocket connections
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('New WebSocket client connected');
      this.clients.add(ws);

      // Send welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        message: 'Connected to NecroPipeline real-time updates'
      }));

      // Handle client disconnect
      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });
    });

    // Subscribe to status updates and broadcast to all clients
    statusUpdateEmitter.onStatusUpdate((update: StatusUpdate) => {
      this.broadcast(update);
    });

    console.log('WebSocket server initialized on path /ws');
  }

  /**
   * Broadcast status update to all connected clients
   * Requirements: 5.5
   */
  private broadcast(update: StatusUpdate): void {
    const message = JSON.stringify(update);

    // Send to all connected clients
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
        } catch (error) {
          console.error('Error sending message to client:', error);
          this.clients.delete(client);
        }
      }
    });

    console.log(`Broadcasted update: ${update.type} for event ${update.eventId}`);
  }

  /**
   * Get number of connected clients
   */
  getClientCount(): number {
    return this.clients.size;
  }

  /**
   * Close WebSocket server and disconnect all clients
   */
  close(): void {
    if (this.wss) {
      this.clients.forEach((client) => {
        client.close();
      });
      this.clients.clear();
      this.wss.close();
      this.wss = null;
      console.log('WebSocket server closed');
    }
  }
}

/**
 * Helper functions to emit status updates at various stages
 * Requirements: 5.5
 */

/**
 * Emit failure detection update
 * Requirements: 5.5
 */
export function emitFailureDetected(eventId: string, data: any): void {
  statusUpdateEmitter.emitStatusUpdate({
    type: 'failure_detected',
    eventId,
    data
  });
}

/**
 * Emit parsing complete update
 * Requirements: 5.5
 */
export function emitParsingComplete(eventId: string, data: any): void {
  statusUpdateEmitter.emitStatusUpdate({
    type: 'parsing_complete',
    eventId,
    data
  });
}

/**
 * Emit fix generated update
 * Requirements: 5.5
 */
export function emitFixGenerated(eventId: string, data: any): void {
  statusUpdateEmitter.emitStatusUpdate({
    type: 'fix_generated',
    eventId,
    data
  });
}

/**
 * Emit PR created update
 * Requirements: 5.5
 */
export function emitPRCreated(eventId: string, data: any): void {
  statusUpdateEmitter.emitStatusUpdate({
    type: 'pr_created',
    eventId,
    data
  });
}

/**
 * Emit resurrection success/failure update
 * Requirements: 5.5
 */
export function emitResurrected(eventId: string, data: any): void {
  statusUpdateEmitter.emitStatusUpdate({
    type: 'resurrected',
    eventId,
    data
  });
}

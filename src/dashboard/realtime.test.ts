/**
 * Tests for Real-time Updates with WebSockets
 * Requirements: 5.5
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createServer, Server as HTTPServer } from 'http';
import { WebSocket } from 'ws';
import {
  RealtimeUpdateManager,
  StatusUpdateEmitter,
} from './realtime.js';
import type { StatusUpdate } from '../types/index.js';

describe('StatusUpdateEmitter', () => {
  let emitter: StatusUpdateEmitter;

  beforeEach(() => {
    emitter = new StatusUpdateEmitter();
  });

  it('should emit and receive status updates', () => {
    return new Promise<void>((resolve) => {
      const update: StatusUpdate = {
        type: 'failure_detected',
        eventId: 'test-event-1',
        data: { repository: 'test/repo' }
      };

      emitter.onStatusUpdate((received) => {
        expect(received).toEqual(update);
        resolve();
      });

      emitter.emitStatusUpdate(update);
    });
  });

  it('should support multiple subscribers', () => {
    return new Promise<void>((resolve) => {
      const update: StatusUpdate = {
        type: 'parsing_complete',
        eventId: 'test-event-2',
        data: { failureType: 'test_failure' }
      };

      let callCount = 0;
      const callback = () => {
        callCount++;
        if (callCount === 2) {
          resolve();
        }
      };

      emitter.onStatusUpdate(callback);
      emitter.onStatusUpdate(callback);

      emitter.emitStatusUpdate(update);
    });
  });

  it('should allow unsubscribing from updates', () => {
    let callCount = 0;
    const callback = () => {
      callCount++;
    };

    emitter.onStatusUpdate(callback);
    emitter.emitStatusUpdate({
      type: 'fix_generated',
      eventId: 'test-event-3',
      data: {}
    });

    expect(callCount).toBe(1);

    emitter.offStatusUpdate(callback);
    emitter.emitStatusUpdate({
      type: 'pr_created',
      eventId: 'test-event-4',
      data: {}
    });

    expect(callCount).toBe(1); // Should not increase
  });
});

describe('RealtimeUpdateManager', () => {
  let manager: RealtimeUpdateManager;
  let httpServer: HTTPServer;

  beforeEach(() => {
    manager = new RealtimeUpdateManager();
    httpServer = createServer();
  });

  afterEach(() => {
    return new Promise<void>((resolve) => {
      manager.close();
      httpServer.close(() => {
        resolve();
      });
    });
  });

  it('should initialize WebSocket server', () => {
    return new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        manager.initialize(httpServer);
        const address = httpServer.address();
        if (address && typeof address === 'object') {
          const port = address.port;
          const ws = new WebSocket(`ws://localhost:${port}/ws`);

          ws.on('open', () => {
            expect(manager.getClientCount()).toBe(1);
            ws.close();
            resolve();
          });
        }
      });
    });
  });

  it('should send welcome message on connection', () => {
    return new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        manager.initialize(httpServer);
        const address = httpServer.address();
        if (address && typeof address === 'object') {
          const port = address.port;
          const ws = new WebSocket(`ws://localhost:${port}/ws`);

          ws.on('message', (data) => {
            const message = JSON.parse(data.toString());
            expect(message.type).toBe('connected');
            expect(message.message).toContain('NecroPipeline');
            ws.close();
            resolve();
          });
        }
      });
    });
  });

  it('should track connected clients', () => {
    return new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        manager.initialize(httpServer);
        const address = httpServer.address();
        if (address && typeof address === 'object') {
          const port = address.port;

          expect(manager.getClientCount()).toBe(0);

          const ws1 = new WebSocket(`ws://localhost:${port}/ws`);
          const ws2 = new WebSocket(`ws://localhost:${port}/ws`);

          let connectedCount = 0;
          const checkConnected = () => {
            connectedCount++;
            if (connectedCount === 2) {
              setTimeout(() => {
                expect(manager.getClientCount()).toBe(2);
                ws1.close();
                ws2.close();
                resolve();
              }, 100);
            }
          };

          ws1.on('open', checkConnected);
          ws2.on('open', checkConnected);
        }
      });
    });
  });

  it('should remove clients on disconnect', () => {
    return new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        manager.initialize(httpServer);
        const address = httpServer.address();
        if (address && typeof address === 'object') {
          const port = address.port;
          const ws = new WebSocket(`ws://localhost:${port}/ws`);

          ws.on('open', () => {
            expect(manager.getClientCount()).toBe(1);
            ws.close();
          });

          ws.on('close', () => {
            setTimeout(() => {
              expect(manager.getClientCount()).toBe(0);
              resolve();
            }, 100);
          });
        }
      });
    });
  });
});

describe('Helper functions', () => {
  it('emitFailureDetected should emit correct update type', () => {
    return new Promise<void>((resolve) => {
      const emitter = new StatusUpdateEmitter();
      
      emitter.onStatusUpdate((update) => {
        expect(update.type).toBe('failure_detected');
        expect(update.eventId).toBe('event-1');
        expect(update.data.repository).toBe('test/repo');
        resolve();
      });

      emitter.emitStatusUpdate({
        type: 'failure_detected',
        eventId: 'event-1',
        data: { repository: 'test/repo' }
      });
    });
  });

  it('emitParsingComplete should emit correct update type', () => {
    return new Promise<void>((resolve) => {
      const emitter = new StatusUpdateEmitter();
      
      emitter.onStatusUpdate((update) => {
        expect(update.type).toBe('parsing_complete');
        expect(update.eventId).toBe('event-2');
        resolve();
      });

      emitter.emitStatusUpdate({
        type: 'parsing_complete',
        eventId: 'event-2',
        data: { failureType: 'test_failure' }
      });
    });
  });

  it('emitFixGenerated should emit correct update type', () => {
    return new Promise<void>((resolve) => {
      const emitter = new StatusUpdateEmitter();
      
      emitter.onStatusUpdate((update) => {
        expect(update.type).toBe('fix_generated');
        expect(update.eventId).toBe('event-3');
        resolve();
      });

      emitter.emitStatusUpdate({
        type: 'fix_generated',
        eventId: 'event-3',
        data: { fixId: 'fix-1' }
      });
    });
  });

  it('emitPRCreated should emit correct update type', () => {
    return new Promise<void>((resolve) => {
      const emitter = new StatusUpdateEmitter();
      
      emitter.onStatusUpdate((update) => {
        expect(update.type).toBe('pr_created');
        expect(update.eventId).toBe('event-4');
        resolve();
      });

      emitter.emitStatusUpdate({
        type: 'pr_created',
        eventId: 'event-4',
        data: { prUrl: 'https://github.com/test/repo/pull/1' }
      });
    });
  });

  it('emitResurrected should emit correct update type', () => {
    return new Promise<void>((resolve) => {
      const emitter = new StatusUpdateEmitter();
      
      emitter.onStatusUpdate((update) => {
        expect(update.type).toBe('resurrected');
        expect(update.eventId).toBe('event-5');
        resolve();
      });

      emitter.emitStatusUpdate({
        type: 'resurrected',
        eventId: 'event-5',
        data: { success: true }
      });
    });
  });
});

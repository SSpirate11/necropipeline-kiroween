# Spooky Notification System

This module provides themed notifications for pipeline resurrection events.

## Features

- **Success Notifications**: Spooky-themed messages for successful resurrections
- **Failure Notifications**: Themed messages for failed resurrection attempts
- **Progress Tracking**: Real-time progress updates during fix generation
- **WebSocket Integration**: Notifications are broadcast to connected clients

## Requirements

- 10.1: Success notifications with themed phrases
- 10.3: Progress events during fix generation
- 10.4: Themed failure messages

## Usage

### Success Notification

```typescript
import { emitSuccessNotification } from './notifications/index.js';

emitSuccessNotification(event, failure, fix, pr);
// Output: "Pipeline risen from the dead! workflow-name in repo has been resurrected."
```

### Failure Notification

```typescript
import { emitFailureNotification } from './notifications/index.js';

emitFailureNotification(event, failure, 'AI generation timeout');
// Output: "The dark magic was not strong enough. workflow-name in repo could not be resurrected."
```

### Progress Tracking

```typescript
import { ProgressTracker } from './notifications/index.js';

const tracker = new ProgressTracker(eventId, 5);

tracker.nextStep('Analyzing failure logs');      // 20% complete
tracker.nextStep('Fetching relevant code');      // 40% complete
tracker.nextStep('Generating fix with AI');      // 60% complete
tracker.nextStep('Validating fix patch');        // 80% complete
tracker.nextStep('Preparing pull request');      // 100% complete
tracker.complete();
```

## Themed Phrases

### Success Phrases
- "Pipeline risen from the dead"
- "The necromancer's spell succeeded"
- "The ancient ritual has brought life back to the code"
- And more...

### Failure Phrases
- "The dark magic was not strong enough"
- "The spell failed"
- "The spirits reject this offering"
- And more...

## Integration

Notifications are automatically broadcast via WebSocket to all connected dashboard clients. They also appear in console logs with appropriate emoji indicators:
- ✨ for success
- 💀 for failure
- 🔮 for progress

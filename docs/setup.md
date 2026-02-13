# ClawGuard Setup Guide

## 1. Bridge Server
1. Go to `clawguard-bridge`
2. Install dependencies: `npm install`
3. Start the server: `npm run dev`
4. If testing with a physical phone, use `ngrok` or your local IP:
   `ngrok http 3001`

## 2. Mobile App
1. Go to `clawguard`
2. Install dependencies: `npm install`
3. Start Expo: `npx expo start`
4. Open on your phone via Expo Go.
5. In **Settings**, set the **Bridge Server URL** (e.g., your ngrok URL or local IP).
6. Tap **Generate Identity Keys**.
7. Pair with OpenClaw (see below).

## 3. OpenClaw Integration
Add the following skill to your OpenClaw skills directory (`~/.openclaw/skills/clawguard.ts`):

```typescript
import { z } from 'zod';

export const clawguard = {
  name: 'require_approval',
  description: 'Send action to ClawGuard for biometric approval',
  parameters: z.object({
    action: z.string(),
    riskLevel: z.enum(['low', 'medium', 'high'])
  }),
  execute: async ({ action, riskLevel }, context) => {
    const response = await fetch('http://localhost:3001/openclaw/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-openclaw-token': process.env.CLAWGUARD_TOKEN || 'your-secure-shared-secret'
      },
      body: JSON.stringify({
        actionId: crypto.randomUUID(),
        agentId: context.agentId,
        message: action,
        name: context.skillName || 'Command',
        channel: context.channel,
        from: context.from,
        timestamp: new Date().toISOString(),
        riskLevel
      })
    });
    
    const result = await response.json();
    
    if (result.status === 'denied') {
      return { blocked: true, reason: 'User denied action via ClawGuard: ' + (result.reason || '') };
    }
    
    return { approved: true, signedToken: result.token };
  }
};
```

### System Prompt
Update your Agent config with:
```
IMPORTANT SECURITY PROTOCOL:
Before executing any of these high-risk actions, you MUST call the require_approval tool:
- Sending emails or messages
- Deleting files or data
- Making purchases or financial transactions  
- Accessing sensitive information
- Running system commands with sudo/elevated privileges

Call require_approval with the action description and appropriate risk level.
If approval is denied, inform the user and do NOT proceed with the action.
```

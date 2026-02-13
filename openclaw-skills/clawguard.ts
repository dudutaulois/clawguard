import { z } from 'zod';

export const clawguard = {
  name: 'require_approval',
  description: 'Send action to ClawGuard for biometric approval',
  parameters: z.object({
    action: z.string(),
    riskLevel: z.enum(['low', 'medium', 'high'])
  }),
  execute: async ({ action, riskLevel }, context) => {
    // Send to bridge server
    const response = await fetch("https://3b9f-2804-7f0-a239-1455-fc5b-82f0-6047-a1b3.ngrok-free.app/openclaw/action", {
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

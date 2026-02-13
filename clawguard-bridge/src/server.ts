
import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { saveDevice, getDevice, getAllDevices } from './devices';
import { verifyOpenClawSignature, verifyDeviceSignature } from './webhooks';
import { sendPushNotification } from './push';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const OPENCLAW_SECRET = process.env.OPENCLAW_WEBHOOK_SECRET || 'default-secret';

app.use(cors());
app.use(bodyParser.json());

// Device Registration (called by Mobile App to sync push token or initial pair)
app.post('/device/register', (req, res) => {
    const { deviceId, publicKey, name, pushToken } = req.body;

    if (!deviceId || !publicKey) {
        res.status(400).json({ error: 'Missing deviceId or publicKey' });
        return;
    }

    saveDevice({
        deviceId,
        publicKey,
        name: name || 'Unknown Device',
        pushToken,
        lastSeen: new Date().toISOString()
    });

    console.log(`Device registered: ${deviceId}`);
    res.json({ success: true });
});

// Update Push Token
app.post('/device/token', (req, res) => {
    const { deviceId, pushToken } = req.body;
    const device = getDevice(deviceId);

    if (device) {
        saveDevice({ ...device, pushToken });
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'Device not found' });
    }
});

// OpenClaw Action Hook
app.post('/openclaw/action', async (req, res) => {
    const signature = req.headers['x-openclaw-signature'] as string;
    const token = req.headers['x-openclaw-token'] as string;
    const action = req.body;

    // Verify OpenClaw request
    if (token !== OPENCLAW_SECRET) {
        // For MVP, simple token check if signature not implemented in OpenClaw yet
        // If signature provided, verify it
        if (signature && !verifyOpenClawSignature(action, signature, OPENCLAW_SECRET)) {
            res.status(401).json({ error: 'Invalid signature' });
            return;
        } else if (!signature && token !== OPENCLAW_SECRET) {
            // Fallback to token only
            res.status(401).json({ error: 'Invalid token' });
            return;
        }
    }

    console.log(`Received action: ${action.name} (${action.actionId})`);

    // Find target device (for MVP, broadcast to all or pick first)
    const devices = getAllDevices();
    if (devices.length === 0) {
        res.status(503).json({ error: 'No authentication devices registered' });
        return;
    }

    // In a real app, we'd map agentId to specific devices.
    // For MVP, we send to the most recently registered/seen device.
    const targetDevice = devices.sort((a, b) =>
        new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    )[0];

    // Send Push Notification
    await sendPushNotification(targetDevice.deviceId, action);

    // Return "pending" status to OpenClaw. OpenClaw might need to poll or wait for callback.
    // If OpenClaw waits synchronously (long-polling), we need to hold the request.
    // But the prompt implies OpenClaw sends a webhook to us.
    // The middleware Example in the prompt uses async/await fetch, so it waits for response.
    // BUT push notifications are async. 
    // Ideally, we should suspend the response using a pending status or hold the connection.
    // The Prompt's `execute` function awaits `fetch`. 
    // If we return immediately, the tool execution finishes.
    // The Prompt Middleware says: "const result = await response.json(); if (result.status === 'denied')..."
    // This implies the response from '/openclaw/action' MUST contain the approval result.
    // This means this endpoint must BLOCK until the user approves on the phone.
    // This is tricky with Push Notifications (user might take seconds).
    // Timeouts are crucial.

    // Let's implement Long Polling mechanism.
    const timeout = 60000; // 60s timeout
    const pollInterval = 1000;

    // Store the pending action in memory (or DB)
    pendingActions.set(action.actionId, {
        status: 'pending',
        timestamp: Date.now(),
        action: action // Store full action for polling
    });

    const checkStatus = async () => {
        return new Promise((resolve) => {
            const startTime = Date.now();

            const interval = setInterval(() => {
                const current = pendingActions.get(action.actionId);

                if (!current) {
                    clearInterval(interval);
                    resolve({ status: 'error', reason: 'Action lost' });
                    return;
                }

                if (current.status !== 'pending') {
                    clearInterval(interval);
                    resolve(current);
                    return;
                }

                if (Date.now() - startTime > timeout) {
                    clearInterval(interval);
                    pendingActions.delete(action.actionId);
                    resolve({ status: 'denied', reason: 'Timeout' });
                }
            }, pollInterval);
        });
    };

    try {
        const result = await checkStatus();
        res.json(result);
    } catch (e) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Store pending actions in memory for MVP
const pendingActions = new Map<string, { status: string; timestamp: number; action?: any; result?: any }>();

// Mobile App Response
app.post('/openclaw/response', (req, res) => {
    const { deviceId, signature, payload } = req.body;
    console.log(`Received response from device: ${deviceId} for action: ${payload?.actionId}`);

    const device = getDevice(deviceId);
    if (!device) {
        console.log(`Response Error: Device ${deviceId} not found in registry`);
        res.status(404).json({ error: 'Device not found' });
        return;
    }

    // Verify signature
    if (!verifyDeviceSignature(payload, signature, device.publicKey)) {
        res.status(401).json({ error: 'Invalid device signature' });
        return;
    }

    const { actionId, approved, signedToken } = payload;

    if (pendingActions.has(actionId)) {
        pendingActions.set(actionId, {
            status: approved ? 'approved' : 'denied',
            timestamp: Date.now(),
            result: { approved, signedToken }
        });
        console.log(`Action ${actionId} marked as ${approved ? 'approved' : 'denied'}`);
        res.json({ success: true });
    } else {
        console.log(`Response Error: Action ${actionId} not found or expired. Current pending: ${Array.from(pendingActions.keys())}`);
        res.status(404).json({ error: 'Action expired or not found' });
    }
});

// Polling for Mobile App (Fallback for Expo Go)
app.get('/openclaw/pending/:deviceId', (req, res) => {
    const { deviceId } = req.params;
    // For MVP, we return all pending actions as this is a single-user system.
    // In a real app, we would filter by deviceId.
    const actions = Array.from(pendingActions.entries())
        .filter(([_, data]) => data.status === 'pending')
        .map(([id, data]) => ({ actionId: id, ...data.action }));

    if (actions.length > 0) {
        console.log(`Polling: Sending ${actions.length} actions to device ${deviceId}`);
    }
    res.json({ actions });
});

app.listen(PORT, () => {
    console.log(`ClawGuard Bridge running on port ${PORT}`);
});

# 🦅 ClawGuard

> **Human-in-the-loop approval system for AI agents.**

AI agents are powerful, but they shouldn't operate without oversight. **ClawGuard** provides a biometric approval layer for high-risk actions being performed by your AI agents (like deleting files, sending emails, or executing system commands).

![ClawGuard Banner](assets/logo/banner.png)

## 🦞 Branding
ClawGuard's identity is built around the "Vigilant Lobster" - symbolizing the precision and protective hold required for safe AI autonomy. You can find our branding assets and guidelines in the [assets/logo](./assets/logo) directory.

## 🦞 Features

- **Biometric Security**: Approve or Deny agent actions using FaceID/TouchID.
- **Real-time Monitoring**: Get instant notifications of pending high-risk actions.
- **Risk Leveling**: Visual indicators for Low, Medium, and High risk operations.
- **Audit Trail**: Keep a history of every action approved or blocked.
- **Open Protocol**: Simple JSON-based webhook system to integrate with any agent framework.

## 📦 Project Structure

- `/clawguard`: The Expo React Native mobile application.
- `/clawguard-bridge`: Node.js Express server that bridges AI agents to your phone.
- `/openclaw-skills`: Example OpenClaw skill implementation.

## 🚀 Quick Start

### 1. Start the Bridge Server
```bash
cd clawguard-bridge
npm install
cp .env.example .env
npm run dev
```

### 2. Run the Mobile App
```bash
cd clawguard
npm install
# Start Expo (Scan QR with Expo Go)
npx expo start
```

### 3. Setup Your Agent
Integrate the OpenClaw skill into your agent. Use the Bridge Server URL (or an ngrok tunnel) in your agent configuration.

## 🛠️ Integration Example

Send a POST request to the bridge server:

```bash
curl -X POST https://your-bridge-url.com/openclaw/action \
  -H "Content-Type: application/json" \
  -d '{
    "actionId": "unique-id-123",
    "message": "⚠️ Delete all system logs from last week",
    "name": "Secure Deletion",
    "riskLevel": "high",
    "agentId": "agent-001"
  }'
```

The bridge server will block until you approve the action on your phone!

## 🛡️ Security

OpenClaw uses HMAC-SHA256 signing for all communications between the device and the bridge to ensure that responses cannot be forged.

## 🤝 Contributing

We love contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

Built with ❤️ for the AI community. **Stay in control.** 🦞

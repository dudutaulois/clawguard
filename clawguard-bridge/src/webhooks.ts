
import crypto from 'crypto';

// Verify HMAC signature from OpenClaw (shared secret)
export const verifyOpenClawSignature = (payload: any, signature: string, secret: string): boolean => {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    const expectedSignature = hmac.digest('hex');
    return signature === expectedSignature;
};

// Verify HMAC signature from Device (device secret/public key)
// In this implementation, the "public key" is actually a symmetric secret shared between device and server
// because RSA signatures in React Native are complex without native modules.
// For MVP, we treat "publicKey" as a device-generated high-entropy secret.
export const verifyDeviceSignature = (payload: any, signature: string, deviceSecret: string): boolean => {
    // Mobile app signs: sha256(JSON.stringify(payload) + secret)
    // Or simpler: hmac(payload, secret)
    // Let's stick to Node's crypto standard: HMAC-SHA256

    // The app will do: Crypto.digestStringAsync(SHA256, message + secret) 
    // Wait, standard HMAC is safer. Let's try to implement HMAC in the app if possible, 
    // or use the simple hash(message + secret) scheme as suggested in the prompt.

    // Prompt says: 
    // const signature = await Crypto.digestStringAsync(
    //   Crypto.CryptoDigestAlgorithm.SHA256,
    //   message + secret
    // );

    const message = JSON.stringify(payload);
    const hash = crypto.createHash('sha256');
    hash.update(message + deviceSecret);
    const expectedSignature = hash.digest('hex');

    return signature === expectedSignature;
};

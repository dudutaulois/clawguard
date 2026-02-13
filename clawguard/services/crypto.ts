
import * as Crypto from 'expo-crypto';

export const signPayload = async (payload: object, secret: string) => {
    const message = JSON.stringify(payload);
    const signature = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        message + secret
    );
    return signature;
};

export const generateDeviceKeys = async () => {
    const deviceId = Crypto.randomUUID();
    // Generate a long random string as "secret"
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    const secretKey = [...randomBytes].map(b => b.toString(16).padStart(2, '0')).join('');

    return {
        deviceId,
        publicKey: secretKey
    };
};

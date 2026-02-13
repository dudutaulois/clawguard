
import axios from 'axios';
import { useActionStore } from '../stores/actionStore';
import * as CryptoService from './crypto';

const getBaseUrl = () => {
    // In a real app, this should come from config or user input
    // For now, hardcode to localhost for emulator (10.0.2.2 for Android) or local IP for device
    // But since we are running on Expo Go on a real device often, we need the local IP.
    // The store has a serverUrl property.
    return useActionStore.getState().serverUrl;
};

export const registerDevice = async (displayId: string, publicKey: string, name: string, pushToken?: string) => {
    try {
        const response = await axios.post(`${getBaseUrl()}/device/register`, {
            deviceId: displayId,
            publicKey,
            name,
            pushToken
        });
        return response.data;
    } catch (error) {
        console.error("Registration error:", error);
        throw error;
    }
};

export const sendResponse = async (actionId: string, approved: boolean) => {
    const { deviceKeys } = useActionStore.getState();
    if (!deviceKeys) throw new Error("Device not paired");

    // Create payload
    const payload = {
        actionId,
        approved,
        signedToken: approved ? `approved-by-${deviceKeys.deviceId}` : null,
        timestamp: Date.now()
    };

    // Sign payload
    const signature = await CryptoService.signPayload(payload, deviceKeys.publicKey);

    // Send to bridge
    try {
        await axios.post(`${getBaseUrl()}/openclaw/response`, {
            deviceId: deviceKeys.deviceId,
            signature,
            payload
        });
        return true;
    } catch (error) {
        console.error("Response error:", error);
        return false;
    }
};

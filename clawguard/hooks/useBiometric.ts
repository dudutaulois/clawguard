
import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export const useBiometric = () => {
    const [isBiometricSupported, setIsBiometricSupported] = useState(false);

    useEffect(() => {
        (async () => {
            const compatible = await LocalAuthentication.hasHardwareAsync();
            setIsBiometricSupported(compatible);
        })();
    }, []);

    const authenticate = async (reason: string = 'Approve an action'): Promise<boolean> => {
        try {
            if (!isBiometricSupported) {
                // Fallback or dev mode bypass
                // For MVP, we alert if not supported, but allow bypass in dev if needed
                // Real app would pin fallback.
                return new Promise((resolve) => {
                    Alert.alert(
                        "Biometric Auth",
                        "Biometrics not available on this device/simulator. Approve?",
                        [
                            { text: "Deny", onPress: () => resolve(false), style: "cancel" },
                            { text: "Simulate Approve", onPress: () => resolve(true) }
                        ]
                    );
                });
            }

            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: reason,
                fallbackLabel: 'Use Passcode',
                disableDeviceFallback: false,
            });

            return result.success;
        } catch (error) {
            console.error(error);
            return false;
        }
    };

    return { authenticate, isBiometricSupported };
};

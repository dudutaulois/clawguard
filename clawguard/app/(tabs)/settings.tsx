
import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Alert, TextInput, ScrollView, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as Device from 'expo-device';
import { useActionStore } from '../../stores/actionStore';
import { generateDeviceKeys } from '../../services/crypto';
import { registerDevice } from '../../services/api';
import { useNotifications } from '../../hooks/useNotifications';

export default function SettingsScreen() {
    const { deviceKeys, setDeviceKeys, serverUrl, updateServerUrl } = useActionStore();
    const { expoPushToken } = useNotifications();
    const [showQR, setShowQR] = useState(false);
    const [inputUrl, setInputUrl] = useState(serverUrl);

    const handlePairing = async () => {
        try {
            if (!deviceKeys) {
                // Generate new keys
                const keys = await generateDeviceKeys();

                // Register with server
                // In local flow, user might need to scan FIRST, then we register?
                // Or we register first? 
                // The prompt says: "User scans this QR from OpenClaw web UI".
                // This implies the QR contains the keys.
                // We set keys locally first.
                setDeviceKeys({ ...keys, privateKey: 'unused' });
                setShowQR(true);

                // Optimistically try to register if server is reachable
                try {
                    await registerDevice(keys.deviceId, keys.publicKey, Device.modelName || "Expo Device", expoPushToken);
                    Alert.alert("Registered", "Device registered with bridge server.");
                } catch (e) {
                    Alert.alert("Offline Registration", "Could not reach bridge server directly. Use the QR code to pair via OpenClaw UI.");
                }

            } else {
                setShowQR(true);
            }
        } catch (e) {
            Alert.alert("Error", "Failed to generate keys.");
        }
    };

    const handleReset = () => {
        Alert.alert(
            "Reset Identity",
            "This will disconnect your device. You will need to re-pair.",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Reset", style: "destructive", onPress: () => {
                        setDeviceKeys(null);
                        setShowQR(false);
                    }
                }
            ]
        );
    };

    const handleSaveUrl = () => {
        updateServerUrl(inputUrl);
        Alert.alert("Success", "Server URL updated");
    };

    // QR Data: clawguard://pair?id={deviceId}&key={publicKey}&name={deviceName}
    const qrData = deviceKeys
        ? JSON.stringify({
            deviceId: deviceKeys.deviceId,
            publicKey: deviceKeys.publicKey,
            name: Device.modelName || "ClawGuard Device",
            pushToken: expoPushToken
        })
        : "";

    return (
        <View style={styles.container}>
            <Text style={styles.headerTitle}>Settings</Text>

            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Connection Settings */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Bridge Server</Text>
                    <TextInput
                        style={styles.input}
                        value={inputUrl}
                        onChangeText={setInputUrl}
                        placeholder="http://192.168.1.5:3001"
                        placeholderTextColor="#666"
                        autoCapitalize="none"
                    />
                    <TouchableOpacity style={styles.saveButton} onPress={handleSaveUrl}>
                        <Text style={styles.saveButtonText}>Save</Text>
                    </TouchableOpacity>
                </View>

                <View style={[styles.section, { marginBottom: 40 }]}>
                    <Text style={styles.sectionTitle}>Demo Tools</Text>
                    <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: '#FF9800', marginBottom: 12 }]}
                        onPress={() => {
                            useActionStore.getState().clearPendingActions();
                            Alert.alert("Success", "Pending actions cleared");
                        }}
                    >
                        <Ionicons name="flash-outline" size={20} color="#fff" />
                        <Text style={styles.actionButtonText}>Clear Stuck Actions</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.actionButton, styles.secondaryButton]}
                        onPress={() => {
                            useActionStore.getState().clearHistory();
                            Alert.alert("Success", "History cleared");
                        }}
                    >
                        <Ionicons name="refresh-outline" size={20} color="#fff" />
                        <Text style={styles.actionButtonText}>Clear History</Text>
                    </TouchableOpacity>
                </View>

                {/* Reset Section */}
                <View style={[styles.section, { marginBottom: 40, borderTopWidth: 1, borderTopColor: '#333', paddingTop: 20 }]}>
                    <Text style={styles.sectionTitle}>Device Identity</Text>

                    {deviceKeys ? (
                        <View style={styles.card}>
                            <View style={styles.row}>
                                <Ionicons name="phone-portrait-outline" size={24} color="#fff" />
                                <View style={styles.col}>
                                    <Text style={styles.cardTitle}>{Device.modelName || "Unknown Device"}</Text>
                                    <Text style={styles.cardSubtitle}>ID: {deviceKeys.deviceId.substring(0, 8)}...</Text>
                                </View>
                            </View>
                            <View style={styles.divider} />
                            <View style={styles.statusRow}>
                                <Text style={styles.statusLabel}>Status:</Text>
                                <View style={styles.badge}>
                                    <Text style={styles.badgeText}>PAIRED</Text>
                                </View>
                            </View>
                        </View>
                    ) : (
                        <Text style={styles.infoText}>Device not paired. Generate keys to start.</Text>
                    )}

                    <TouchableOpacity
                        style={[styles.actionButton, !deviceKeys ? styles.primaryButton : styles.secondaryButton]}
                        onPress={handlePairing}
                    >
                        <Ionicons name={deviceKeys ? "qr-code" : "key"} size={20} color="#fff" />
                        <Text style={styles.actionButtonText}>
                            {deviceKeys ? "Show Pairing QR" : "Generate Identity Keys"}
                        </Text>
                    </TouchableOpacity>

                    {deviceKeys && (
                        <TouchableOpacity style={[styles.actionButton, styles.dangerButton]} onPress={handleReset}>
                            <Ionicons name="trash-outline" size={20} color="#ff4444" />
                            <Text style={[styles.actionButtonText, { color: '#ff4444' }]}>Reset Identity</Text>
                        </TouchableOpacity>
                    )}
                </View>

            </ScrollView>

            {/* QR Modal */}
            <Modal visible={showQR} animationType="slide" presentationStyle="pageSheet">
                <View style={styles.modalContainer}>
                    <Text style={styles.modalTitle}>Scan to Pair</Text>
                    <Text style={styles.modalSubtitle}>Scan this code in your OpenClaw Dashboard</Text>

                    <View style={styles.qrContainer}>
                        {qrData ? (
                            <QRCode value={qrData} size={250} backgroundColor="#fff" color="#000" />
                        ) : null}
                    </View>

                    <TouchableOpacity style={styles.closeButton} onPress={() => setShowQR(false)}>
                        <Text style={styles.closeButtonText}>Close</Text>
                    </TouchableOpacity>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
        paddingTop: 60,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
        marginLeft: 20,
        marginBottom: 20,
    },
    scrollContent: {
        padding: 20,
    },
    section: {
        marginBottom: 32,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#888',
        marginBottom: 12,
        marginTop: 10,
    },
    input: {
        backgroundColor: '#1E1E1E',
        color: '#fff',
        padding: 16,
        borderRadius: 12,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#333',
        marginBottom: 12,
    },
    saveButton: {
        alignSelf: 'flex-end',
        backgroundColor: '#333',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    saveButtonText: {
        color: '#fff',
        fontWeight: '600',
    },
    card: {
        backgroundColor: '#1E1E1E',
        borderRadius: 16,
        padding: 20,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#333',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    col: {
        marginLeft: 16,
    },
    cardTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    cardSubtitle: {
        color: '#888',
        fontSize: 14,
    },
    divider: {
        height: 1,
        backgroundColor: '#333',
        marginVertical: 12,
    },
    statusRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    statusLabel: {
        color: '#888',
    },
    badge: {
        backgroundColor: 'rgba(76, 175, 80, 0.2)',
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: 100,
        borderWidth: 1,
        borderColor: '#4CAF50',
    },
    badgeText: {
        color: '#4CAF50',
        fontSize: 12,
        fontWeight: 'bold',
    },
    infoText: {
        color: '#666',
        marginBottom: 16,
        fontStyle: 'italic',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        gap: 8,
    },
    primaryButton: {
        backgroundColor: '#6C63FF',
    },
    secondaryButton: {
        backgroundColor: '#333',
    },
    dangerButton: {
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderWidth: 1,
        borderColor: 'rgba(244, 67, 54, 0.3)',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#121212',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    modalSubtitle: {
        fontSize: 16,
        color: '#888',
        marginBottom: 40,
    },
    qrContainer: {
        padding: 24,
        backgroundColor: '#fff',
        borderRadius: 20,
        marginBottom: 40,
    },
    closeButton: {
        paddingVertical: 16,
        paddingHorizontal: 32,
        backgroundColor: '#333',
        borderRadius: 100,
    },
    closeButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});

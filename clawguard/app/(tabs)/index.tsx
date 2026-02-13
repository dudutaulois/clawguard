
import React, { useEffect, useState } from 'react';
import {
    StyleSheet, View, Text, TouchableOpacity, ScrollView,
    Modal, ActivityIndicator, Alert, Platform
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Action, useActionStore } from '../../stores/actionStore';
import { useBiometric } from '../../hooks/useBiometric';
import { useNotifications } from '../../hooks/useNotifications';
import { sendResponse, registerDevice } from '../../services/api';
import * as Notifications from 'expo-notifications';

export default function RequestsScreen() {
    const { pendingActions, processAction, deviceKeys } = useActionStore();
    const { authenticate } = useBiometric();
    const { expoPushToken } = useNotifications();
    const [processingId, setProcessingId] = useState<string | null>(null);

    console.log("Current pending actions:", pendingActions.length);
    console.log("Device paired:", !!deviceKeys);
    pendingActions.forEach(a => console.log(" - Action:", a.actionId, a.name));

    // Sync push token if changed
    useEffect(() => {
        if (deviceKeys && expoPushToken) {
            // Ideally trigger API update here
            // registerDevice(deviceKeys.deviceId, deviceKeys.publicKey, "Updated Token", expoPushToken);
        }
    }, [expoPushToken, deviceKeys]);

    const handleAction = async (actionId: string, approve: boolean) => {
        setProcessingId(actionId);

        // Biometric Auth
        const authenticated = await authenticate(approve ? "Confirm Approval" : "Confirm Denial");

        if (!authenticated) {
            setProcessingId(null);
            return;
        }

        try {
            // Send to server
            const success = await sendResponse(actionId, approve);

            if (success) {
                processAction(actionId, approve);
                Alert.alert(approve ? "Action Approved" : "Action Denied", "Response sent to OpenClaw Agent.");
            } else {
                Alert.alert("Error", "Failed to send response to server. Check connection.");
            }
        } catch (e) {
            Alert.alert("Error", "An unexpected error occurred.");
        } finally {
            setProcessingId(null);
        }
    };

    const getRiskColor = (level: string) => {
        switch (level) {
            case 'high': return ['#FF4B4B', '#990000'];
            case 'medium': return ['#FFA500', '#FF8C00'];
            case 'low': return ['#4CAF50', '#2E7D32'];
            default: return ['#6C63FF', '#4834D4'];
        }
    };

    if (!deviceKeys) {
        return (
            <View style={styles.container}>
                <View style={styles.centerContent}>
                    <Ionicons name="qr-code-outline" size={80} color="#6C63FF" />
                    <Text style={styles.title}>Welcome to ClawGuard</Text>
                    <Text style={styles.subtitle}>Go to Settings to pair this device with OpenClaw.</Text>
                </View>
            </View>
        );
    }

    if (pendingActions.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.centerContent}>
                    <Ionicons name="shield-checkmark" size={120} color="#4CAF50" />
                    <Text style={styles.title}>All Secured</Text>
                    <Text style={styles.subtitle}>No pending actions requiring approval.</Text>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#FF4B4B', '#992B2B']}
                style={styles.header}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
            >
                <View style={styles.headerContent}>
                    <Ionicons name="shield-checkmark" size={32} color="#fff" />
                    <Text style={styles.headerTitle}>ClawGuard</Text>
                </View>
                <Text style={styles.headerSubtitle}>Security Guard</Text>
            </LinearGradient>

            <ScrollView contentContainerStyle={styles.scrollContent}>
                {pendingActions.map((action) => (
                    <View key={action.actionId} style={styles.cardContainer}>
                        <LinearGradient
                            colors={getRiskColor(action.riskLevel) as [string, string]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.riskBadge}
                        >
                            <Text style={styles.riskText}>{action.riskLevel.toUpperCase()} RISK</Text>
                        </LinearGradient>

                        <View style={styles.cardContent}>
                            <View style={styles.actionHeader}>
                                <Ionicons name="hardware-chip-outline" size={24} color="#fff" />
                                <Text style={styles.agentName}>{action.name}</Text>
                            </View>

                            <Text style={styles.message}>{action.message}</Text>

                            <View style={styles.metaRow}>
                                <Text style={styles.metaText}>From: {action.channel} • {new Date(action.timestamp).toLocaleTimeString()}</Text>
                            </View>

                            <View style={styles.buttonRow}>
                                <TouchableOpacity
                                    style={[styles.button, styles.denyButton]}
                                    onPress={() => handleAction(action.actionId, false)}
                                    disabled={!!processingId}
                                >
                                    <Ionicons name="close-circle" size={24} color="#fff" />
                                    <Text style={styles.buttonText}>Deny</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[styles.button, styles.approveButton]}
                                    onPress={() => handleAction(action.actionId, true)}
                                    disabled={!!processingId}
                                >
                                    {processingId === action.actionId ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <>
                                            <Ionicons name="checkmark-circle" size={24} color="#fff" />
                                            <Text style={styles.buttonText}>Approve</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                ))}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#121212',
        paddingTop: 60,
    },
    centerContent: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    header: {
        paddingTop: 60,
        paddingBottom: 30,
        paddingHorizontal: 20,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: -1,
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 16,
        marginTop: 4,
        fontWeight: '500',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginTop: 20,
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        marginTop: 10,
        textAlign: 'center',
    },
    scrollContent: {
        padding: 20,
        paddingBottom: 100,
    },
    cardContainer: {
        backgroundColor: '#1E1E1E',
        borderRadius: 24,
        marginBottom: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#333',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
        elevation: 10,
    },
    riskBadge: {
        paddingVertical: 6,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    riskText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    cardContent: {
        padding: 20,
    },
    actionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    agentName: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
        marginLeft: 10,
    },
    message: {
        color: '#ddd',
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 16,
    },
    metaRow: {
        marginBottom: 20,
    },
    metaText: {
        color: '#666',
        fontSize: 12,
    },
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    button: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 12,
        gap: 8,
    },
    approveButton: {
        backgroundColor: '#10B981', // Emerald green
    },
    denyButton: {
        backgroundColor: '#FF4B4B', // Lobster red
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});

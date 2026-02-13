
import React from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useActionStore } from '../../stores/actionStore';

export default function HistoryScreen() {
    const { history } = useActionStore();

    return (
        <View style={styles.container}>
            <Text style={styles.headerTitle}>Action History</Text>
            <ScrollView contentContainerStyle={styles.scrollContent}>
                {history.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons name="time-outline" size={60} color="#444" />
                        <Text style={styles.emptyText}>No history yet.</Text>
                    </View>
                ) : (
                    history.map((action, index) => (
                        <View key={`${action.actionId}-${index}`} style={styles.item}>
                            <View style={styles.iconCol}>
                                <Ionicons
                                    name={action.status === 'approved' ? 'checkmark-circle' : 'close-circle'}
                                    size={32}
                                    color={action.status === 'approved' ? '#4CAF50' : '#F44336'}
                                />
                            </View>
                            <View style={styles.infoCol}>
                                <Text style={styles.actionName}>{action.name}</Text>
                                <Text style={styles.actionMessage} numberOfLines={2}>{action.message}</Text>
                                <Text style={styles.timestamp}>
                                    {new Date(action.processedAt || action.timestamp).toLocaleString()}
                                </Text>
                            </View>
                        </View>
                    ))
                )}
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
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
        marginLeft: 20,
        marginBottom: 20,
    },
    scrollContent: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 100,
    },
    emptyText: {
        color: '#666',
        marginTop: 16,
        fontSize: 16,
    },
    item: {
        flexDirection: 'row',
        backgroundColor: '#1E1E1E',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        borderLeftWidth: 4,
        borderLeftColor: '#333', // Default, overridden by status if dynamic style used (simplified here)
    },
    iconCol: {
        marginRight: 16,
        justifyContent: 'center',
    },
    infoCol: {
        flex: 1,
    },
    actionName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    actionMessage: {
        color: '#aaa',
        fontSize: 14,
        marginBottom: 8,
    },
    timestamp: {
        color: '#666',
        fontSize: 12,
    },
});

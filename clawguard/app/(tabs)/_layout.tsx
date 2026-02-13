
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from 'react-native';

export default function TabLayout() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: isDark ? '#121212' : '#ffffff',
                    borderTopColor: isDark ? '#333' : '#eee',
                    backgroundColor: '#1A1A1A',
                    borderTopColor: '#333',
                    height: 60,
                    paddingBottom: 8,
                },
            }}>
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Requests',
                    tabBarIcon: ({ color }) => <Ionicons name="shield-checkmark" size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="history"
                options={{
                    title: 'History',
                    tabBarIcon: ({ color }) => <Ionicons name="list" size={24} color={color} />,
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    title: 'Settings',
                    tabBarIcon: ({ color }) => <Ionicons name="options" size={24} color={color} />,
                }}
            />
        </Tabs>
    );
}

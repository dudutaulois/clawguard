
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Action {
    actionId: string;
    agentId: string;
    message: string;
    name: string;
    channel: string;
    from?: string;
    timestamp: string;
    riskLevel: 'low' | 'medium' | 'high';
    status: 'pending' | 'approved' | 'denied';
    processedAt?: string;
}

interface ActionState {
    pendingActions: Action[];
    history: Action[];
    deviceKeys: {
        deviceId: string;
        publicKey: string; // Secret used for HMAC in this MVP
        privateKey?: string; // Not used for HMAC but good to have constraint
    } | null;
    serverUrl: string;

    addAction: (action: Action) => void;
    processAction: (actionId: string, approved: boolean) => void;
    setDeviceKeys: (keys: ActionState['deviceKeys']) => void;
    updateServerUrl: (url: string) => void;
    clearHistory: () => void;
    clearPendingActions: () => void;
}

export const useActionStore = create<ActionState>()(
    persist(
        (set, get) => ({
            pendingActions: [],
            history: [],
            deviceKeys: null,
            serverUrl: 'https://3b9f-2804-7f0-a239-1455-fc5b-82f0-6047-a1b3.ngrok-free.app', // ngrok tunnel

            addAction: (action) => set((state) => ({
                pendingActions: [...state.pendingActions, { ...action, status: 'pending' }]
            })),

            processAction: (actionId, approved) => set((state) => {
                const actionIndex = state.pendingActions.findIndex(a => a.actionId === actionId);
                if (actionIndex === -1) return state;

                const action = state.pendingActions[actionIndex];
                const processedAction: Action = {
                    ...action,
                    status: (approved ? 'approved' : 'denied') as Action['status'],
                    processedAt: new Date().toISOString()
                };

                return {
                    pendingActions: state.pendingActions.filter(a => a.actionId !== actionId),
                    history: [processedAction, ...state.history].slice(0, 50) // Keep last 50
                };
            }),

            setDeviceKeys: (keys) => set({ deviceKeys: keys }),
            updateServerUrl: (url: string) => set({ serverUrl: url }),

            clearHistory: () => set({ history: [] }),
            clearPendingActions: () => set({ pendingActions: [] }),
        }),
        {
            name: 'clawguard-storage',
            storage: createJSONStorage(() => AsyncStorage),
        }
    )
);

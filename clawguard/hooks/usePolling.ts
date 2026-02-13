
import { useEffect } from 'react';
import axios from 'axios';
import { useActionStore } from '../stores/actionStore';

export const usePolling = () => {
    const { deviceKeys, serverUrl, addAction, pendingActions } = useActionStore();

    useEffect(() => {
        if (!deviceKeys) return;

        const poll = async () => {
            try {
                const response = await axios.get(`${serverUrl}/openclaw/pending/${deviceKeys.deviceId}`);
                const { actions } = response.data;

                if (actions && actions.length > 0) {
                    actions.forEach((newAction: any) => {
                        // Check if already in pendingActions store
                        const exists = pendingActions.some(a => a.actionId === newAction.actionId);
                        if (!exists) {
                            addAction(newAction);
                            console.log("Action received via polling:", newAction.name);
                        }
                    });
                }
            } catch (error) {
                // Silent error for polling to avoid UI jitter
                // console.log("Polling error:", error);
            }
        };

        // Poll every 3 seconds
        const interval = setInterval(poll, 3000);

        // Initial poll
        poll();

        return () => clearInterval(interval);
    }, [deviceKeys, serverUrl, addAction, pendingActions]);
};

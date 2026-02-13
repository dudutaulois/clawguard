
import { Expo } from 'expo-server-sdk';
import { getDevice } from './devices';

const expo = new Expo();

export const sendPushNotification = async (deviceId: string, action: any) => {
    const device = getDevice(deviceId);
    if (!device || !device.pushToken) {
        console.log(`No push token for device ${deviceId}`);
        return;
    }

    if (!Expo.isExpoPushToken(device.pushToken)) {
        console.error(`Push token ${device.pushToken} is not a valid Expo push token`);
        return;
    }

    const messages = [{
        to: device.pushToken,
        sound: 'default',
        title: `Action Request: ${action.name}`,
        body: action.message,
        data: { actionId: action.actionId, ...action },
        priority: 'high' as const,
        channelId: 'action-requests',
    }];

    try {
        const chunks = expo.chunkPushNotifications(messages);
        for (const chunk of chunks) {
            await expo.sendPushNotificationsAsync(chunk);
        }
        console.log(`Push sent to ${deviceId}`);
    } catch (error) {
        console.error('Error sending push:', error);
    }
};


import fs from 'fs';
import path from 'path';

interface Device {
  deviceId: string;
  publicKey: string;
  name: string;
  pushToken?: string;
  lastSeen: string;
}

const DATA_FILE = path.join(__dirname, '../data/devices.json');

// Ensure data directory exists
if (!fs.existsSync(path.dirname(DATA_FILE))) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
}
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, '{}');
}

export const getDevice = (deviceId: string): Device | null => {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  return data[deviceId] || null;
};

export const saveDevice = (device: Device) => {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  data[device.deviceId] = {
    ...device,
    lastSeen: new Date().toISOString()
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

export const getAllDevices = (): Device[] => {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  return Object.values(data);
};

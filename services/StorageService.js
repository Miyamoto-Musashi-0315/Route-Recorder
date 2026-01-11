import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const ROUTES_KEY = 'saved_routes';

export const saveRoute = async (routeData) => {
    try {
        const existingRoutesJson = await AsyncStorage.getItem(ROUTES_KEY);
        const existingRoutes = existingRoutesJson ? JSON.parse(existingRoutesJson) : [];

        // Add new route to the beginning of the list
        const newRoutes = [routeData, ...existingRoutes];

        await AsyncStorage.setItem(ROUTES_KEY, JSON.stringify(newRoutes));
        return true;
    } catch (e) {
        console.error('Error saving route', e);
        return false;
    }
};

export const getRoutes = async () => {
    try {
        const routesJson = await AsyncStorage.getItem(ROUTES_KEY);
        return routesJson ? JSON.parse(routesJson) : [];
    } catch (e) {
        console.error('Error getting routes', e);
        return [];
    }
};

export const deleteRoute = async (routeId) => {
    try {
        const existingRoutesJson = await AsyncStorage.getItem(ROUTES_KEY);
        let existingRoutes = existingRoutesJson ? JSON.parse(existingRoutesJson) : [];
        existingRoutes = existingRoutes.filter(r => r.id !== routeId);
        await AsyncStorage.setItem(ROUTES_KEY, JSON.stringify(existingRoutes));
        return true;
    } catch (e) {
        console.error('Error deleting route', e);
        return false;
    }
};

const createGPXString = (route) => {
    const points = route.points.map(p =>
        `      <trkpt lat="${p.latitude}" lon="${p.longitude}">
        <time>${new Date(p.timestamp).toISOString()}</time>
      </trkpt>`
    ).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="RouteRecorder">
  <metadata>
    <name>${route.name}</name>
    <time>${new Date(route.createdAt).toISOString()}</time>
  </metadata>
  <trk>
    <name>${route.name}</name>
    <trkseg>
${points}
    </trkseg>
  </trk>
</gpx>`;
};

export const shareRouteAsGPX = async (route) => {
    try {
        const isAvailable = await Sharing.isAvailableAsync();
        if (!isAvailable) {
            alert("Sharing is not available on this device");
            return;
        }

        const gpxContent = createGPXString(route);
        // Create a temporary file
        const filename = `${route.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.gpx`;
        const fileUri = FileSystem.documentDirectory + filename;

        await FileSystem.writeAsStringAsync(fileUri, gpxContent, { encoding: 'utf8' });

        await Sharing.shareAsync(fileUri, {
            mimeType: 'application/gpx+xml',
            dialogTitle: `Share GPX File: ${route.name}`,
            UTI: 'com.topografix.gpx' // for iOS
        });
    } catch (e) {
        console.error("Error sharing GPX", e);
    }
};

// Helper to parse GPX XML manually to avoid external dependencies for MVP
export const parseGPX = (gpxContent) => {
    try {
        const nameMatch = gpxContent.match(/<name>(.*?)<\/name>/);
        const name = nameMatch ? nameMatch[1] : `Imported Route ${new Date().toLocaleDateString()}`;

        // Simple regex to find trkpt
        const points = [];
        const regex = /<trkpt lat="([-0-9.]+)" lon="([-0-9.]+)">/g;
        let match;

        while ((match = regex.exec(gpxContent)) !== null) {
            points.push({
                latitude: parseFloat(match[1]),
                longitude: parseFloat(match[2]),
                timestamp: Date.now()
            });
        }

        if (points.length === 0) return null;

        return {
            id: Date.now().toString(),
            name: name,
            duration: 0,
            createdAt: Date.now(),
            points: points
        };
    } catch (e) {
        console.error("Error parsing GPX", e);
        return null;
    }
};

export const importRouteFromGPX = async (uri) => {
    try {
        const content = await FileSystem.readAsStringAsync(uri, { encoding: 'utf8' });
        const routeData = parseGPX(content);

        if (routeData) {
            return await saveRoute(routeData);
        }
    } catch (e) {
        console.error("Import failed", e);
    }
    return false;
};

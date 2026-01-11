import * as Location from 'expo-location';

let locationSubscription = null;

export const requestPermissions = async () => {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
        return false;
    }
    return true;
};

export const startRecording = async (callback) => {
    // Config for high accuracy and distance filter to reduce noise
    locationSubscription = await Location.watchPositionAsync(
        {
            accuracy: Location.Accuracy.High,
            distanceInterval: 5, // Receive updates only when moved 5 meters
            timeInterval: 1000, // Optional: Update at least every second if moving
        },
        (location) => {
            callback(location);
        }
    );
};

export const stopRecording = () => {
    if (locationSubscription) {
        locationSubscription.remove();
        locationSubscription = null;
    }
};

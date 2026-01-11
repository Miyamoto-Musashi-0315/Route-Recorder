import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';
import HomeScreen from './screens/HomeScreen';
import RecordingScreen from './screens/RecordingScreen';
import RouteDetailScreen from './screens/RouteDetailScreen';
import { importRouteFromGPX } from './services/StorageService';

const Stack = createNativeStackNavigator();

export default function App() {

    useEffect(() => {
        // Handle deep links (File sharing)
        const handleDeepLink = async (event) => {
            let data = event.url;
            if (data && (data.endsWith('.gpx') || data.startsWith('file://') || data.startsWith('content://'))) {
                try {
                    const success = await importRouteFromGPX(data);
                    if (success) {
                        Alert.alert("Route Imported", "The route has been added to your collection!");
                        // We could navigate to Home here but usually we handle navigation state via ref if needed. 
                        // For now, simpler is better.
                    } else {
                        Alert.alert("Import Failed", "Could not parse the GPX file.");
                    }
                } catch (e) {
                    Alert.alert("Error", "An unexpected error occurred during import.");
                }
            }
        };

        // Check if app was opened with a link
        Linking.getInitialURL().then(url => {
            if (url) {
                handleDeepLink({ url });
            }
        });

        // Listen for incoming links while app is foregrounded
        const subscription = Linking.addEventListener('url', handleDeepLink);

        return () => {
            subscription.remove();
        };
    }, []);

    return (
        <NavigationContainer>
            <Stack.Navigator initialRouteName="Home">
                <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Route Recorder' }} />
                <Stack.Screen name="Recording" component={RecordingScreen} options={{ title: 'Recording Route' }} />
                <Stack.Screen name="RouteDetail" component={RouteDetailScreen} options={{ title: 'Route Detail' }} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}

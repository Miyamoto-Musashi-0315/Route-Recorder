import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Button, Dimensions, Alert, TouchableOpacity } from 'react-native';
import LeafletMap from '../components/LeafletMap';
import * as Location from 'expo-location';
import { deleteRoute, shareRouteAsGPX } from '../services/StorageService';

export default function RouteDetailScreen({ route, navigation }) {
    const { route: routeData } = route.params;

    const [isNavigating, setIsNavigating] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);
    const [currentLocation, setCurrentLocation] = useState(null);
    const locationSubscription = useRef(null);

    useEffect(() => {
        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            locationSubscription.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 1000,
                    distanceInterval: 1,
                },
                (location) => {
                    setCurrentLocation({
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        heading: location.coords.heading,
                    });
                }
            );
        })();

        return () => {
            if (locationSubscription.current) {
                locationSubscription.current.remove();
            }
        };
    }, []);


    const handleDelete = () => {
        Alert.alert(
            "Delete Route",
            "Are you sure you want to delete this route?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete", style: "destructive", onPress: async () => {
                        const success = await deleteRoute(routeData.id);
                        if (success) {
                            navigation.navigate('Home');
                        }
                    }
                }
            ]
        );
    };

    const handleStartNavigation = async () => {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert("Permission Denied", "Location permission is needed for navigation.");
            return;
        }
        setIsNavigating(true);
        setIsFollowing(true);
    };

    const handleStopNavigation = () => {
        setIsNavigating(false);
        setIsFollowing(false);
        // Re-center on the route after stopping
        // Re-center logic should be handled by updating state passed to LeafletMap if needed
        // For now LeafletMap will auto-follow if followsUserLocation is toggled on/off, 
        // effectively handling the 'view switch' logic.
    };

    const handleRecenter = () => {
        setIsFollowing(true);
    };

    return (
        <View style={styles.container}>
            <LeafletMap
                route={routeData}
                userLocation={currentLocation}
                showsUserLocation={true}
                followsUserLocation={isNavigating && isFollowing}
                onMapDragged={() => {
                    if (isNavigating) {
                        setIsFollowing(false);
                    }
                }}
            />

            {!isNavigating ? (
                <View style={styles.overlay}>
                    <Text style={styles.title}>{routeData.name}</Text>
                    <Text>Duration: {Math.floor(routeData.duration / 60)}m {routeData.duration % 60}s</Text>

                    <View style={styles.buttonGroup}>
                        <TouchableOpacity style={[styles.button, styles.navButton]} onPress={handleStartNavigation}>
                            <Text style={styles.buttonText}>Start Navigation</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.actionsContainer}>
                        <Button title="Share GPX" onPress={() => shareRouteAsGPX(routeData)} />
                        <View style={{ width: 20 }} />
                        <Button title="Delete" color="red" onPress={handleDelete} />
                    </View>
                </View>
            ) : (
                <View style={styles.navOverlay}>
                    {!isFollowing && (
                        <TouchableOpacity style={styles.recenterButton} onPress={handleRecenter}>
                            <Text style={styles.recenterText}>Re-center</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={[styles.button, styles.stopButton]} onPress={handleStopNavigation}>
                        <Text style={styles.buttonText}>Exit Navigation</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
    },
    overlay: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        right: 20,
        backgroundColor: 'white',
        padding: 20,
        borderRadius: 15,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    },
    navOverlay: {
        position: 'absolute',
        bottom: 50,
        left: 20,
        right: 20,
        alignItems: 'center',
    },
    recenterButton: {
        backgroundColor: 'white',
        position: 'absolute',
        bottom: 120, // Positioned above the exit button
        alignSelf: 'center',
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
        marginBottom: 10,
    },
    recenterText: {
        color: '#007AFF',
        fontWeight: 'bold',
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 5
    },
    buttonGroup: {
        marginTop: 20,
        marginBottom: 15,
    },
    actionsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    button: {
        paddingVertical: 15,
        paddingHorizontal: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    navButton: {
        backgroundColor: '#007AFF', // Blue
    },
    stopButton: {
        backgroundColor: '#FF3B30', // Red
        width: '60%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },
    buttonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    }
});

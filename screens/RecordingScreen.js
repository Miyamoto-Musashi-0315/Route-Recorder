import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Button, Alert, Dimensions, Modal, TextInput, TouchableOpacity } from 'react-native';
import LeafletMap from '../components/LeafletMap';
import * as Location from 'expo-location';
import { requestPermissions, startRecording, stopRecording } from '../services/LocationService';
import { saveRoute } from '../services/StorageService';

export default function RecordingScreen({ navigation }) {
    const [locations, setLocations] = useState([]);
    const [isRecording, setIsRecording] = useState(false);
    const [duration, setDuration] = useState(0);
    const [modalVisible, setModalVisible] = useState(false);
    const [routeName, setRouteName] = useState('');


    const timerRef = useRef(null);

    const [userLocation, setUserLocation] = useState(null);
    const locationSubscription = useRef(null);

    useEffect(() => {
        // Initial permission check and continuous tracking
        (async () => {
            const hasPermission = await requestPermissions();
            if (!hasPermission) {
                Alert.alert('Permission denied', 'Location permission is required to record routes.');
                navigation.goBack();
                return;
            }

            // Start watching position for live map updates
            locationSubscription.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.High,
                    timeInterval: 1000,
                    distanceInterval: 1,
                },
                (location) => {
                    setUserLocation({
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        heading: location.coords.heading,
                    });
                }
            );
        })();

        return () => {
            if (isRecording) {
                stopRecording();
            }
            if (timerRef.current) clearInterval(timerRef.current);
            if (locationSubscription.current) {
                locationSubscription.current.remove();
            }
        };
    }, []);

    const handleStart = async () => {
        await startRecording((location) => {
            const coords = {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
                timestamp: location.timestamp,
            };

            setLocations(prev => [...prev, coords]);

            // Map updates are handled via props in LeafletMap
        });

        setIsRecording(true);
        timerRef.current = setInterval(() => {
            setDuration(prev => prev + 1);
        }, 1000);
    };

    const handleStop = () => {
        stopRecording();
        if (timerRef.current) clearInterval(timerRef.current);
        setIsRecording(false);

        if (locations.length === 0) {
            Alert.alert("No Data", "No location points recorded.");
            return;
        }

        setModalVisible(true);
    };

    const handleSave = async () => {
        const nameToSave = routeName.trim() || `My Route ${new Date().toLocaleDateString()}`;
        const routeData = {
            id: Date.now().toString(),
            name: nameToSave,
            duration: duration,
            createdAt: Date.now(),
            points: locations
        };

        const success = await saveRoute(routeData);
        setModalVisible(false);

        if (success) {
            Alert.alert("Success", "Route saved successfully!", [
                { text: "OK", onPress: () => navigation.navigate('Home') }
            ]);
        } else {
            Alert.alert("Error", "Failed to save route.");
        }
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    return (
        <View style={styles.container}>
            <LeafletMap
                locations={locations}
                userLocation={userLocation}
                showsUserLocation={true}
                followsUserLocation={true}
            />

            <View style={styles.overlay}>
                <View style={styles.stats}>
                    <Text style={styles.statText}>Time: {formatTime(duration)}</Text>
                </View>

                {!isRecording ? (
                    <Button title="Start Recording" onPress={handleStart} />
                ) : (
                    <Button title="Stop Recording" onPress={handleStop} color="red" />
                )}
            </View>

            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalView}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Save Route</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Enter route name"
                            value={routeName}
                            onChangeText={setRouteName}
                        />
                        <View style={styles.modalButtons}>
                            <Button title="Cancel" onPress={() => setModalVisible(false)} color="gray" />
                            <Button title="Save" onPress={handleSave} />
                        </View>
                    </View>
                </View>
            </Modal>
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
        bottom: 50,
        left: 20,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: 20,
        borderRadius: 10,
        elevation: 5,
    },
    stats: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statText: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    modalView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'rgba(0,0,0,0.5)'
    },
    modalContent: {
        backgroundColor: "white",
        borderRadius: 20,
        padding: 35,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '80%'
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15
    },
    input: {
        height: 40,
        borderColor: 'gray',
        borderWidth: 1,
        width: '100%',
        marginBottom: 20,
        paddingHorizontal: 10,
        borderRadius: 5
    },
    modalButtons: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        width: '100%'
    }
});

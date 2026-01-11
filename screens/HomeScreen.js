import React, { useState, useEffect } from 'react';
import { View, Text, Button, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { getRoutes } from '../services/StorageService';
import { format } from 'date-fns';

export default function HomeScreen({ navigation }) {
    const [routes, setRoutes] = useState([]);
    const isFocused = useIsFocused(); // Refresh when screen comes into focus

    useEffect(() => {
        if (isFocused) {
            loadRoutes();
        }
    }, [isFocused]);

    const loadRoutes = async () => {
        const savedRoutes = await getRoutes();
        setRoutes(savedRoutes);
    };

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}m ${secs}s`;
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Your Routes</Text>

            <View style={styles.buttonContainer}>
                <Button
                    title="Start New Recording"
                    onPress={() => navigation.navigate('Recording')}
                />
            </View>

            <FlatList
                data={routes}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.item}
                        onPress={() => navigation.navigate('RouteDetail', { route: item })}
                    >
                        <View>
                            <Text style={styles.routeName}>{item.name}</Text>
                            <Text style={styles.routeDate}>{format(new Date(item.createdAt), 'PPpp')}</Text>
                        </View>
                        <Text style={styles.routeDuration}>{formatDuration(item.duration)}</Text>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.empty}>No routes saved yet.</Text>}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
    },
    buttonContainer: {
        marginBottom: 20,
    },
    item: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#f9f9f9',
        marginBottom: 10,
        borderRadius: 8,
    },
    routeName: {
        fontSize: 16,
        fontWeight: 'bold',
    },
    routeDate: {
        fontSize: 12,
        color: '#666',
    },
    routeDuration: {
        fontWeight: 'bold',
        color: '#444'
    },
    empty: {
        marginTop: 20,
        textAlign: 'center',
        color: '#888',
    }
});

import React, { useRef, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

const LEAFLET_HTML = `
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin=""/>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
    <style>
        body { margin: 0; padding: 0; }
        #map { position: absolute; top: 0; bottom: 0; right: 0; left: 0; }
    </style>
</head>
<body>
    <div id="map"></div>
    <script>
        var map = L.map('map', {
            zoomControl: false,
            attributionControl: false
        }).setView([0, 0], 2);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
        }).addTo(map);

        // Signal that map is ready
        map.whenReady(function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({type: 'mapReady'}));
        });

        var currentPolyline = null;
        var startMarker = null;
        var endMarker = null;
        var userMarker = null;

        // Custom icon for user location
        var userIcon = L.divIcon({
            className: 'user-marker',
            html: '<div style="background-color: #007AFF; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.3);"></div>',
            iconSize: [16, 16],
            iconAnchor: [8, 8]
        });

        // Custom Start Icon (Blue A)
        var startIcon = L.divIcon({
            className: 'start-marker',
            html: '<div style="background-color: #007AFF; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">A</div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        // Custom End Icon (Red B)
        var endIcon = L.divIcon({
            className: 'end-marker',
            html: '<div style="background-color: #FF3B30; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">B</div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
        });

        // Detect manual interaction
        map.on('dragstart', function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({type: 'mapDragged'}));
        });

        window.updateMap = function(data) {
            try {
                // console.log("Received data length:", data.length);
                var payload = JSON.parse(data);
                // console.log("Payload Type:", payload.type);
                
                if (payload.type === 'updateUserLocation') {
                     var lat = payload.coords.latitude;
                     var lng = payload.coords.longitude;
                     
                     if (!userMarker) {
                         userMarker = L.marker([lat, lng], {icon: userIcon}).addTo(map);
                     } else {
                         userMarker.setLatLng([lat, lng]);
                     }
                     
                     if (payload.followUser) {
                         // Respect user zoom, just pan
                         map.panTo([lat, lng]);
                     }
                }
                
                if (payload.type === 'drawRoute') {
                    if (currentPolyline) {
                        map.removeLayer(currentPolyline);
                    }
                    if (startMarker) map.removeLayer(startMarker);
                    if (endMarker) map.removeLayer(endMarker);

                    var points = payload.points.map(p => [p.latitude, p.longitude]);
                    
                    if (points.length > 0) {
                        currentPolyline = L.polyline(points, {color: '#007AFF', weight: 6}).addTo(map);
                        map.fitBounds(currentPolyline.getBounds(), {padding: [50, 50]});
                        
                        // Add start/end markers
                        startMarker = L.marker(points[0], {icon: startIcon}).addTo(map); 
                        endMarker = L.marker(points[points.length - 1], {icon: endIcon}).addTo(map); 
                    }
                }

                if (payload.type === 'updatePolyline') {
                    // Optimized update for recording: just set new latlngs without refit
                    var points = payload.points.map(p => [p.latitude, p.longitude]);
                    if (points.length > 0) {
                        if (currentPolyline) {
                            currentPolyline.setLatLngs(points);
                        } else {
                            currentPolyline = L.polyline(points, {color: '#007AFF', weight: 6}).addTo(map);
                             // Add start marker if this is first point
                            if (!startMarker) {
                                startMarker = L.marker(points[0], {icon: startIcon}).addTo(map);
                            }
                        }
                    }
                }

            } catch (e) {
                 window.ReactNativeWebView.postMessage(JSON.stringify({type: 'error', message: e.toString()}));
                 console.log("Leaflet Error:", e);
            }
        };
    </script>
</body>
</html>
`;

export default function LeafletMap({ locations, route, userLocation, showsUserLocation, followsUserLocation, onMapDragged }) {
    const webViewRef = useRef(null);
    const [isMapReady, setIsMapReady] = useState(false);

    // Effect for User Location
    useEffect(() => {
        if (isMapReady && showsUserLocation && userLocation) {
            // console.log("Updating User Location:", userLocation);
            const script = `window.updateMap('${JSON.stringify({
                type: 'updateUserLocation',
                coords: userLocation,
                followUser: followsUserLocation
            })}')`;
            webViewRef.current?.injectJavaScript(script);
        }
    }, [isMapReady, userLocation, followsUserLocation, showsUserLocation]);

    // Effect for Route Display (Static)
    useEffect(() => {
        if (isMapReady && route && route.points) {
            // console.log("Drawing Route:", route.points.length, "points");
            const script = `window.updateMap('${JSON.stringify({
                type: 'drawRoute',
                points: route.points
            })}')`;
            webViewRef.current?.injectJavaScript(script);
        }
    }, [isMapReady, route]);

    // Effect for Recording Updates (Dynamic Polyline)
    useEffect(() => {
        if (isMapReady && !route && locations && locations.length > 0) {
            const script = `window.updateMap('${JSON.stringify({
                type: 'updatePolyline',
                points: locations
            })}')`;
            webViewRef.current?.injectJavaScript(script);
        }
    }, [isMapReady, locations, route]);

    return (
        <View style={styles.container}>
            <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{ html: LEAFLET_HTML }}
                style={styles.webview}
                onMessage={(event) => {
                    try {
                        const data = JSON.parse(event.nativeEvent.data);
                        if (data.type === 'mapReady') {
                            setIsMapReady(true);
                        }
                        if (data.type === 'mapDragged') {
                            if (onMapDragged) onMapDragged();
                        }
                        if (data.type === 'error') {
                            console.error("Leaflet Error from WebView:", data.message);
                        }
                    } catch (e) {
                        console.log("WebView Message:", event.nativeEvent.data);
                    }
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    webview: {
        flex: 1,
    }
});

# Route Recorder & Revisit App

## 💡 The Problem
*   **The "Rapido Shortcut"**: You're on a bike taxi and the driver takes an amazing shortcut you've never seen before. You want to remember it but might forget the turns by tomorrow.
*   **The "Forgotten Path"**: You found a faster way through traffic (e.g., 10km in Bangalore takes 40 mins vs 1 hour on main roads), but next time you might not remember the exact turns.

## 🚀 The Solution: Route Recorder
**Route Recorder** solves this by letting you:
1.  **Record** the path while you travel (just hit Start).
2.  **Save** it permanently on your phone.
3.  **Revisit** and navigate that exact same path anytime later with a visual map and GPS guidance.

---

## 1. What This App Does (In One Line)

> Press **Record** → move → press **Stop** → route is saved → later press **Start** to follow the same path again.

---

## 2. Core Features (MVP)

* 📍 Record GPS location continuously
* 🧭 Save route locally on device (with Name and Duration)
* 🗺️ Display route on map (OSM)
* 📂 Export route as GPX (Share Sheet)
* ▶️ Revisit & navigate the same route
* 🔒 Works with screen locked (background tracking configured)

---

## 3. Tech Stack

### Frontend (Mobile App)

* **React Native**
* **Expo (Managed Workflow)**

### Location & Sensors

* `expo-location` (foreground + background GPS)

### Maps

* `react-native-maps`
* OpenStreetMap tiles (via Google Maps / Apple Maps provider usually, or OSM overlay)

### Storage

* `AsyncStorage` (Metadata & Points)
* `expo-file-system` (GPX generation)

### Build & Distribution

* Expo EAS Build

---

## 4. How to Run

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Start the App**
    ```bash
    npx expo start
    ```

3.  **Run on Device**
    *   Scan the QR code with Expo Go (Android/iOS).
    *   **Note**: For Background Location to work perfectly in production, you need to build the standalone app (EAS Build) as Expo Go has some background limitations.

---

## 5. Usage

1.  **Record**: Go to "Start New Recording". Allow permissions. Walk/verification. Stop.
2.  **Save**: Enter a name for your route.
3.  **Revisit**: Tap on a saved route in the Home screen. See the path.
4.  **Share**: Tap "Share GPX" to send the file to other apps (like OsmAnd).

---

## 6. Import & Navigation

*   **Import Route**: To import a route from a friend, simply **open the GPX file** (e.g., from WhatsApp or Files) and select **"Open with Route Recorder"**. The app will detect the file and save the route immediately.
*   **Navigation**: Select a route, press **Start Navigation**, and follow the blue dot along the path.

## 7. Permissions

*   **Location**: Required to track your movement. Select "Allow all the time" or "Always" for best background performance.

---

## 8. Project Structure

*   `App.js`: Main Entry.
*   `screens/`: UI Screens (Home, Recording, Detail).
*   `services/`: Logic (Location, Storage).


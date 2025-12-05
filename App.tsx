import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Text, View, StyleSheet, ActivityIndicator } from 'react-native';

import AuthScreen from "./screens/AuthScreen";
import ChatScreen from "./screens/ChatScreen";
import LoginScreen from "./screens/LoginScreen"; // Pastikan diimpor
import { 
  auth, 
  onAuthStateChanged, 
  doc, 
  getDoc, 
  db,
} from "./firebase";
import { User } from "firebase/auth";

// Tipe untuk data profil pengguna
export type UserProfile = {
  uid: string;
  username: string;
  email: string;
};

// 1. Tipe Parameter Navigasi (DITAMBAHKAN 'Login' untuk fix Typescript)
export type RootStackParamList = {
  Login: undefined; // FIX: Agar Stack.Screen name="Login" valid
  Auth: undefined; 
  Chat: { userProfile: UserProfile };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 2. Auth State Listener dan Pengambilan User Profile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      
      if (u) {
        const userDocRef = doc(db, "users", u.uid);
        const docSnap = await getDoc(userDocRef);

        if (docSnap.exists()) {
          const data = docSnap.data() as UserProfile;
          setUserProfile({
            uid: u.uid,
            username: data.username || u.email?.split('@')[0] || 'Pengguna',
            email: data.email || u.email || '',
          });
        } else {
           setUserProfile({
            uid: u.uid,
            username: u.email?.split('@')[0] || 'Pengguna',
            email: u.email || '',
           });
        }
      } else {
        setUserProfile(null);
      }
      setIsLoading(false);
    });

    return () => unsub();
  }, []);

  // 3. Loading Screen
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" /> 
        <Text style={styles.loadingText}>Memuat sesi...</Text>
      </View>
    );
  }

  // Menentukan initialRouteName berdasarkan state user (Default ke 'Auth' jika belum login)
  const initialRoute = user && userProfile ? "Chat" : "Auth";

  // 4. Struktur Navigasi (PERBAIKAN LOGIKA: Daftarkan semua screen)
  return (
    <NavigationContainer>
      <Stack.Navigator 
        key={initialRoute} 
        screenOptions={{ headerShown: false }}
        initialRouteName={initialRoute} // Set initial route untuk fix logout
      >
        {/* Daftarkan SEMUA screen agar selalu dapat dinavigasi */}
        
        <Stack.Screen 
          name="Auth" 
          component={AuthScreen} 
        />
        
        <Stack.Screen 
          name="Chat" 
          component={ChatScreen} 
          initialParams={initialRoute === 'Chat' ? { userProfile: userProfile! } : undefined}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
  },
});
import React, { useState } from "react";
import { 
  View, 
  Text, 
  TextInput, 
  Button, 
  StyleSheet 
} from "react-native";
import { 
  NativeStackScreenProps 
} from "@react-navigation/native-stack";

// Import tipe parameter navigasi dari file App.tsx
import { RootStackParamList } from "../App"; 

// Definisikan tipe properti (Props) untuk komponen ini
type Props = NativeStackScreenProps<RootStackParamList, "Auth">;

export default function LoginScreen({ navigation }: Props) {
  // State untuk menyimpan input nama dari pengguna
  const [name, setName] = useState<string>(""); 

  // Fungsi yang dipanggil saat tombol "Masuk Chat" ditekan
  const handleLogin = () => {
    // Validasi: pastikan nama tidak kosong atau hanya berisi spasi
    if (!name.trim()) return;

    // Arahkan ke screen Auth (AuthScreen akan mengelola autentikasi sebenarnya)
    // Kita juga bisa mengirimkan username ke Auth screen jika mau pra-fill
    navigation.navigate("Auth", {  } as any);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Masukkan Nama</Text>
      
      {/* Input Teks untuk Nama */}
      <TextInput
        style={styles.input}
        placeholder="Nama kamu"
        value={name}
        onChangeText={setName} 
      />
      
      {/* Tombol untuk masuk ke Chat Room */}
      <Button 
        title="Masuk Chat" 
        onPress={handleLogin} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: "center", 
    padding: 20 
  },
  title: {
    fontSize: 26,
    textAlign: "center",
    marginBottom: 20
  },
  input: {
    borderWidth: 1,
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
});
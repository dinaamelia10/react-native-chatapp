import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  SafeAreaView, 
  Image,
  TouchableOpacity,
  Alert,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  messagesCollection,
  localChatStore,
  signOut,
  auth,
} from "../firebase";
import { launchImageLibrary } from 'react-native-image-picker';
import { RootStackParamList, UserProfile } from "../App";

//  Data Pesan
type MessageType = {
  id: string;
  text: string;
  user: string; 
  createdAt: { seconds: number; nanoseconds: number } | null;
  image?: string | null;
};

// Props Komponen
type Props = NativeStackScreenProps<RootStackParamList, "Chat">;

// Komponen Helper untuk Menampilkan Pesan Gambar Base64. 
// Saya menggunakan Base64 karena ketika saya ingin menggunakan storage di firebase console harus premium pak 
const ImageMessage = ({ uri, text }: { uri: string; text?: string }) => {
  if (!uri.startsWith('data:')) {
      uri = `data:image/jpeg;base64,${uri}`;
  }
  return (
    <View style={{ alignItems: 'center' }}>
      <Image 
        source={{ uri: uri }}
        style={{ width: 180, height: 120, borderRadius: 8, marginBottom: 6 }} 
        resizeMode="cover"
      />
      {text ? <Text style={styles.messageText}>{text}</Text> : null}
    </View>
  );
};

export default function ChatScreen({ route, navigation }: Props) {
  const [message, setMessage] = useState<string>(""); 
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const userProfile = (route.params && (route.params as any).userProfile) as UserProfile;
  const name = userProfile?.username ?? 'Pengguna';

  // Perubahan Pesan secara Real-time
  useEffect(() => {
    try {
      const raw = (localChatStore as any).getString(`messages_${userProfile.uid}`);
      if (raw) {
        const parsed: MessageType[] = JSON.parse(raw);
        setMessages(parsed);
      }
    } catch (e) {
      console.warn('Gagal memuat pesan dari storage lokal:', e);
    }

    const q = query(messagesCollection, orderBy("createdAt", "asc"));

    const unsub = onSnapshot(q, (snapshot) => {
      const list: MessageType[] = [];
      
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...(doc.data() as Omit<MessageType, "id">),
        });
      });

      setMessages(list);
      
      try {
        (localChatStore as any).set(`messages_${userProfile.uid}`, JSON.stringify(list));
      } catch (e) {
        console.warn('Gagal menyimpan pesan ke storage lokal:', e);
      }
    });

    return () => unsub();
  }, [userProfile.uid]); 

  // Mengirim Pesan Teks
  const sendMessage = async () => {
    if (!message.trim()) return;

    try {
        await addDoc(messagesCollection, {
            text: message,
            user: name,
            createdAt: serverTimestamp(),
        });
        setMessage(""); 
    } catch (error) {
        console.error("Gagal mengirim pesan: ", error);
        Alert.alert("Error", "Gagal mengirim pesan teks.");
    }
  };

  //Mengirim Gambar
  const pickAndUploadImage = async () => {
    try {
      const res: any = await launchImageLibrary({ 
        mediaType: 'photo', 
        quality: 0.5, 
        includeBase64: true 
      });

      if (!res || res.didCancel || !res.assets || res.assets.length === 0) return;

      const base64Data = res.assets[0].base64; 
      if (!base64Data) {
         Alert.alert('Error', 'Gagal mendapatkan data Base64 gambar.');
         return;
      }
      
      if (base64Data.length * 0.75 > 900 * 1024) { 
         Alert.alert('Gagal', 'Ukuran gambar terlalu besar. Batas Base64 di Firestore adalah sekitar 1MB.');
         return;
      }

      await addDoc(messagesCollection, {
        text: message || '', 
        user: name,
        createdAt: serverTimestamp(),
        image: base64Data, 
      });

      setMessage('');
      Alert.alert('Sukses', 'Gambar terkirim.');

    } catch (e) {
      console.error('Gagal mengirim gambar:', e);
      Alert.alert('Gagal Upload', 'Terjadi kesalahan saat mengirim gambar.');
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => (
    <View
      style={[
        styles.msgBox,
        item.user === name ? styles.myMsg : styles.otherMsg,
      ]}
    >
      <Text style={[styles.sender, item.user === name ? styles.mySender : styles.otherSender]}>{item.user}</Text>
      {item.image ? (
        <ImageMessage uri={item.image} text={item.text} />
      ) : (
        <Text style={styles.messageText}>{item.text}</Text>
      )}
    </View>
  );
  
  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header (BIRU) */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chat — {name}</Text>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={async () => {
            // Soft-logout (Tap)
            try {
              setIsSigningOut(true);
              (localChatStore as any).set('softLogout', '1');
              navigation.navigate('Auth'); 
            } catch (e) {
              console.warn('Gagal soft-logout:', e);
            } finally {
              setIsSigningOut(false);
            }
          }}
          onLongPress={async () => {
            try {
              setIsSigningOut(true);
              try { (localChatStore as any).delete('softLogout'); } catch (ex) { /* ignore */ }
              await signOut(auth);
              navigation.navigate('Auth'); 
            } catch (e) {
              console.warn('Gagal signOut:', e);
            } finally {
              setIsSigningOut(false);
            }
          }}
        >
          <Text style={styles.logoutButtonText}>{isSigningOut ? 'Keluar...' : 'Logout'}</Text>
        </TouchableOpacity>
      </View>
      
      {/* Daftar Pesan */}
      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.messageList}
        inverted={false} 
      />

      {/* Input dan Tombol Kirim */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ketik pesan..."
          value={message}
          onChangeText={setMessage}
          placeholderTextColor="#999" 
        />
        {/* Tombol Upload Gambar */}
        <TouchableOpacity 
          onPress={pickAndUploadImage} 
          style={styles.imageButton}
          disabled={!auth.currentUser}
        >
          <Text style={styles.imageButtonIcon}>📸</Text>
        </TouchableOpacity>
        
        {/* Tombol Kirim Pesan Teks (TOUCHABLEOPACITY BIRU) */}
        <TouchableOpacity 
            onPress={sendMessage} 
            disabled={!message.trim()}
            style={[styles.sendButton, !message.trim() && styles.sendButtonDisabled]}
        >
            <Text style={styles.sendButtonText}>Kirim</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// 8. Styling (UI Modern, Font Inter, Tombol Kirim dan Header Biru)
const styles = StyleSheet.create({
  safeArea: { 
      flex: 1, 
      backgroundColor: '#f0f4f7' 
  },
  header: {
    height: 60,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FF6B6B', 
    elevation: 4, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Inter-SemiBold', 
    fontWeight: '600',
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)', 
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15, 
  },
  logoutButtonText: {
    color: '#fff',
    fontFamily: 'Inter-Regular',
    fontSize: 14,
  },
  messageList: { 
      paddingHorizontal: 10,
      paddingVertical: 5,
  },
  // --- Input Row Styling ---
  inputRow: {
    flexDirection: "row", 
    padding: 10,
    borderTopWidth: 1,
    borderColor: "#e0e0e0",
    alignItems: 'center', 
    backgroundColor: '#fff',
  },
  input: {
    flex: 1, 
    borderWidth: 1,
    borderColor: '#ccc',
    marginRight: 10,
    padding: 12, 
    borderRadius: 20, 
    backgroundColor: '#fff',
    fontFamily: 'Inter-Regular',
    fontSize: 15,
  },
  imageButton: {
    padding: 10,
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e6e6e6',
    borderRadius: 20,
    height: 44, 
    width: 44,
  },
  imageButtonIcon: { 
      fontSize: 22,
  },
  // Tombol Kirim (Biru)
  sendButton: { 
      backgroundColor: '#007AFF', // Warna Biru
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: 20,
      justifyContent: 'center',
      alignItems: 'center',
  },
  sendButtonText: {
      color: '#fff',
      fontFamily: 'Inter-SemiBold',
      fontWeight: '600',
      fontSize: 14,
  },
  sendButtonDisabled: {
      backgroundColor: '#95b7e3', // Biru redup saat disabled
  },
  // --- Message Bubble Styling ---
  msgBox: {
    padding: 12, 
    marginVertical: 4,
    borderRadius: 18, 
    maxWidth: "85%", 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, 
    shadowRadius: 1,
    elevation: 1,
  },
  myMsg: {
    backgroundColor: "#d1f0ff", 
    alignSelf: "flex-end", 
    borderBottomRightRadius: 6, 
  },
  otherMsg: {
    backgroundColor: "#fff", 
    alignSelf: "flex-start", 
    borderBottomLeftRadius: 6, 
  },
  sender: {
    fontWeight: "bold",
    fontSize: 12,
    marginBottom: 4, 
    fontFamily: 'Inter-Medium',
  },
  mySender: {
      color: '#0056b3', 
      textAlign: 'right',
  },
  otherSender: {
      color: '#444', 
      textAlign: 'left',
  },
  messageText: {
      fontFamily: 'Inter-Regular',
      fontSize: 15,
      color: '#333',
  },
});
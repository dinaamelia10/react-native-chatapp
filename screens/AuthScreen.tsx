import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { 
    RootStackParamList, 
} from '../App';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    auth, 
    db, 
    doc, 
    setDoc,
    localChatStore,
    usersCollection,
    query as fbQuery,
    where as fbWhere,
    getDocs,
} from '../firebase';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export default function AuthScreen({ navigation }: Props) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [isRegister, setIsRegister] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isSoftLocked, setIsSoftLocked] = useState(false);

    // Cek apakah user sebelumnya melakukan "soft logout" (simpan sesi)
    React.useEffect(() => {
        try {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const flag = (localChatStore as any).getString('softLogout');
            setIsSoftLocked(flag === '1');
        } catch (e) {
            setIsSoftLocked(false);
        }
    }, []);

    const handleAuth = async () => {
        setIsLoading(true);
        try {
            if (isRegister) {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                const user = userCredential.user;
                
                const finalUsername = username || (email ? email.split('@')[0] : 'pengguna');
                await setDoc(doc(db, "users", user.uid), {
                    uid: user.uid,
                    username: finalUsername,
                    usernameLower: finalUsername.toLowerCase(),
                    email: user.email || email,
                });
                
            } else {
                const identifier = email.trim();
                let emailToUse = identifier;
                
                // Jika input bukan email, coba cari berdasarkan username
                if (!identifier.includes('@')) {
                    try {
                        const q1 = fbQuery(usersCollection, fbWhere('usernameLower', '==', identifier.toLowerCase()));
                        let snap = await getDocs(q1);
                        
                        if (snap.empty) {
                            Alert.alert('Autentikasi Gagal', 'Akun dengan username tersebut tidak ditemukan');
                            setIsLoading(false);
                            return;
                        }
                        const doc0 = snap.docs[0];
                        const data = doc0.data() as any;
                        if (!data.email) {
                            Alert.alert('Autentikasi Gagal', 'Akun ditemukan, tetapi tidak memiliki email. Silakan login menggunakan email yang terdaftar.');
                            setIsLoading(false);
                            return;
                        }
                        emailToUse = data.email;
                    } catch (e) {
                        console.warn('Gagal mencari username di users collection:', e);
                    }
                }

                await signInWithEmailAndPassword(auth, emailToUse, password);
            }
        } catch (error: any) {
            Alert.alert("Autentikasi Gagal", error.message);
        } finally {
            setIsLoading(false);
        }
    };

    const isInputValid = isRegister 
        ? email.length > 0 && password.length > 5 && username.length > 2
        : email.length > 0 && password.length > 0;

    
    const handleUnlock = () => {
        try { 
            (localChatStore as any).delete('softLogout'); 
        } catch (e) { 
             console.warn('Gagal menghapus flag softLogout:', e);
        }
    };

    return (
        <View style={styles.container}>
            {/* Tampilan Unlock Cepat saat Soft-Locked */}
            {isSoftLocked && auth.currentUser ? (
                <View style={styles.unlockContainer}>
                    <Text style={styles.unlockText}>Sesi tersimpan untuk **{auth.currentUser.email || 'Pengguna'}**. Tekan "Buka Kembali" untuk melanjutkan.</Text>
                    <TouchableOpacity
                        style={styles.primaryButton}
                        onPress={handleUnlock}
                    >
                        <Text style={styles.primaryButtonText}>Buka Kembali</Text>
                    </TouchableOpacity>
                    <View style={styles.divider} />
                </View>
            ) : null}
            
            <Text style={styles.title}>{isRegister ? 'Daftar Akun Baru' : 'Masuk ChatApp'}</Text>
            
            {/* Input fields */}
            {isRegister && (
                <TextInput
                    style={styles.input}
                    placeholder="Username"
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                />
            )}
            
            <TextInput
                style={styles.input}
                placeholder="Email atau Username"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />
            
            <TextInput
                style={styles.input}
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />

            {/* Tombol Aksi */}
            <TouchableOpacity
                style={[
                    styles.primaryButton,
                    (!isInputValid || isLoading) && styles.buttonDisabled,
                ]}
                onPress={handleAuth}
                disabled={!isInputValid || isLoading}
            >
                <Text style={styles.primaryButtonText}>
                    {isLoading ? 'Memproses...' : (isRegister ? 'Daftar' : 'Masuk')}
                </Text>
            </TouchableOpacity>

            {/* Tombol Switch Login/Register */}
            <TouchableOpacity 
                style={styles.switchButton} 
                onPress={() => {
                    setIsRegister(!isRegister);
                    setEmail('');
                    setPassword('');
                    setUsername('');
                }}
            >
                <Text style={styles.switchText}>
                    {isRegister ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', padding: 30, backgroundColor: '#f0f4f7' },
    title: { fontSize: 28, textAlign: 'center', marginBottom: 30, fontWeight: 'bold', color: '#333' },
    input: {
        borderWidth: 1,
        borderColor: '#ccc',
        padding: 15,
        borderRadius: 10,
        marginBottom: 15,
        backgroundColor: '#fff',
    },
    switchButton: {
        marginTop: 20,
    },
    switchText: {
        textAlign: 'center',
        color: '#007AFF',
        fontSize: 16,
    },
    primaryButton: {
        backgroundColor: '#FF6B6B',
        paddingVertical: 14,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 6,
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowOffset: { width: 0, height: 2 },
        shadowRadius: 4,
        elevation: 2,
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    buttonDisabled: {
        opacity: 0.6,
        backgroundColor: '#d96b6b',
    },
    unlockContainer: {
        padding: 15,
        backgroundColor: '#fff3cd',
        borderColor: '#ffeeba',
        borderWidth: 1,
        borderRadius: 10,
        marginBottom: 20,
        alignItems: 'center',
    },
    unlockText: {
        textAlign: 'center',
        marginBottom: 10,
        color: '#856404',
    },
    divider: {
        height: 1,
        width: '80%',
        backgroundColor: '#ddd',
        marginVertical: 15,
    }
});
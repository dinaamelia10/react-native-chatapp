import { initializeApp } from "firebase/app";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    serverTimestamp, 
    query, 
    orderBy, 
    onSnapshot, 
    CollectionReference, 
    DocumentData,
    doc,
    setDoc,
    getDoc,
    getDocs,
    where
} from "firebase/firestore";
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged, 
    signOut, 
    User, 
} from "firebase/auth";

//mmkv sebagai penyimpanan
import { createMMKV } from 'react-native-mmkv';

// --- KONFIGURASI FIREBASE ANDA ---
const firebaseConfig = {
    apiKey: "AIzaSyABEz0tNjipcPqDAMHluevIwKoTnrpLZmg", 
    authDomain: "chatapp-670ab.firebaseapp.com",
    projectId: "chatapp-670ab",
    storageBucket: "chatapp-670ab.firebasestorage.app", 
    messagingSenderId: "212211734972",
    appId: "1:212211734972:android:9c0deb8b6de7011639b3b9"
};


// --- INISIALISASI MMKV (Offline Storage) ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const localChatStore: any = createMMKV({
    id: 'user-chat-storage', 
});


// --- INISIALISASI FIREBASE SERVICES ---
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
// Hapus inisialisasi const storage = getStorage(app);

// Reference ke koleksi 'messages' dan 'users'
export const messagesCollection = collection(db, "messages") as CollectionReference<DocumentData>;
export const usersCollection = collection(db, "users");


// --- EKSPOR SEMUA FUNGSI ---
export {
    type User, 
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    signOut,
    addDoc,
    serverTimestamp,
    query,
    orderBy,
    onSnapshot,
    doc,
    setDoc,
    getDoc,
    getDocs,
    where,
    // Hapus ref, uploadBytes, getDownloadURL
};
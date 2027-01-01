// Verbindung zu Firebase. Wird mit esbuild zu app/teilen.js gebündelt (siehe src/teilen.sh)
// Der apiKey ist kein Geheimnis, er benennt nur das Projekt. Den Zugriff regeln Anmeldung und Firestore-Regeln
import {initializeApp} from 'firebase/app';
import {initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail} from 'firebase/auth';
import {initializeFirestore, memoryLocalCache, collection, doc, onSnapshot, writeBatch, increment, deleteField, disableNetwork, enableNetwork} from 'firebase/firestore';

const app = initializeApp({apiKey: 'AIzaSyBOlLkLFB0-Wsnc0YblTrG7n0IqZjRWji8', authDomain: 'einkauf-b9b96.firebaseapp.com', projectId: 'einkauf-b9b96', storageBucket: 'einkauf-b9b96.firebasestorage.app', messagingSenderId: '751553933711', appId: '1:751553933711:web:105bd8c4229ac469731bfa'});
const auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence]}); auth.languageCode = 'de';
const db = initializeFirestore(app, {localCache: memoryLocalCache()});

window.TEILEN = {
  beiAnmeldung: f => onAuthStateChanged(auth, u => f(!!u)),
  anmelden: (mail, wort) => signInWithEmailAndPassword(auth, mail, wort),
  abmelden: () => signOut(auth),
  vergessen: mail => sendPasswordResetEmail(auth, mail),
  // f({Dokument: {Schlüssel: Wert}}, {wartet: eigene Änderung unterwegs, alt: keine Verbindung})
  horche: (f, fehler) => onSnapshot(collection(db, 'einkauf'), {includeMetadataChanges: true}, s => f(Object.fromEntries(s.docs.map(d => [d.id, d.data().d || {}])), {wartet: s.metadata.hasPendingWrites, alt: s.metadata.fromCache}), fehler),
  // {Dokument: {Schlüssel: Text | null (löschen) | {plus: Zahl}}}
  schreibe: a => { const b = writeBatch(db); for (const [d, w] of Object.entries(a)) b.set(doc(db, 'einkauf', d), {d: Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v === null ? deleteField() : typeof v === 'object' ? increment(v.plus) : v]))}, {merge: true}); return b.commit(); },
  auffrischen: () => disableNetwork(db).then(() => enableNetwork(db))
};

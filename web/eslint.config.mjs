import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // src/ui ist das unverändert übernommene Bausteine-Kit aus n.Org (docs/design-transfer/kit). Zwei neuere
  // Regeln schlagen dort an; das Kit bleibt wie im Original, damit Updates des Pakets einspielbar bleiben.
  { files: ["src/ui/**"], rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off" } },
  // Leseprobe: Geschrieben wird nur über src/data/write.ts (dort sitzt die Sperre). Direkte Importe der schreibenden
  // Funktionen sind überall sonst verboten.
  {
    files: ["src/**"], ignores: ["src/data/write.ts"],
    rules: { "no-restricted-imports": ["error", { paths: [
      { name: "firebase/firestore", importNames: ["addDoc", "setDoc", "updateDoc", "deleteDoc", "writeBatch", "runTransaction"], message: "Schreiben nur über @/data/write (Leseprobe-Sperre)." },
      { name: "firebase/auth", importNames: ["createUserWithEmailAndPassword", "sendEmailVerification", "sendPasswordResetEmail", "updateProfile", "signInAnonymously", "updatePassword", "updateEmail", "deleteUser"], message: "Schreiben nur über @/data/write (Leseprobe-Sperre)." },
      { name: "firebase/storage", importNames: ["uploadBytes", "uploadBytesResumable", "uploadString", "deleteObject"], message: "Schreiben nur über @/data/write (Leseprobe-Sperre)." },
    ] }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

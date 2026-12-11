
import {
  CameraView,
  useCameraPermissions,
} from "expo-camera";

import * as ImagePicker from "expo-image-picker";

import { File } from "expo-file-system";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";

// import { saveReceipt } from "@/storage/receiptStorage";

import {
  clearReceiptDraft,
  saveReceiptDraft,
} from "@/storage/receiptStorage";
import { useTheme } from "@/theme/useTheme";

export default function ScanScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [permission, requestPermission] =
    useCameraPermissions();

  const [cameraReady, setCameraReady] =
    useState(false);

  const [photoUri, setPhotoUri] =
    useState<string | null>(null);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const cameraRef = useRef<CameraView>(null);

  // -------------------------
// PICK PHOTO FROM GALLERY
// -------------------------

const pickReceiptFromGallery = async () => {
  try {
    const result =
      await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 1,
      });

    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  } catch (error) {
    console.log("Gallery error:", error);

    Alert.alert(
      "Грешка",
      "Неуспешно зареждане на снимката."
    );
  }
};

  // -------------------------
  // OCR + SAVE RECEIPT
  // -------------------------


  // const OCR_SERVER_URL = __DEV__
  // ? "http://192.168.7.2:5000"
  // : "https://split-bill-ocr-837823287833.europe-west1.run.app";


  const OCR_SERVER_URL =
  "https://split-bill-ocr-837823287833.europe-west1.run.app";
  
const handleUsePhoto = async () => {
  if (!photoUri || isProcessing) return;

  setIsProcessing(true);

  try {
    console.log("Sending receipt to OCR...");

    const file = new File(photoUri);
    const formData = new FormData();

    formData.append("receipt", file as any);

    const response = await fetch(
      `${OCR_SERVER_URL}/ocr`,
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

    console.log("OCR RESULT:", data);

    if (!response.ok) {
      throw new Error(data.error || "OCR failed");
    }

    if (
      typeof data.text !== "string" ||
      !data.text.trim()
    ) {
      throw new Error("OCR не върна разчетен текст.");
    }

    const receiptId =
      Date.now().toString() +
      Math.random().toString(36).substring(2, 8);

    // Записваме само временна чернова.
    // Снимката остава в оригиналното си временно местоположение.
    const receipt = {
      id: receiptId,
      imageUri: photoUri,
      ocrText: data.text,
      ocrLines: Array.isArray(data.lines)
        ? data.lines
        : [],
      createdAt: new Date().toISOString(),
    };

    await clearReceiptDraft();
    await saveReceiptDraft(receipt);

    console.log(
      "Receipt draft saved.",
      "OCR lines:",
      receipt.ocrLines.length
    );

    router.replace("/review");
  } catch (error) {
    console.error("OCR ERROR:", error);

    Alert.alert(
      "Грешка",
      error instanceof Error
        ? error.message
        : "Неуспешно обработване на бележката."
    );
  } finally {
    setIsProcessing(false);
  }
};

  // -------------------------
  // PERMISSION LOADING
  // -------------------------

  if (!permission) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.text, { color: colors.text }]}>
          Зареждане...
        </Text>
      </View>
    );
  }

  // -------------------------
  // CAMERA PERMISSION
  // -------------------------

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          📷 Сканиране на касова бележка
        </Text>

        <Text
          style={[
            styles.description,
            { color: colors.textSecondary },
          ]}
        >
          Нужно е разрешение за достъп до камерата,
          за да снимаме касовата бележка.
        </Text>

        <TouchableOpacity
          onPress={requestPermission}
          style={[
            styles.button,
            { backgroundColor: colors.primary },
          ]}
        >
          <Text style={[styles.buttonText, { color: colors.white }]}>
            Разреши камерата
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
  onPress={pickReceiptFromGallery}
  style={[
    styles.galleryPermissionButton,
    { borderColor: colors.primary },
  ]}
>
  <Text
    style={[
      styles.galleryPermissionText,
      { color: colors.primary },
    ]}
  >
    🖼️ Избери снимка от галерията
  </Text>
</TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.backButton,
            { borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.backText,
              { color: colors.text },
            ]}
          >
            Назад
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // -------------------------
  // PHOTO PREVIEW
  // -------------------------

  if (photoUri) {
    return (
      <View
        style={[
          styles.previewContainer,
          { backgroundColor: colors.background },
        ]}
      >
        <Text
          style={[
            styles.previewTitle,
            { color: colors.text },
          ]}
        >
          🧾 Провери бележката
        </Text>

        <Image
          source={{ uri: photoUri }}
          style={styles.previewImage}
          resizeMode="contain"
        />

        <Text
          style={[
            styles.previewDescription,
            { color: colors.textSecondary },
          ]}
        >
          Увери се, че цялата касова бележка
          се вижда ясно.
        </Text>

        <View style={styles.previewButtons}>
          {/* RETAKE */}

          <TouchableOpacity
            disabled={isProcessing}
            onPress={() => setPhotoUri(null)}
            style={[
              styles.retakeButton,
              {
                borderColor: colors.primary,
                backgroundColor: colors.card,
              },
              isProcessing && styles.disabledButton,
            ]}
          >
            <Text
              style={[
                styles.retakeText,
                { color: colors.primary },
              ]}
            >
              🔄 Снимай отново
            </Text>
          </TouchableOpacity>

          {/* USE PHOTO */}

          <TouchableOpacity
            disabled={isProcessing}
            onPress={handleUsePhoto}
            style={[
              styles.useButton,
              { backgroundColor: colors.primary },
              isProcessing && styles.disabledButton,
            ]}
          >
            {isProcessing ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={colors.white} />
                <Text
                  style={[
                    styles.useText,
                    { color: colors.white },
                  ]}
                >
                  Обработване...
                </Text>
              </View>
            ) : (
              <Text
                style={[
                  styles.useText,
                  { color: colors.white },
                ]}
              >
                ✅ Използвай бележката
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // -------------------------
  // TAKE PHOTO
  // -------------------------

  const takePhoto = async () => {
    if (!cameraRef.current || !cameraReady) {
      return;
    }

    try {
      const photo =
        await cameraRef.current.takePictureAsync({
          quality: 1,
        });

      if (photo?.uri) {
        setPhotoUri(photo.uri);
      }
    } catch (error) {
      console.log("Error taking photo:", error);

      Alert.alert(
        "Грешка",
        "Неуспешно заснемане на бележката."
      );
    }
  };

  // -------------------------
  // CAMERA
  // -------------------------

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
      />

      <View style={styles.overlay}>
        <Text style={styles.scanTitle}>
          Сканирай касовата бележка
        </Text>

        <Text style={styles.scanDescription}>
          Постави цялата бележка в рамката
        </Text>

        <View
          style={[
            styles.scanFrame,
            { borderColor: colors.secondary },
          ]}
        >
          <View
            style={[
              styles.cornerTopLeft,
              { borderColor: colors.primary },
            ]}
          />
          <View
            style={[
              styles.cornerTopRight,
              { borderColor: colors.primary },
            ]}
          />
          <View
            style={[
              styles.cornerBottomLeft,
              { borderColor: colors.primary },
            ]}
          />
          <View
            style={[
              styles.cornerBottomRight,
              { borderColor: colors.primary },
            ]}
          />
        </View>

        <View style={styles.bottomArea}>
         

          <TouchableOpacity
            onPress={takePhoto}
            disabled={!cameraReady}
            style={[
              styles.captureButton,
              {
                borderColor: colors.secondary,
                backgroundColor: colors.primary,
              },
              !cameraReady && styles.disabledButton,
            ]}
          >
            <View
              style={[
                styles.captureInner,
                { backgroundColor: colors.white },
              ]}
            />
          </TouchableOpacity>

          <TouchableOpacity
  onPress={pickReceiptFromGallery}
  style={styles.galleryButton}
>
  <Text style={styles.galleryButtonText}>
    🖼️ Избери снимка от галерията
  </Text>
</TouchableOpacity>
<TouchableOpacity
            onPress={() => router.back()}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelText}>
              Отказ
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// -------------------------
// STYLES
// -------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },

  text: {
    fontSize: 17,
  },

  title: {
    fontSize: 25,
    fontWeight: "900",
    textAlign: "center",
  },

  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginTop: 15,
    marginBottom: 25,
  },

  button: {
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 15,
  },

  buttonText: {
    fontSize: 16,
    fontWeight: "800",
  },

  backButton: {
    marginTop: 15,
    paddingVertical: 13,
    paddingHorizontal: 30,
    borderRadius: 15,
    borderWidth: 1,
  },

  backText: {
    fontSize: 16,
    fontWeight: "700",
  },

  overlay: {
    flex: 1,
    alignItems: "center",
    paddingTop: 10,
  },

  scanTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
  },

  scanDescription: {
    color: "#FFFFFF",
    fontSize: 15,
    marginTop: 8,
  },

  scanFrame: {
    width: "85%",
    height: "55%",
    marginTop: 35,
    position: "relative",
    borderWidth: 1,
    borderRadius: 8,
  },

  cornerTopLeft: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 35,
    height: 35,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },

  cornerTopRight: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 35,
    height: 35,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },

  cornerBottomLeft: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 35,
    height: 35,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },

  cornerBottomRight: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 35,
    height: 35,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },

  bottomArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "flex-start",
    paddingTop: 5,
  },

  captureButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    alignItems: "center",
    justifyContent: "center",
  },

  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },

  disabledButton: {
    opacity: 0.4,
  },

  cancelButton: {
    marginTop: 0,
    paddingVertical: 5,
    paddingHorizontal: 25,
    alignItems: "center",
  },

  cancelText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  previewContainer: {
    flex: 1,
    alignItems: "center",
    padding: 20,
  },

  previewTitle: {
    fontSize: 23,
    fontWeight: "900",
    marginTop: 20,
  },

  previewImage: {
    width: "100%",
    flex: 1,
    marginVertical: 15,
  },

  previewDescription: {
    textAlign: "center",
    fontSize: 14,
    marginBottom: 15,
  },

  previewButtons: {
    width: "100%",
    gap: 10,
    paddingBottom: 70,
  },

  retakeButton: {
    borderWidth: 2,
    borderRadius: 15,
    paddingVertical: 14,
    alignItems: "center",
  },

  retakeText: {
    fontSize: 16,
    fontWeight: "800",
  },

  useButton: {
    borderRadius: 15,
    paddingVertical: 15,
    alignItems: "center",
  },

  useText: {
    fontSize: 17,
    fontWeight: "800",
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  galleryButton: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  
  galleryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  
  galleryPermissionButton: {
    marginTop: 15,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderRadius: 15,
  },
  
  galleryPermissionText: {
    fontSize: 15,
    fontWeight: "700",
  },
});

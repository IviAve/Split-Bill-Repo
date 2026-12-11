
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "@/theme/useTheme";

export default function WelcomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        
      ]}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* LOGO */}
        <Text style={[styles.logo, { color: colors.primary }]}>
          🧾
        </Text>

        {/* SUBTITLE */}
        <Text
          style={[
            styles.subtitle,
            { color: colors.textSecondary },
          ]}
        >
          {t("app.tagline")}
        </Text>

        {/* DESCRIPTION */}
        <Text style={[styles.description, { color: colors.text }]}>
          {t("welcome.description")}
        </Text>

        {/* SCAN BUTTON */}
        <TouchableOpacity
          style={[
            styles.scanButton,
            { backgroundColor: colors.primary },
          ]}
          onPress={() => router.push("/scan")}
          activeOpacity={0.8}
        >
          <Text style={styles.scanIcon}>📷</Text>

          <Text style={[styles.scanText, { color: colors.white }]}>
            {t("home.scanReceipt")}
          </Text>
        </TouchableOpacity>

        {/* MANUAL BUTTON */}
        <TouchableOpacity
          style={[
            styles.manualButton,
            {
              borderColor: colors.primary,
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => router.push("/bill")}
          activeOpacity={0.8}
        >
          <Text style={styles.manualIcon}>✏️</Text>

          <Text style={[styles.manualText, { color: colors.primary }]}>
            {t("home.enterManually")}
          </Text>
        </TouchableOpacity>

        {/* MY BILLS BUTTON */}
        <TouchableOpacity
          style={[
            styles.historyButton,
            {
              backgroundColor: colors.card,
              borderColor: colors.primary,
            },
          ]}
          onPress={() => router.push("/history")}
          activeOpacity={0.8}
        >
          <Text style={styles.historyIcon}>📚</Text>

          <Text
            style={[
              styles.historyText,
              { color: colors.primary },
            ]}
          >
            Моите сметки
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
    width: "100%",
  },

  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    paddingBottom: 80,
  },

  logo: {
    fontSize: 64,
    marginBottom: 10,
  },

  subtitle: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 8,
  },

  description: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    marginTop: 42,
    maxWidth: 340,
  },

  scanButton: {
    width: "100%",
    maxWidth: 340,
    marginTop: 32,
    paddingVertical: 17,
    borderRadius: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },

  scanIcon: {
    fontSize: 24,
  },

  scanText: {
    fontSize: 15,
    fontWeight: "800",
  },

  manualButton: {
    width: "100%",
    maxWidth: 340,
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },

  manualIcon: {
    fontSize: 18,
  },

  manualText: {
    fontSize: 15,
    fontWeight: "800",
  },

  historyButton: {
    width: "100%",
    maxWidth: 340,
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 9,
  },

  historyIcon: {
    fontSize: 19,
  },

  historyText: {
    fontSize: 15,
    fontWeight: "800",
  },
});


import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { changeLanguage } from "@/i18n/index";
import { useTheme } from "@/theme/useTheme";

export default function AppHeader() {
  const { t } = useTranslation();
  const { colors, setThemeMode } = useTheme();

  const [showSettings, setShowSettings] = useState(false);
  const [showThemeOptions, setShowThemeOptions] = useState(false);
  const [showLanguageOptions, setShowLanguageOptions] = useState(false);

  const closeSettings = () => {
    setShowSettings(false);
    setShowThemeOptions(false);
    setShowLanguageOptions(false);
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={{ backgroundColor: "transparent" }}
    >
      <View
        style={[
          styles.container
          
        ]}
      >
        {/* LOGO */}
        <View style={styles.logoContainer}>
          <View style={styles.nameRow}>
            <Text style={[styles.appName, { color: colors.text }]}>
              Split
            </Text>

            <Text style={[styles.appName, { color: colors.primary }]}>
              Bill
            </Text>
          </View>

          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Ever Funny
          </Text>
        </View>

        {/* SETTINGS BUTTON */}
        <TouchableOpacity
          onPress={() => setShowSettings(true)}
          style={[
            styles.settingsIconButton,
            { backgroundColor: colors.card },
          ]}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={t("settings.title")}
        >
          <Text style={[styles.settingsIcon, { color: colors.primary }]}>
            ⚙
          </Text>
        </TouchableOpacity>
      </View>

      {/* SETTINGS MODAL */}
      <Modal
        visible={showSettings}
        transparent
        animationType="fade"
        onRequestClose={closeSettings}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.settingsModal,
              { backgroundColor: colors.card },
            ]}
          >
            <Text
              style={[
                styles.settingsTitle,
                { color: colors.text },
              ]}
            >
              ⚙ {t("settings.title")}
            </Text>

            {/* THEME */}
            <TouchableOpacity
              onPress={() => setShowThemeOptions((value) => !value)}
              style={[
                styles.settingsItem,
                { borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.settingsItemText,
                  { color: colors.text },
                ]}
              >
                🎨 {t("theme.choose")}
              </Text>
            </TouchableOpacity>

            {showThemeOptions && (
              <View
                style={[
                  styles.optionsBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    setThemeMode("light");
                    setShowThemeOptions(false);
                  }}
                  style={styles.option}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    ☀ {t("theme.light")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setThemeMode("dark");
                    setShowThemeOptions(false);
                  }}
                  style={styles.option}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    ☾ {t("theme.dark")}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    setThemeMode("system");
                    setShowThemeOptions(false);
                  }}
                  style={styles.option}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    ⚙ {t("theme.system")}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* LANGUAGE */}
            <TouchableOpacity
              onPress={() => setShowLanguageOptions((value) => !value)}
              style={[
                styles.settingsItem,
                { borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.settingsItemText,
                  { color: colors.text },
                ]}
              >
                🌐 {t("language.choose")}
              </Text>
            </TouchableOpacity>

            {showLanguageOptions && (
              <View
                style={[
                  styles.optionsBox,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <TouchableOpacity
                  onPress={() => {
                    changeLanguage("bg");
                    setShowLanguageOptions(false);
                  }}
                  style={styles.option}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    🇧🇬 Български
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    changeLanguage("en");
                    setShowLanguageOptions(false);
                  }}
                  style={styles.option}
                >
                  <Text style={[styles.optionText, { color: colors.text }]}>
                    🇬🇧 English
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* PRIVACY */}
            <TouchableOpacity
              onPress={() =>
                Linking.openURL(
                  "https://iviave.github.io/razdeli-smetkata/privacy-policy.html"
                )
              }
              style={[
                styles.settingsItem,
                { borderColor: colors.border },
              ]}
            >
              <Text
                style={[
                  styles.settingsItemText,
                  { color: colors.text },
                ]}
              >
                🔒 {t("settings.privacy")}
              </Text>

              <Text
                style={[
                  styles.settingsDescription,
                  { color: colors.textSecondary },
                ]}
              >
                {t("settings.privacyDescription")}
              </Text>
            </TouchableOpacity>

            {/* CLOSE */}
            <TouchableOpacity
              onPress={closeSettings}
              style={[
                styles.closeButton,
                { backgroundColor: colors.primary },
              ]}
              activeOpacity={0.8}
            >
              <Text style={[styles.closeButtonText, { color: colors.white }]}>
                {t("close")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 72,
    justifyContent: "center",
    alignItems: "center",
  },

  logoContainer: {
    alignItems: "center",
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  appName: {
    fontSize: 27,
    fontWeight: "800",
    lineHeight: 30,
  },

  tagline: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 3,
    letterSpacing: 0.2,
  },

  settingsIconButton: {
    position: "absolute",
    right: 18,
    top: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  settingsIcon: {
    fontSize: 25,
    fontWeight: "700",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  settingsModal: {
    width: "88%",
    borderRadius: 24,
    padding: 22,
  },

  settingsTitle: {
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 18,
  },

  settingsItem: {
    width: "100%",
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 9,
  },

  settingsItemText: {
    fontSize: 16,
    fontWeight: "700",
  },

  settingsDescription: {
    marginTop: 5,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },

  optionsBox: {
    width: "100%",
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 5,
    overflow: "hidden",
  },

  option: {
    paddingVertical: 11,
    paddingHorizontal: 16,
  },

  optionText: {
    fontSize: 15,
    fontWeight: "700",
  },

  closeButton: {
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
  },

  closeButtonText: {
    fontSize: 16,
    fontWeight: "800",
  },
});

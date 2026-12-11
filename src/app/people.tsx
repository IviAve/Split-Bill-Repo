
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useBill } from "@/context/BillContext";
import { useTheme } from "@/theme/useTheme";

export default function PeopleScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const {
    people,
    addPerson,
    removePerson,
  } = useBill();

  const [name, setName] = useState("");

  const handleAddPerson = () => {
    const cleanName = name.trim();

    if (!cleanName) {
      Alert.alert(
        t("people.missingName"),
        t("people.enterName")
      );
      return;
    }

    const alreadyExists = people.some(
      (person) =>
        person.name.toLowerCase() ===
        cleanName.toLowerCase()
    );

    if (alreadyExists) {
      Alert.alert(
        t("people.alreadyExists"),
        t("people.duplicateName")
      );
      return;
    }

    addPerson(cleanName);
    setName("");
  };

  const handleContinue = () => {
    if (people.length === 0) {
      Alert.alert(
        t("people.noPeople"),
        t("people.addAtLeastOne")
      );
      return;
    }

    router.push("/split");
  };

  return (
    <View
      style={[
        styles.container,
       
      ]}
    >
      <Text
        style={[
          styles.title,
          {
            color: colors.text,
          },
        ]}
      >
        {t("people.title")}
      </Text>

      <Text
        style={[
          styles.description,
          {
            color: colors.textSecondary,
          },
        ]}
      >
        {t("people.description")}
      </Text>

      {/* PEOPLE */}
      <View style={styles.peopleList}>
        {people.map((person) => (
          <View
            key={person.id}
            style={[
              styles.person,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.personInfo}>
              <Text style={styles.personIcon}>👤</Text>

              <Text
                style={[
                  styles.personName,
                  {
                    color: colors.text,
                  },
                ]}
              >
                {person.name}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => removePerson(person.id)}
              style={styles.deleteButton}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.deleteText,
                  {
                    color: colors.error,
                  },
                ]}
              >
                ✕
              </Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* ADD PERSON */}
      <View
        style={[
          styles.addContainer,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <TextInput
          value={name}
          onChangeText={setName}
          // onSubmitEditing={handleAddPerson}
          placeholder={t("people.namePlaceholder")}
          placeholderTextColor={colors.textSecondary}
          returnKeyType="done"
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        />

        <TouchableOpacity
          onPress={handleAddPerson}
          style={[
            styles.addButton,
            {
              backgroundColor: colors.primary,
            },
          ]}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.addButtonText,
              {
                color: colors.white,
              },
            ]}
          >
            ＋ {t("people.add")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* CONTINUE */}
      <TouchableOpacity
        onPress={handleContinue}
        style={[
          styles.button,
          {
            backgroundColor: colors.primary,
          },
        ]}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.buttonText,
            {
              color: colors.white,
            },
          ]}
        >
          {t("people.continue")}
        </Text>
      </TouchableOpacity>

      {/* BACK */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.backText,
            {
              color: colors.primary,
            },
          ]}
        >
          {t("back")}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: 30,
    fontWeight: "900",
    textAlign: "center",
  },

  description: {
    marginTop: 12,
    fontSize: 16,
    textAlign: "center",
    lineHeight: 23,
  },

  peopleList: {
    width: "100%",
    marginTop: 25,
  },

  person: {
    minHeight: 58,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 15,
    marginBottom: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  personInfo: {
    flexDirection: "row",
    alignItems: "center",
  },

  personIcon: {
    fontSize: 22,
    marginRight: 10,
  },

  personName: {
    fontSize: 17,
    fontWeight: "700",
  },

  deleteButton: {
    padding: 8,
  },

  deleteText: {
    fontSize: 18,
    fontWeight: "900",
  },

  addContainer: {
    width: "100%",
    marginTop: 10,
    padding: 15,
    borderRadius: 17,
    borderWidth: 1,
  },

  input: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 10,
  },

  addButton: {
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },

  addButtonText: {
    fontSize: 16,
    fontWeight: "800",
  },

  button: {
    width: "100%",
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },

  buttonText: {
    fontSize: 18,
    fontWeight: "800",
  },

  backButton: {
    marginTop: 18,
  },

  backText: {
    fontSize: 16,
    fontWeight: "800",
  },
});

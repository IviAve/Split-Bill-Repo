
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useBill } from "@/context/BillContext";
import { useTheme } from "@/theme/useTheme";

function splitCents(totalPrice: number, count: number): number[] {
  if (count <= 0) return [];

  const totalCents = Math.round(totalPrice * 100);
  const baseShare = Math.floor(totalCents / count);
  const remainder = totalCents % count;

  return Array.from(
    { length: count },
    (_, index) => baseShare + (index < remainder ? 1 : 0)
  );
}

function formatMoney(cents: number): string {
  return `${(cents / 100).toFixed(2)} €`;
}

export default function SplitScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const { items, people, assignItem } = useBill();

  const togglePerson = (itemId: string, personId: string) => {
    const item = items.find((current) => current.id === itemId);
    if (!item) return;

    const currentAssigned = item.assignedTo ?? [];

    const updatedAssigned = currentAssigned.includes(personId)
      ? currentAssigned.filter((id) => id !== personId)
      : [...currentAssigned, personId];

    assignItem(itemId, updatedAssigned);
  };

  const getPersonTotal = (personId: string): number => {
    return items.reduce((total, item) => {
      const assigned = item.assignedTo ?? [];
      const personIndex = assigned.indexOf(personId);

      if (personIndex === -1) return total;

      const shares = splitCents(item.totalPrice, assigned.length);

      return total + shares[personIndex];
    }, 0);
  };

  const grandTotal = items.reduce(
    (total, item) => total + Math.round(item.totalPrice * 100),
    0
  );

  const assignedItems = items.filter(
    (item) => (item.assignedTo ?? []).length > 0
  ).length;

  const handleContinue = () => {
    if (people.length === 0) {
      Alert.alert(
        "Няма участници",
        "Върни се назад и добави поне един участник."
      );
      return;
    }

    if (items.length === 0) {
      Alert.alert(
        "Няма артикули",
        "Не са намерени артикули за разделяне."
      );
      return;
    }

    const unassignedItems = items.filter(
      (item) => (item.assignedTo ?? []).length === 0
    );

    if (unassignedItems.length > 0) {
      Alert.alert(
        "Не всички артикули са разпределени",
        `Остават ${unassignedItems.length} артикула без избран участник. Избери кой ги поема.`
      );
      return;
    }

    router.push("/result");
  };

  return (
    <ScrollView
    style={{ backgroundColor: "transparent" }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        {t("split.title")}
      </Text>

      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Избери кой от участниците е консумирал всеки артикул.
        Ако са няколко, цената се разделя поравно между тях.
      </Text>

      <View
        style={[
          styles.progressBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.progressText, { color: colors.text }]}>
          Разпределени артикули: {assignedItems} от {items.length}
        </Text>

        <View
          style={[
            styles.progressTrack,
            { backgroundColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primary,
                width: items.length
                  ? `${(assignedItems / items.length) * 100}%`
                  : "0%",
              },
            ]}
          />
        </View>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Артикули
      </Text>

      {items.map((item, index) => {
        const assigned = item.assignedTo ?? [];

        return (
          <View
            key={item.id}
            style={[
              styles.itemCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.itemHeader}>
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {index + 1}. {item.name}
                </Text>

                <Text
                  style={[
                    styles.itemDetails,
                    { color: colors.textSecondary },
                  ]}
                >
                  {item.quantity} бр. × {item.unitPrice.toFixed(2)} €
                </Text>
              </View>

              <Text style={[styles.itemPrice, { color: colors.primary }]}>
                {item.totalPrice.toFixed(2)} €
              </Text>
            </View>

            <Text
              style={[
                styles.selectLabel,
                { color: colors.textSecondary },
              ]}
            >
              Кой участва?
            </Text>

            <View style={styles.peopleContainer}>
              {people.map((person) => {
                const selected = assigned.includes(person.id);

                return (
                  <TouchableOpacity
                    key={person.id}
                    onPress={() => togglePerson(item.id, person.id)}
                    style={[
                      styles.personChip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.background,
                        borderColor: selected
                          ? colors.primary
                          : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.personChipText,
                        {
                          color: selected ? colors.white : colors.text,
                        },
                      ]}
                    >
                      {selected ? "✓ " : ""}
                      {person.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {assigned.length > 0 ? (
              <Text
                style={[
                  styles.shareInfo,
                  { color: colors.textSecondary },
                ]}
              >
                Всеки плаща по{" "}
                {formatMoney(
                  splitCents(item.totalPrice, assigned.length)[0]
                )}
                {assigned.length > 1
                  ? ` (${assigned.length} участници)`
                  : ""}
              </Text>
            ) : (
              <Text style={[styles.warningText, { color: colors.warning }]}>
                ⚠ Все още няма избран участник
              </Text>
            )}
          </View>
        );
      })}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Справка по участници
      </Text>

      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        {people.map((person) => (
          <View
            key={person.id}
            style={[
              styles.summaryRow,
              { borderBottomColor: colors.border },
            ]}
          >
            <View style={styles.summaryPerson}>
              <Text style={styles.personIcon}>👤</Text>
              <Text style={[styles.summaryName, { color: colors.text }]}>
                {person.name}
              </Text>
            </View>

            <Text style={[styles.summaryPrice, { color: colors.primary }]}>
              {formatMoney(getPersonTotal(person.id))}
            </Text>
          </View>
        ))}

        <View style={styles.grandTotalRow}>
          <Text style={[styles.grandTotalLabel, { color: colors.text }]}>
            Обща сметка
          </Text>

          <Text style={[styles.grandTotalPrice, { color: colors.primary }]}>
            {formatMoney(grandTotal)}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          {
            backgroundColor: colors.primary,
            opacity:
              items.length > 0 && assignedItems === items.length
                ? 1
                : 0.5,
          },
        ]}
        onPress={handleContinue}
      >
        <Text style={[styles.buttonText, { color: colors.white }]}>
          {t("split.continue")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Text style={[styles.backText, { color: colors.primary }]}>
          ← Назад
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 12,
  },
  description: {
    marginTop: 12,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 23,
  },
  progressBox: {
    marginTop: 22,
    padding: 15,
    borderRadius: 14,
    borderWidth: 1,
  },
  progressText: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 10,
  },
  progressTrack: {
    height: 8,
    borderRadius: 10,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "900",
    marginTop: 25,
    marginBottom: 12,
  },
  itemCard: {
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  itemInfo: {
    flex: 1,
    paddingRight: 10,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "800",
  },
  itemDetails: {
    fontSize: 13,
    marginTop: 5,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: "900",
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 17,
    marginBottom: 9,
  },
  peopleContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  personChip: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 20,
    borderWidth: 1,
  },
  personChipText: {
    fontSize: 13,
    fontWeight: "800",
  },
  shareInfo: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 13,
  },
  warningText: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 13,
  },
  summaryCard: {
    paddingHorizontal: 15,
    borderRadius: 15,
    borderWidth: 1,
  },
  summaryRow: {
    minHeight: 55,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  summaryPerson: {
    flexDirection: "row",
    alignItems: "center",
  },
  personIcon: {
    fontSize: 20,
    marginRight: 9,
  },
  summaryName: {
    fontSize: 15,
    fontWeight: "700",
  },
  summaryPrice: {
    fontSize: 16,
    fontWeight: "800",
  },
  grandTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: "900",
  },
  grandTotalPrice: {
    fontSize: 19,
    fontWeight: "900",
  },
  button: {
    marginTop: 25,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 17,
    fontWeight: "800",
  },
  backButton: {
    marginTop: 18,
    alignItems: "center",
    paddingVertical: 10,
  },
  backText: {
    fontSize: 16,
    fontWeight: "800",
  },
});

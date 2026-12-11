
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useBill } from "@/context/BillContext";
import { saveBillHistory } from "@/storage/receiptHistory";
import { clearReceipt, getReceipt } from "@/storage/receiptStorage";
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

export default function ResultScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const { items, people, clearBill } = useBill();

  const [isSaving, setIsSaving] = useState(false);

  const grandTotal = items.reduce(
    (total, item) => total + Math.round(item.totalPrice * 100),
    0
  );

  const getPersonItems = (personId: string) => {
    return items
      .map((item) => {
        const assigned = item.assignedTo ?? [];
        const personIndex = assigned.indexOf(personId);

        if (personIndex === -1) return null;

        const shares = splitCents(item.totalPrice, assigned.length);

        return {
          id: item.id,
          name: item.name,
          share: shares[personIndex],
          participantsCount: assigned.length,
        };
      })
      .filter((item) => item !== null);
  };

  const getPersonTotal = (personId: string) => {
    return getPersonItems(personId).reduce(
      (total, item) => total + item.share,
      0
    );
  };

  const handleDone = async () => {
    if (isSaving) return;

    if (items.length === 0 || people.length === 0) {
      Alert.alert(
        "Невъзможно запазване",
        "Липсват артикули или участници в сметката."
      );
      return;
    }

    const unassignedItems = items.filter(
      (item) => !item.assignedTo || item.assignedTo.length === 0
    );

    if (unassignedItems.length > 0) {
      Alert.alert(
        "Неразпределени артикули",
        "Всички артикули трябва да имат избран участник."
      );
      return;
    }

    setIsSaving(true);

    try {
      const receipt = await getReceipt();

      const historyEntry = {
        id:
          Date.now().toString() +
          Math.random().toString(36).substring(2, 8),
        completedAt: new Date().toISOString(),
        receipt,
        items: JSON.parse(JSON.stringify(items)),
        people: JSON.parse(JSON.stringify(people)),
        total: grandTotal / 100,
      };

      // Първо архивираме сметката.
      await saveBillHistory(historyEntry);

      // След успешното архивиране изчистваме текущата бележка.
      try {
        await clearReceipt();
      } catch (cleanupError) {
        console.error("Receipt cleanup error:", cleanupError);
      }

      clearBill();
      router.replace("/");
    } catch (error) {
      console.error("Error completing bill:", error);

      Alert.alert(
        "Грешка при запазването",
        "Сметката не беше запазена. Данните ти са запазени на текущия екран. Опитай отново."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
    style={{ backgroundColor: "transparent" }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        {t("result.title")}
      </Text>

      <Text
        style={[
          styles.description,
          { color: colors.textSecondary },
        ]}
      >
        Ето колко трябва да плати всеки участник.
      </Text>

      <View
        style={[
          styles.totalCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
          Обща сметка
        </Text>

        <Text style={[styles.totalAmount, { color: colors.primary }]}>
          {formatMoney(grandTotal)}
        </Text>

        <Text style={[styles.totalDetails, { color: colors.textSecondary }]}>
          {items.length} артикула · {people.length} участници
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Сума за плащане
      </Text>

      {people.map((person) => {
        const personItems = getPersonItems(person.id);
        const personTotal = getPersonTotal(person.id);

        return (
          <View
            key={person.id}
            style={[
              styles.personCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.personHeader}>
              <View style={styles.personInfo}>
                <Text style={styles.personIcon}>👤</Text>

                <View>
                  <Text style={[styles.personName, { color: colors.text }]}>
                    {person.name}
                  </Text>

                  <Text
                    style={[
                      styles.personSubtitle,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {personItems.length} артикула
                  </Text>
                </View>
              </View>

              <Text style={[styles.personTotal, { color: colors.primary }]}>
                {formatMoney(personTotal)}
              </Text>
            </View>

            {personItems.length > 0 ? (
              <View
                style={[
                  styles.itemList,
                  { borderTopColor: colors.border },
                ]}
              >
                {personItems.map((item) => (
                  <View key={item.id} style={styles.itemRow}>
                    <View style={styles.itemInfo}>
                      <Text style={[styles.itemName, { color: colors.text }]}>
                        {item.name}
                      </Text>

                      {item.participantsCount > 1 && (
                        <Text
                          style={[
                            styles.itemDetails,
                            { color: colors.textSecondary },
                          ]}
                        >
                          Разделен между {item.participantsCount} души
                        </Text>
                      )}
                    </View>

                    <Text style={[styles.itemShare, { color: colors.text }]}>
                      {formatMoney(item.share)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text
                style={[
                  styles.emptyText,
                  { color: colors.textSecondary },
                ]}
              >
                Няма разпределени артикули.
              </Text>
            )}
          </View>
        );
      })}

      <View
        style={[
          styles.checkCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.checkLabel, { color: colors.textSecondary }]}>
          Проверка на сумите
        </Text>

        <View style={styles.checkRow}>
          <Text style={[styles.checkText, { color: colors.text }]}>
            Обща сметка
          </Text>

          <Text style={[styles.checkAmount, { color: colors.text }]}>
            {formatMoney(grandTotal)}
          </Text>
        </View>

        <View style={styles.checkRow}>
          <Text style={[styles.checkText, { color: colors.text }]}>
            Сбор на дяловете
          </Text>

          <Text style={[styles.checkAmount, { color: colors.text }]}>
            {formatMoney(
              people.reduce(
                (total, person) => total + getPersonTotal(person.id),
                0
              )
            )}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          {
            backgroundColor: colors.primary,
            opacity: isSaving ? 0.6 : 1,
          },
        ]}
        disabled={isSaving}
        onPress={handleDone}
        activeOpacity={0.8}
      >
        {isSaving ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.white} />
            <Text style={[styles.buttonText, { color: colors.white }]}>
              Запазване...
            </Text>
          </View>
        ) : (
          <Text style={[styles.buttonText, { color: colors.white }]}>
            {t("result.done")}
          </Text>
        )}
      </TouchableOpacity>

      <Text style={[styles.footerText, { color: colors.textSecondary }]}>
        Благодаря, че използва Раздели сметката! 💙
      </Text>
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
    marginTop: 10,
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
  },
  totalCard: {
    marginTop: 24,
    padding: 22,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  totalAmount: {
    fontSize: 34,
    fontWeight: "900",
    marginTop: 7,
  },
  totalDetails: {
    fontSize: 13,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "900",
    marginTop: 28,
    marginBottom: 13,
  },
  personCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    marginBottom: 13,
  },
  personHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  personInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  personIcon: {
    fontSize: 26,
    marginRight: 11,
  },
  personName: {
    fontSize: 17,
    fontWeight: "900",
  },
  personSubtitle: {
    fontSize: 12,
    marginTop: 3,
  },
  personTotal: {
    fontSize: 20,
    fontWeight: "900",
  },
  itemList: {
    marginTop: 14,
    paddingTop: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  itemInfo: {
    flex: 1,
    paddingRight: 10,
  },
  itemName: {
    fontSize: 13,
    fontWeight: "700",
  },
  itemDetails: {
    fontSize: 11,
    marginTop: 3,
  },
  itemShare: {
    fontSize: 14,
    fontWeight: "800",
  },
  emptyText: {
    fontSize: 13,
    marginTop: 13,
  },
  checkCard: {
    marginTop: 12,
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
  },
  checkLabel: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
  },
  checkRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  checkText: {
    fontSize: 14,
    fontWeight: "600",
  },
  checkAmount: {
    fontSize: 15,
    fontWeight: "900",
  },
  button: {
    marginTop: 25,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 18,
    fontWeight: "800",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  footerText: {
    textAlign: "center",
    fontSize: 13,
    marginTop: 18,
  },
});

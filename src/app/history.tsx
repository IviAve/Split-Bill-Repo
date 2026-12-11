
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useTheme } from "@/theme/useTheme";

import {
  deleteBillHistory,
  getBillHistory,
  type BillHistoryEntry,
} from "@/storage/receiptHistory";

export default function HistoryScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [history, setHistory] = useState<BillHistoryEntry[]>([]);
  const [selectedBill, setSelectedBill] =
    useState<BillHistoryEntry | null>(null);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getBillHistory();
      setHistory(data);
    } catch (error) {
      console.error("Error loading bill history:", error);
      Alert.alert("Грешка", "Сметките не можаха да бъдат заредени.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const formatMoney = (amount: number) => {
    return `${amount.toFixed(2)} €`;
  };

  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Неизвестна дата";
    }

    return parsedDate.toLocaleString("bg-BG", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleDelete = (bill: BillHistoryEntry) => {
    Alert.alert(
      "Изтриване на сметка",
      "Сигурна ли си, че искаш да изтриеш тази сметка?",
      [
        {
          text: "Отказ",
          style: "cancel",
        },
        {
          text: "Изтрий",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteBillHistory(bill.id);
              setHistory((previous) =>
                previous.filter((item) => item.id !== bill.id)
              );

              if (selectedBill?.id === bill.id) {
                setSelectedBill(null);
              }
            } catch (error) {
              console.error("Error deleting bill:", error);
              Alert.alert("Грешка", "Сметката не можа да бъде изтрита.");
            }
          },
        },
      ]
    );
  };

  const getPersonNames = (bill: BillHistoryEntry, personIds: string[]) => {
    return personIds
      .map((id) => bill.people.find((person) => person.id === id)?.name)
      .filter(Boolean)
      .join(", ");
  };


  const splitCents = (totalPrice: number, count: number): number[] => {
    if (count <= 0) return [];
  
    const totalCents = Math.round(totalPrice * 100);
    const baseShare = Math.floor(totalCents / count);
    const remainder = totalCents % count;
  
    return Array.from(
      { length: count },
      (_, index) => baseShare + (index < remainder ? 1 : 0)
    );
  };
  
  const getPersonTotal = (
    bill: BillHistoryEntry,
    personId: string
  ): number => {
    return bill.items.reduce((total, item) => {
      const assigned = item.assignedTo ?? [];
      const personIndex = assigned.indexOf(personId);
  
      if (personIndex === -1) return total;
  
      const shares = splitCents(item.totalPrice, assigned.length);
  
      return total + shares[personIndex];
    }, 0) / 100;
  };


  const styles = createStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.title}>Моите сметки</Text>
          <Text style={styles.subtitle}>
            Твоите приключени сметки
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Зареждане...</Text>
        </View>
      ) : history.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyIcon}>🧾</Text>
          <Text style={styles.emptyTitle}>
            Все още нямаш запазени сметки
          </Text>
          <Text style={styles.emptyText}>
            Когато приключиш и запазиш сметка, тя ще се появи тук.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {history.map((bill) => (
            <View key={bill.id} style={styles.billCard}>
              <TouchableOpacity
                style={styles.billInfo}
                activeOpacity={0.75}
                onPress={() => setSelectedBill(bill)}
              >
                <View style={styles.billIcon}>
                  <Text style={styles.billIconText}>🧾</Text>
                </View>

                <View style={styles.billDetails}>
                  <Text style={styles.billDate}>
                    {formatDate(bill.completedAt)}
                  </Text>
                  <Text style={styles.billMeta}>
                    {bill.items.length} артикула · {bill.people.length} участници
                  </Text>
                </View>

                <View style={styles.billTotalContainer}>
                  <Text style={styles.billTotal}>
                    {formatMoney(bill.total)}
                  </Text>
                  <Text style={styles.detailsHint}>Подробности ›</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.cardFooter}>
                <TouchableOpacity
                  onPress={() => handleDelete(bill)}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteButtonText}>
                    Изтрий сметката
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal
        visible={selectedBill !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBill(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            {selectedBill && (
              <>
                <View style={styles.modalHeader}>
                  <View>
                    <Text style={styles.modalTitle}>
                      Детайли на сметката
                    </Text>
                    <Text style={styles.modalDate}>
                      {formatDate(selectedBill.completedAt)}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => setSelectedBill(null)}
                    style={styles.closeButton}
                  >
                    <Text style={styles.closeButtonText}>✕</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.modalScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {selectedBill.receipt?.imageUri ? (
                    <View style={styles.receiptImageContainer}>
                      <Text style={styles.sectionTitle}>
                        Касова бележка
                      </Text>

                      <Image
                        source={{ uri: selectedBill.receipt.imageUri }}
                        style={styles.receiptImage}
                        resizeMode="contain"
                      />
                    </View>
                  ) : (
                    <Text style={styles.noReceiptImage}>
                      Няма запазена снимка на бележката.
                    </Text>
                  )}

                  <Text style={styles.sectionTitle}>
                    Участници ({selectedBill.people.length})
                  </Text>

                  <View style={styles.peopleContainer}>
  {selectedBill.people.map((person) => {
    const personTotal = getPersonTotal(
      selectedBill,
      person.id
    );

    return (
      <View key={person.id} style={styles.personCard}>
        <Text style={styles.personChipText}>
          👤 {person.name}
        </Text>

        <Text style={styles.personAmount}>
          {formatMoney(personTotal)}
        </Text>
      </View>
    );
  })}
</View>

                  <Text style={styles.sectionTitle}>
                    Артикули ({selectedBill.items.length})
                  </Text>

                  {selectedBill.items.map((item) => (
                    <View key={item.id} style={styles.itemCard}>
                      <View style={styles.itemTopRow}>
                        <Text style={styles.itemName}>{item.name}</Text>
                        <Text style={styles.itemPrice}>
                          {formatMoney(item.totalPrice)}
                        </Text>
                      </View>

                      <Text style={styles.itemMeta}>
                        {item.quantity} бр. × {formatMoney(item.unitPrice)}
                        {item.discount > 0
                          ? ` · Отстъпка: ${item.discount}%`
                          : ""}
                      </Text>

                      <Text style={styles.assignedText}>
                        Разделен между:{" "}
                        {getPersonNames(selectedBill, item.assignedTo) ||
                          "Няма посочени участници"}
                      </Text>
                    </View>
                  ))}

                  <View style={styles.grandTotalContainer}>
                    <Text style={styles.grandTotalLabel}>Общо</Text>
                    <Text style={styles.grandTotal}>
                      {formatMoney(selectedBill.total)}
                    </Text>
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setSelectedBill(null)}
                >
                  <Text style={styles.modalCloseButtonText}>Затвори</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
      paddingTop: 55,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingBottom: 22,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    backButtonText: {
      fontSize: 32,
      color: colors.primary,
      lineHeight: 36,
      marginTop: -4,
    },
    headerTitleContainer: {
      flex: 1,
    },
    title: {
      fontSize: 24,
      fontWeight: "700",
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: 3,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 35,
    },
    loadingText: {
      marginTop: 12,
      color: colors.textSecondary,
    },
    emptyIcon: {
      fontSize: 55,
      marginBottom: 18,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
      textAlign: "center",
    },
    emptyText: {
      fontSize: 14,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: 21,
      marginTop: 9,
    },
    listContent: {
      paddingHorizontal: 18,
      paddingBottom: 35,
    },
    billCard: {
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 15,
      marginBottom: 13,
      borderWidth: 1,
      borderColor: colors.border,
    },
    billInfo: {
      flexDirection: "row",
      alignItems: "center",
    },
    billIcon: {
      width: 46,
      height: 46,
      borderRadius: 14,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    billIconText: {
      fontSize: 23,
    },
    billDetails: {
      flex: 1,
      marginLeft: 12,
    },
    billDate: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.text,
    },
    billMeta: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 5,
    },
    billTotalContainer: {
      alignItems: "flex-end",
    },
    billTotal: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.primary,
    },
    detailsHint: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 5,
    },
    cardFooter: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 13,
      paddingTop: 9,
      alignItems: "flex-end",
    },
    deleteButton: {
      paddingVertical: 5,
      paddingHorizontal: 7,
    },
    deleteButtonText: {
      fontSize: 12,
      color: colors.secondary,
      fontWeight: "600",
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.45)",
      justifyContent: "flex-end",
    },
    modalContainer: {
      maxHeight: "88%",
      minHeight: "55%",
      backgroundColor: colors.background,
      borderTopLeftRadius: 25,
      borderTopRightRadius: 25,
      padding: 20,
      paddingBottom: 28,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 21,
      fontWeight: "700",
      color: colors.text,
    },
    modalDate: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 5,
    },
    closeButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    closeButtonText: {
      fontSize: 16,
      color: colors.textSecondary,
    },
    modalScroll: {
      flexGrow: 0,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: colors.text,
      marginBottom: 11,
      marginTop: 8,
    },
    peopleContainer: {
      flexDirection: "row",
      flexWrap: "wrap",
      marginBottom: 15,
    },
    personChip: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      paddingHorizontal: 13,
      paddingVertical: 7,
      marginRight: 7,
      marginBottom: 7,
    },
    personChipText: {
      fontSize: 13,
      color: colors.primary,
      fontWeight: "600",
    },
    itemCard: {
      backgroundColor: colors.card,
      borderRadius: 13,
      padding: 13,
      marginBottom: 9,
      borderWidth: 1,
      borderColor: colors.border,
    },
    itemTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    itemName: {
      flex: 1,
      fontSize: 14,
      fontWeight: "600",
      color: colors.text,
      marginRight: 10,
    },
    itemPrice: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.primary,
    },
    itemMeta: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 6,
    },
    assignedText: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 7,
    },
    grandTotalContainer: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 12,
      paddingTop: 16,
      marginBottom: 15,
    },
    grandTotalLabel: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
    },
    grandTotal: {
      fontSize: 21,
      fontWeight: "700",
      color: colors.primary,
    },
    modalCloseButton: {
      backgroundColor: colors.primary,
      borderRadius: 14,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 10,
    },
    modalCloseButtonText: {
      color: colors.white,
      fontSize: 15,
      fontWeight: "700",
    },
    receiptImageContainer: {
      marginBottom: 15,
    },
    receiptImage: {
      width: "100%",
      height: 260,
      backgroundColor: colors.white,
      borderRadius: 12,
    },
    noReceiptImage: {
      fontSize: 13,
      color: colors.textSecondary,
      textAlign: "center",
      marginBottom: 15,
    },

    personCard: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 8,
      width: "100%",
    },
    personAmount: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.primary,
    },
  });

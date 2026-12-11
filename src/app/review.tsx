
import { useRouter } from "expo-router";
// import * as Sharing from "expo-sharing";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { BillItem, useBill } from "@/context/BillContext";

import { useTheme } from "@/theme/useTheme";
import { normalizeReceipt } from "@/utils/receiptNormalizer";
import { parseReceipt } from "@/utils/receiptParser";

import {
  clearReceiptDraft,
  getReceiptDraft,
  Receipt,
  saveReceipt,
} from "@/storage/receiptStorage";

import { Directory, File, Paths } from "expo-file-system";

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;

  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function calculateItemTotal(
  quantity: number,
  unitPrice: number,
  discount: number
): number {
  return Math.round(
    Math.max(0, quantity * unitPrice - discount) * 100
  ) / 100;
}

export default function ReviewScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { setItems, setReceiptDiscount, } = useBill();

  const [receiptDiscount, setEditedReceiptDiscount] = useState(0);

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [items, setEditedItems] = useState<BillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadReceipt = async () => {
      try {
        const savedReceipt = await getReceiptDraft();

        if (!savedReceipt) {
          setError("Не е намерена временна бележка. Сканирай отново.");
          return;
        }

        setReceipt(savedReceipt);
      } catch {
        setError("Неуспешно зареждане на бележката.");
      } finally {
        setLoading(false);
      }
    };

    loadReceipt();
  }, []);

  const normalizedReceipt = useMemo(() => {
    if (!receipt) return null;
  
    const normalized = normalizeReceipt(receipt.ocrLines);
  
    // console.log(
    //   "NORMALIZED RECEIPT:",
    //   JSON.stringify(normalized.rows, null, 2)
    // );
  
    return normalized;
  }, [receipt]);
  
  const parsedReceipt = useMemo(() => {
    if (!normalizedReceipt) return null;
  
    return parseReceipt(normalizedReceipt);
  }, [normalizedReceipt]);

  

  useEffect(() => {
    if (parsedReceipt) {
      setEditedItems(parsedReceipt.items);
      setEditedReceiptDiscount(
        parsedReceipt.receiptDiscount ?? 0
      );
    }
  }, [parsedReceipt]);

  // Сбор на всички артикули след индивидуалните отстъпки
const itemsTotal = useMemo(() => {
  return Math.round(
    items.reduce((sum, item) => sum + item.totalPrice, 0) * 100
  ) / 100;
}, [items]);

// Общата отстъпка не може да надвишава сбора
const safeReceiptDiscount = Math.min(
  receiptDiscount,
  itemsTotal
);

// Крайна сума след общата отстъпка
const calculatedTotal = Math.round(
  Math.max(0, itemsTotal - safeReceiptDiscount) * 100
) / 100;

  const totalsMatch =
    parsedReceipt?.receiptTotal !== null &&
    parsedReceipt?.receiptTotal !== undefined &&
    Math.abs(calculatedTotal - parsedReceipt.receiptTotal) < 0.01;

  const updateItem = (
    id: string,
    updates: Partial<BillItem>
  ) => {
    setEditedItems((currentItems) =>
      currentItems.map((item) => {
        if (item.id !== id) return item;

        const updated = { ...item, ...updates };

        updated.totalPrice = calculateItemTotal(
          updated.quantity,
          updated.unitPrice,
          updated.discount
        );

        return updated;
      })
    );
  };

  const updateName = (id: string, name: string) => {
    updateItem(id, { name });
  };

  const updateQuantity = (id: string, value: string) => {
    const quantity = parseNumber(value);
    if (quantity === null || quantity <= 0) return;

    updateItem(id, { quantity });
  };

  const updateUnitPrice = (id: string, value: string) => {
    const unitPrice = parseNumber(value);
    if (unitPrice === null || unitPrice < 0) return;

    updateItem(id, { unitPrice });
  };

  const updateDiscount = (id: string, value: string) => {
    const discount = parseNumber(value);
    if (discount === null || discount < 0) return;

    updateItem(id, { discount });
  };

  const removeItem = (id: string) => {
    setEditedItems((currentItems) =>
      currentItems.filter((item) => item.id !== id)
    );
  };


  const handleRetake = async () => {
    if (isSaving) return;
  
    try {
      await clearReceiptDraft();
      router.replace("/scan");
    } catch (error) {
      console.error("Error clearing receipt draft:", error);
  
      Alert.alert(
        "Грешка",
        "Неуспешно изчистване на временната бележка."
      );
    }
  };
  
const handleFinish = async () => {
  if (!receipt || items.length === 0 || isSaving) return;

  setIsSaving(true);

  try {
    // Създаваме постоянната папка едва сега.
    const receiptsDirectory = new Directory(
      Paths.document,
      "receipts"
    );

    receiptsDirectory.create({
      idempotent: true,
      intermediates: true,
    });

    // Копираме снимката в постоянното хранилище.
    const temporaryPhoto = new File(receipt.imageUri);

    const permanentPhoto = new File(
      receiptsDirectory,
      `${receipt.id}.jpg`
    );

    temporaryPhoto.copy(permanentPhoto);

    // Създаваме окончателната бележка.
    const finalReceipt: Receipt = {
      ...receipt,
      imageUri: permanentPhoto.uri,
    };

    // Първо запазваме окончателната бележка.
    await saveReceipt(finalReceipt);

    // След успешен запис изчистваме черновата.
    await clearReceiptDraft();

    // Предаваме редактираните артикули към BillContext.
    setItems(items);
setReceiptDiscount(safeReceiptDiscount);

    router.replace("/people");
  } catch (error) {
    console.error("Error finishing receipt:", error);

    Alert.alert(
      "Грешка",
      "Бележката не можа да бъде запазена. Опитай отново."
    );
  } finally {
    setIsSaving(false);
  }
};


  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.info, { color: colors.text }]}>
          Зареждане на бележката...
        </Text>
      </View>
    );
  }

  if (error || !receipt) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>
          🧾 Бележка
        </Text>

        <Text style={[styles.info, { color: colors.textSecondary }]}>
          {error}
        </Text>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={() => router.replace("/scan")}
        >
          <Text style={[styles.buttonText, { color: colors.white }]}>
            Сканирай отново
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const formattedDate = new Date(receipt.createdAt).toLocaleString();

  return (
    <ScrollView
    style={{ backgroundColor: "transparent" }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        🧾 Преглед на бележката
      </Text>

      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {formattedDate}
      </Text>

      <View
        style={[
          styles.imageContainer,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Image
          source={{ uri: receipt.imageUri }}
          style={styles.receiptImage}
          resizeMode="contain"
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Артикули ({items.length})
      </Text>

      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Можеш да редактираш полетата директно. Натисни извън полето,
        за да приложиш промяната.
      </Text>

      {items.length > 0 ? (
        <View
          style={[
            styles.itemsContainer,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          {items.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.itemCard,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.itemHeader}>
                <Text style={[styles.itemNumber, { color: colors.textSecondary }]}>
                  Артикул {index + 1}
                </Text>

                <TouchableOpacity
                  onPress={() => removeItem(item.id)}
                  style={[
                    styles.deleteButton,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <Text style={[styles.deleteText, { color: colors.error }]}>
                    Изтрий ✕
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Име на артикула
              </Text>

              <TextInput
                key={`${item.id}-name`}
                defaultValue={item.name}
                onEndEditing={(event) =>
                  updateName(item.id, event.nativeEvent.text.trim())
                }
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                  },
                ]}
                placeholder="Име на артикула"
                placeholderTextColor={colors.textSecondary}
              />

              <View style={styles.fieldsRow}>
                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Количество
                  </Text>
                  <TextInput
                    key={`${item.id}-quantity`}
                    defaultValue={String(item.quantity)}
                    onEndEditing={(event) =>
                      updateQuantity(item.id, event.nativeEvent.text)
                    }
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.numericInput,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Цена (€)
                  </Text>
                  <TextInput
                    key={`${item.id}-price`}
                    defaultValue={item.unitPrice.toFixed(2)}
                    onEndEditing={(event) =>
                      updateUnitPrice(item.id, event.nativeEvent.text)
                    }
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.numericInput,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                      },
                    ]}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                    Отстъпка (€)
                  </Text>
                  <TextInput
                    key={`${item.id}-discount`}
                    defaultValue={item.discount.toFixed(2)}
                    onEndEditing={(event) =>
                      updateDiscount(item.id, event.nativeEvent.text)
                    }
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      styles.numericInput,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.itemTotalRow}>
                <Text style={[styles.itemTotalLabel, { color: colors.textSecondary }]}>
                  Общо за артикула
                </Text>

                <Text style={[styles.itemTotal, { color: colors.primary }]}>
                  {item.totalPrice.toFixed(2)} €
                </Text>
              </View>
            </View>
          ))}

<View style={styles.totalRow}>
  <Text style={[styles.totalLabel, { color: colors.text }]}>
    Сбор на артикулите
  </Text>

  <Text style={[styles.totalPrice, { color: colors.primary }]}>
    {itemsTotal.toFixed(2)} €
  </Text>
</View>

{safeReceiptDiscount > 0 && (
  <View style={styles.totalRow}>
    <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
      Обща отстъпка
    </Text>

    <Text style={[styles.totalPrice, { color: colors.success }]}>
      -{safeReceiptDiscount.toFixed(2)} €
    </Text>
  </View>
)}

<View style={styles.totalRow}>
  <Text style={[styles.totalLabel, { color: colors.text }]}>
    Крайна сума
  </Text>

  <Text style={[styles.totalPrice, { color: colors.primary }]}>
    {calculatedTotal.toFixed(2)} €
  </Text>
</View>

            

          {parsedReceipt?.receiptTotal !== null &&
            parsedReceipt?.receiptTotal !== undefined && (
              <>
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>
                    Обща сума от бележката
                  </Text>

                  <Text style={[styles.totalPrice, { color: colors.textSecondary }]}>
                    {parsedReceipt.receiptTotal.toFixed(2)} €
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBox,
                    {
                      backgroundColor: totalsMatch
                        ? colors.success
                        : colors.warning,
                      opacity: 0.18,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: totalsMatch ? colors.success : colors.warning,
                      fontWeight: "800",
                    }}
                  >
                    {totalsMatch
                      ? "✓ Сумите съвпадат"
                      : "⚠ Има разлика между сумите"}
                  </Text>
                </View>
              </>
            )}
        </View>
      ) : (
        <View
          style={[
            styles.warningBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={{ color: colors.text }}>
            Няма артикули в списъка. Сканирай отново бележката.
          </Text>
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Разчетен текст
      </Text>

      <View
        style={[
          styles.textContainer,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Text
          selectable
          style={[styles.receiptText, { color: colors.text }]}
        >
          {receipt.ocrText}
        </Text>
      </View>

      
<TouchableOpacity
  style={[
    styles.button,
    {
      backgroundColor: colors.primary,
      opacity: items.length && !isSaving ? 1 : 0.5,
    },
  ]}
  disabled={!items.length || isSaving}
  onPress={handleFinish}
>
  {isSaving ? (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <ActivityIndicator color={colors.white} />
      <Text style={[styles.buttonText, { color: colors.white }]}>
        Запазване...
      </Text>
    </View>
  ) : (
    <Text style={[styles.buttonText, { color: colors.white }]}>
      ✓ Готово
    </Text>
  )}
</TouchableOpacity>


      <TouchableOpacity
        style={styles.backButton}
        // onPress={() => router.replace("/scan")}
        onPress={handleRetake}
      >
        <Text style={[styles.backText, { color: colors.primary }]}>
          🔄 Сканирай отново
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 85,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  title: {
    fontSize: 25,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 15,
  },
  date: {
    textAlign: "center",
    fontSize: 13,
    marginTop: 8,
    marginBottom: 18,
  },
  info: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 24,
  },
  imageContainer: {
    width: "100%",
    height: 320,
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
  },
  receiptImage: {
    width: "100%",
    height: "100%",
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    marginTop: 25,
    marginBottom: 8,
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 12,
  },
  itemsContainer: {
    padding: 14,
    borderRadius: 15,
    borderWidth: 1,
  },
  itemCard: {
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  itemNumber: {
    fontSize: 13,
    fontWeight: "800",
  },
  deleteButton: {
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  deleteText: {
    fontSize: 12,
    fontWeight: "800",
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    minHeight: 43,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  fieldsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  field: {
    flex: 1,
  },
  numericInput: {
    textAlign: "center",
  },
  itemTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 13,
  },
  itemTotalLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: "900",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 14,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "700",
    flex: 1,
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: "900",
  },
  statusBox: {
    marginTop: 15,
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  warningBox: {
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
  },
  textContainer: {
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
  },
  receiptText: {
    fontSize: 14,
    lineHeight: 22,
  },
  button: {
    marginTop: 25,
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 16,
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

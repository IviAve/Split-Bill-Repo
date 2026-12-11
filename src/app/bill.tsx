


import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useBill } from "@/context/BillContext";
import { useTheme } from "@/theme/useTheme";

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;

  const number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

export default function BillScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { colors } = useTheme();

  const {
    items,
    addItem,
    removeItem,
    receiptDiscount,
    setReceiptDiscount,
  } = useBill();

  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [discount, setDiscount] = useState("0");

  const itemsTotal = items.reduce(
    (sum, item) => sum + item.totalPrice,
    0
  );

  const safeDiscount = Math.min(
    receiptDiscount,
    itemsTotal
  );

  const finalTotal = Math.max(
    0,
    itemsTotal - safeDiscount
  );

  const handleAddItem = () => {
    const trimmedName = name.trim();
    const parsedQuantity = parseNumber(quantity);
    const parsedPrice = parseNumber(unitPrice);
    const parsedDiscount = parseNumber(discount);

    if (!trimmedName) {
      Alert.alert("Липсва име", "Въведи име на артикула.");
      return;
    }

    if (
      parsedQuantity === null ||
      parsedQuantity <= 0 ||
      parsedPrice === null ||
      parsedPrice < 0 ||
      parsedDiscount === null ||
      parsedDiscount < 0
    ) {
      Alert.alert(
        "Невалидни данни",
        "Провери количеството, цената и отстъпката."
      );
      return;
    }

    if (parsedDiscount > parsedQuantity * parsedPrice) {
      Alert.alert(
        "Невалидна отстъпка",
        "Отстъпката не може да надвишава стойността на артикула."
      );
      return;
    }

    addItem(
      trimmedName,
      parsedPrice,
      parsedQuantity,
      parsedDiscount
    );

    setName("");
    setQuantity("1");
    setUnitPrice("");
    setDiscount("0");
  };

  const handleContinue = () => {
    if (items.length === 0) {
      Alert.alert(
        "Няма артикули",
        "Добави поне един артикул, за да продължиш."
      );
      return;
    }

    setReceiptDiscount(safeDiscount);
    router.push("/people");
  };

  const inputStyle = [
    styles.input,
    {
      color: colors.text,
      backgroundColor: colors.background,
      borderColor: colors.border,
    },
  ];

  return (
    <ScrollView
    style={{ backgroundColor: "transparent" }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        🧾 Ръчно въвеждане
      </Text>

      <Text style={[styles.description, { color: colors.textSecondary }]}>
        Добави артикулите от касовата бележка.
      </Text>

      <View
        style={[
          styles.form,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Нов артикул
        </Text>

        <Text style={[styles.label, { color: colors.textSecondary }]}>
          Име на артикула
        </Text>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Например: Кашкавал"
          placeholderTextColor={colors.textSecondary}
          style={inputStyle}
        />

        <View style={styles.fieldsRow}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Количество
            </Text>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              style={inputStyle}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Цена (€)
            </Text>
            <TextInput
              value={unitPrice}
              onChangeText={setUnitPrice}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              style={inputStyle}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Отстъпка (€)
            </Text>
            <TextInput
              value={discount}
              onChangeText={setDiscount}
              keyboardType="decimal-pad"
              style={inputStyle}
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: colors.primary }]}
          onPress={handleAddItem}
          activeOpacity={0.8}
        >
          <Text style={[styles.buttonText, { color: colors.white }]}>
            + Добави артикул
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Артикули ({items.length})
      </Text>

      {items.length === 0 ? (
        <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
          Все още няма добавени артикули.
        </Text>
      ) : (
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
                styles.itemRow,
                { borderBottomColor: colors.border },
              ]}
            >
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {index + 1}. {item.name}
                </Text>

                <Text style={[styles.itemDetails, { color: colors.textSecondary }]}>
                  {item.quantity} × {item.unitPrice.toFixed(2)} €
                  {item.discount > 0
                    ? ` · Отстъпка: ${item.discount.toFixed(2)} €`
                    : ""}
                </Text>
              </View>

              <View style={styles.itemRight}>
                <Text style={[styles.itemPrice, { color: colors.primary }]}>
                  {item.totalPrice.toFixed(2)} €
                </Text>

                <TouchableOpacity
                  onPress={() => removeItem(item.id)}
                >
                  <Text style={{ color: colors.error, fontWeight: "700" }}>
                    Изтрий
                  </Text>
                </TouchableOpacity>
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
        </View>
      )}

      <Text style={[styles.label, { color: colors.textSecondary }]}>
        Обща отстъпка на бележката (€)
      </Text>

      <TextInput
        value={String(receiptDiscount)}
        onChangeText={(value) => {
          const parsed = parseNumber(value);
          if (parsed !== null && parsed >= 0) {
            setReceiptDiscount(parsed);
          } else if (value.trim() === "") {
            setReceiptDiscount(0);
          }
        }}
        keyboardType="decimal-pad"
        style={inputStyle}
      />

      <View style={styles.finalRow}>
        <Text style={[styles.finalLabel, { color: colors.text }]}>
          Крайна сума
        </Text>
        <Text style={[styles.finalPrice, { color: colors.primary }]}>
          {finalTotal.toFixed(2)} €
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.continueButton,
          {
            backgroundColor: colors.primary,
            opacity: items.length > 0 ? 1 : 0.5,
          },
        ]}
        disabled={items.length === 0}
        onPress={handleContinue}
      >
        <Text style={[styles.buttonText, { color: colors.white }]}>
          Продължи към участниците
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Text style={[styles.backText, { color: colors.secondary }]}>
          {t("back")}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingBottom: 60,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 15,
  },
  description: {
    fontSize: 15,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 22,
  },
  form: {
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    minHeight: 45,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
  },
  fieldsRow: {
    flexDirection: "row",
    gap: 8,
  },
  field: {
    flex: 1,
  },
  addButton: {
    marginTop: 18,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "800",
  },
  emptyText: {
    textAlign: "center",
    padding: 20,
  },
  itemsContainer: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemInfo: {
    flex: 1,
    paddingRight: 8,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "800",
  },
  itemDetails: {
    fontSize: 12,
    marginTop: 5,
  },
  itemRight: {
    alignItems: "flex-end",
    gap: 7,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: "900",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 16,
  },
  totalLabel: {
    fontWeight: "700",
  },
  totalPrice: {
    fontSize: 16,
    fontWeight: "900",
  },
  finalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 22,
  },
  finalLabel: {
    fontSize: 18,
    fontWeight: "900",
  },
  finalPrice: {
    fontSize: 22,
    fontWeight: "900",
  },
  continueButton: {
    marginTop: 25,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  backButton: {
    marginTop: 18,
    alignItems: "center",
    padding: 10,
  },
  backText: {
    fontSize: 16,
    fontWeight: "800",
  },
});

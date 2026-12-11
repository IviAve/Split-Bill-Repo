
import React, {
  createContext,
  useContext,
  useState,
} from "react";

// -------------------------
// TYPES
// -------------------------

export type BillItem = {
  id: string;
  name: string;

  quantity: number;
  unitPrice: number;

  // Обща отстъпка за целия ред
  discount: number;

  // Крайна цена след отстъпката
  totalPrice: number;

  // ID на участниците, които си поделят артикула
  assignedTo: string[];
};

export type Person = {
  id: string;
  name: string;
};

type BillContextType = {
  items: BillItem[];
  people: Person[];
  receiptDiscount: number;

  setItems: (items: BillItem[]) => void;
  setPeople: (people: Person[]) => void;
  setReceiptDiscount: (discount: number) => void;

  addItem: (
    name: string,
    unitPrice: number,
    quantity?: number,
    discount?: number
  ) => void;

  updateItem: (
    id: string,
    updates: Partial<Omit<BillItem, "id">>
  ) => void;

  removeItem: (id: string) => void;

  assignItem: (
    itemId: string,
    personIds: string[]
  ) => void;

  addPerson: (name: string) => void;
  removePerson: (id: string) => void;

  clearBill: () => void;
};

// -------------------------
// CONTEXT
// -------------------------

const BillContext =
  createContext<BillContextType | undefined>(
    undefined
  );

// -------------------------
// PROVIDER
// -------------------------

export function BillProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<BillItem[]>([]);
  const [people, setPeople] = useState<Person[]>([]);

  const [receiptDiscount, setReceiptDiscountState] = useState(0);

const setReceiptDiscount = (discount: number) => {
  setReceiptDiscountState(
    Math.max(0, Number(discount.toFixed(2)))
  );
};

  // -------------------------
  // ADD ITEM
  // -------------------------

  const addItem = (
    name: string,
    unitPrice: number,
    quantity = 1,
    discount = 0
  ) => {
    const safeQuantity = Math.max(0, quantity);
    const safeUnitPrice = Math.max(0, unitPrice);
    const safeDiscount = Math.max(0, discount);

    const totalPrice = Number(
      Math.max(
        0,
        safeQuantity * safeUnitPrice - safeDiscount
      ).toFixed(2)
    );

    const item: BillItem = {
      id:
        Date.now().toString() +
        Math.random().toString(36).substring(2, 8),

      name: name.trim(),
      quantity: safeQuantity,
      unitPrice: safeUnitPrice,
      discount: safeDiscount,
      totalPrice,
      assignedTo: [],
    };

    setItems((current) => [...current, item]);
  };

  // -------------------------
  // UPDATE ITEM
  // -------------------------

  const updateItem = (
    id: string,
    updates: Partial<Omit<BillItem, "id">>
  ) => {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) return item;

        const updated = {
          ...item,
          ...updates,
        };

        const priceChanged =
          updates.quantity !== undefined ||
          updates.unitPrice !== undefined ||
          updates.discount !== undefined;

        if (priceChanged) {
          updated.totalPrice = Number(
            Math.max(
              0,
              updated.quantity * updated.unitPrice -
                updated.discount
            ).toFixed(2)
          );
        }

        return updated;
      })
    );
  };

  // -------------------------
  // REMOVE ITEM
  // -------------------------

  const removeItem = (id: string) => {
    setItems((current) =>
      current.filter((item) => item.id !== id)
    );
  };

  // -------------------------
  // ASSIGN ITEM TO PEOPLE
  // -------------------------

  const assignItem = (
    itemId: string,
    personIds: string[]
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.id === itemId
          ? {
              ...item,
              assignedTo: [...new Set(personIds)],
            }
          : item
      )
    );
  };

  // -------------------------
  // ADD PERSON
  // -------------------------

  const addPerson = (name: string) => {
    const person: Person = {
      id:
        Date.now().toString() +
        Math.random().toString(36).substring(2, 8),
      name: name.trim(),
    };

    setPeople((current) => [...current, person]);
  };

  // -------------------------
  // REMOVE PERSON
  // -------------------------

  const removePerson = (id: string) => {
    setPeople((current) =>
      current.filter((person) => person.id !== id)
    );

    // Премахваме участника и от разпределените артикули
    setItems((current) =>
      current.map((item) => ({
        ...item,
        assignedTo: item.assignedTo.filter(
          (personId) => personId !== id
        ),
      }))
    );
  };

  // -------------------------
  // CLEAR BILL
  // -------------------------

  const clearBill = () => {
    setItems([]);
    setPeople([]);
    setReceiptDiscountState(0);
  };

  return (
    <BillContext.Provider
    value={{
      items,
      people,
      receiptDiscount,
      setItems,
      setPeople,
      setReceiptDiscount,
        addItem,
        updateItem,
        removeItem,
        assignItem,
        addPerson,
        removePerson,
        clearBill,
      }}
    >
      {children}
    </BillContext.Provider>
  );
}

// -------------------------
// CUSTOM HOOK
// -------------------------

export function useBill() {
  const context = useContext(BillContext);

  if (!context) {
    throw new Error(
      "useBill must be used inside BillProvider"
    );
  }

  return context;
}

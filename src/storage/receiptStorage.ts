


// import AsyncStorage from "@react-native-async-storage/async-storage";

// export type OCRWord = {
//   text: string;
//   x: number;
//   y: number;
//   width: number;
//   height: number;
//   centerX: number;
//   centerY: number;
// };

// export type OCRLine = {
//   text: string;
//   y: number;
//   words: OCRWord[];
//   paragraphIndex?: number;
// };

// export type Receipt = {
//   id: string;
//   imageUri: string;
//   ocrText: string;
//   ocrLines: OCRLine[];
//   createdAt: string;
// };

// const RECEIPT_STORAGE_KEY = "@split_bill/current_receipt";
// const RECEIPT_DRAFT_KEY = "@split_bill/receipt_draft";

// // -------------------------
// // TEMPORARY DRAFT
// // -------------------------

// export async function saveReceiptDraft(
//   receipt: Receipt
// ): Promise<void> {
//   try {
//     await AsyncStorage.setItem(
//       RECEIPT_DRAFT_KEY,
//       JSON.stringify(receipt)
//     );
//   } catch (error) {
//     console.error("Error saving receipt draft:", error);
//     throw error;
//   }
// }

// export async function getReceiptDraft(): Promise<Receipt | null> {
//   try {
//     const storedReceipt = await AsyncStorage.getItem(
//       RECEIPT_DRAFT_KEY
//     );

//     if (!storedReceipt) return null;

//     const parsed = JSON.parse(storedReceipt);

//     return {
//       ...parsed,
//       ocrLines: Array.isArray(parsed.ocrLines)
//         ? parsed.ocrLines
//         : [],
//     } as Receipt;
//   } catch (error) {
//     console.error("Error reading receipt draft:", error);
//     return null;
//   }
// }

// export async function clearReceiptDraft(): Promise<void> {
//   try {
//     await AsyncStorage.removeItem(RECEIPT_DRAFT_KEY);
//   } catch (error) {
//     console.error("Error deleting receipt draft:", error);
//     throw error;
//   }
// }

// // -------------------------
// // PERMANENT RECEIPT
// // -------------------------

// export async function saveReceipt(
//   receipt: Receipt
// ): Promise<void> {
//   try {
//     await AsyncStorage.setItem(
//       RECEIPT_STORAGE_KEY,
//       JSON.stringify(receipt)
//     );
//   } catch (error) {
//     console.error("Error saving receipt:", error);
//     throw error;
//   }
// }

// export async function getReceipt(): Promise<Receipt | null> {
//   try {
//     const storedReceipt = await AsyncStorage.getItem(
//       RECEIPT_STORAGE_KEY
//     );

//     if (!storedReceipt) return null;

//     const parsed = JSON.parse(storedReceipt);

//     return {
//       ...parsed,
//       ocrLines: Array.isArray(parsed.ocrLines)
//         ? parsed.ocrLines
//         : [],
//     } as Receipt;
//   } catch (error) {
//     console.error("Error reading receipt:", error);
//     return null;
//   }
// }

// export async function clearReceipt(): Promise<void> {
//   try {
//     await AsyncStorage.removeItem(RECEIPT_STORAGE_KEY);
//   } catch (error) {
//     console.error("Error deleting receipt:", error);
//     throw error;
//   }
// }






import AsyncStorage from "@react-native-async-storage/async-storage";

export type OCRWord = {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
};

export type OCRLine = {
  text: string;
  y: number;
  words: OCRWord[];
  paragraphIndex?: number;
};

export type Receipt = {
  id: string;
  imageUri: string;
  ocrText: string;
  ocrLines: OCRLine[];
  createdAt: string;
};

const RECEIPT_STORAGE_KEY = "@split_bill/current_receipt";
const RECEIPT_DRAFT_KEY = "@split_bill/receipt_draft";

// -------------------------
// NORMALIZE STORED RECEIPT
// -------------------------

function normalizeStoredReceipt(parsed: any): Receipt {
  return {
    ...parsed,
    ocrLines: Array.isArray(parsed?.ocrLines)
      ? parsed.ocrLines.map((line: any) => ({
          ...line,
          text: typeof line.text === "string" ? line.text : "",
          y: typeof line.y === "number" ? line.y : 0,
          words: Array.isArray(line.words) ? line.words : [],
          paragraphIndex:
            typeof line.paragraphIndex === "number"
              ? line.paragraphIndex
              : undefined,
        }))
      : [],
  } as Receipt;
}

// -------------------------
// TEMPORARY DRAFT
// -------------------------

export async function saveReceiptDraft(
  receipt: Receipt
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      RECEIPT_DRAFT_KEY,
      JSON.stringify(receipt)
    );
  } catch (error) {
    console.error("Error saving receipt draft:", error);
    throw error;
  }
}

export async function getReceiptDraft(): Promise<Receipt | null> {
  try {
    const storedReceipt = await AsyncStorage.getItem(
      RECEIPT_DRAFT_KEY
    );

    if (!storedReceipt) return null;

    return normalizeStoredReceipt(JSON.parse(storedReceipt));
  } catch (error) {
    console.error("Error reading receipt draft:", error);
    return null;
  }
}

export async function clearReceiptDraft(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECEIPT_DRAFT_KEY);
  } catch (error) {
    console.error("Error deleting receipt draft:", error);
    throw error;
  }
}

// -------------------------
// PERMANENT RECEIPT
// -------------------------

export async function saveReceipt(
  receipt: Receipt
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      RECEIPT_STORAGE_KEY,
      JSON.stringify(receipt)
    );
  } catch (error) {
    console.error("Error saving receipt:", error);
    throw error;
  }
}

export async function getReceipt(): Promise<Receipt | null> {
  try {
    const storedReceipt = await AsyncStorage.getItem(
      RECEIPT_STORAGE_KEY
    );

    if (!storedReceipt) return null;

    return normalizeStoredReceipt(JSON.parse(storedReceipt));
  } catch (error) {
    console.error("Error reading receipt:", error);
    return null;
  }
}

export async function clearReceipt(): Promise<void> {
  try {
    await AsyncStorage.removeItem(RECEIPT_STORAGE_KEY);
  } catch (error) {
    console.error("Error deleting receipt:", error);
    throw error;
  }
}


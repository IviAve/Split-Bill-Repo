
import type { BillItem } from "@/context/BillContext";
import type {
  NormalizedReceipt,
  NormalizedRow,
  NormalizedSegment,
} from "@/utils/receiptNormalizer";

export type ParsedReceipt = {
  items: BillItem[];
  receiptTotal: number | null;
  receiptDiscount: number;
};

type QuantityInfo = {
  quantity: number;
  unitPrice: number;
  printedTotal: number | null;
};

type SegmentEntry = {
  segment: NormalizedSegment;
  row: NormalizedRow;
  rowIndex: number;
  y: number;
};

type PriceEntry = SegmentEntry & {
  price: number;
};

type NameEntry = SegmentEntry & {
  name: string;
};

type QuantityEntry = SegmentEntry & {
  quantity: QuantityInfo;
};

type ProductCandidate = {
  name: string;
  price: number;
  quantity: number;
  unitPrice: number;
  discount: number;
  y: number;
  index: number;
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function parseMoney(value: string): number | null {
  const amount = Number(value.replace(",", "."));

  return Number.isFinite(amount)
    ? roundMoney(amount)
    : null;
}

function extractAmounts(text: string): number[] {
  const matches = text.match(/\d+[.,]\d{2}/g) ?? [];

  return matches
    .map(parseMoney)
    .filter((value): value is number => value !== null);
}


function hasPriceInName(text: string): boolean {
  // Премахваме продуктов код от вида 34.31-0551134,
  // за да не приемаме 34.31 за цена.
  const withoutProductCode = text.replace(
    /\d+[.,]\d{2}\s*-\s*\d{4,}/g,
    ""
  );

  return extractAmounts(withoutProductCode).length > 0;
}

function cleanName(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/^[#\s]+|[#\s]+$/g, "")
    .replace(/[.\s]+$/, "")
    .trim();
}

function normalizeLabel(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}


function isPromotionalOrWebText(text: string): boolean {
  const value = text.toLowerCase();

  const hasWebAddress =
    /(?:https?:\/\/|www\.)[^\s]+/i.test(value) ||
    /\b[a-z0-9-]+(?:\.[a-z]{2,})(?:\/[^\s]*)?\b/i.test(value);

  const hasPromotionalPhrase =
    /поръчай\s+онлайн|онлайн\s+поръчка|онлайн\s+магазин|посетете\s+ни|следвайте\s+ни|благодарим\s+за\s+покупката/i.test(
      value
    );

  return hasWebAddress || hasPromotionalPhrase;
}

function isIgnoredLine(text: string): boolean {
  const normalized = normalizeLabel(text);

  const financialLabels =
    /обща сума|междинна сума|крайна сума|сума за плащане|сума за връщане|сума за получаване|за плащане|дължимо|платено|в брой|ресто|налож|кредитна карта|дебитна карта|плащане с|плащане по|отстъпк|спести|корекция|касиер|оператор|фискален бон|унп|еик|eshop|дата|час|благодарим/;

  return financialLabels.test(normalized);
}

function isFinancialLabel(text: string): boolean {
  const normalized = normalizeLabel(text);

  return /обща сума|междинна сума|крайна сума|сума за плащане|сума за получаване|сума за връщане|в брой|ресто|платено|дължимо|наложен платеж/.test(
    normalized
  );
}

function isProductName(text: string): boolean {
  const value = text.trim();
  const normalized = normalizeLabel(value);

  if (!value || value.length < 2) return false;

  // Заглавия на колоните и служебни надписи.
  if (
    normalized === "име" ||
    normalized === "кол х цена" ||
    normalized === "количество х цена" ||
    normalized === "количество цена"
  ) {
    return false;
  }

  if (isIgnoredLine(value)) return false;
  if (isPromotionalOrWebText(value)) return false;

  if (
    /обща\s+сума|междинна\s+сума|в\s*брой|ресто|pecto|платено|дължимо|сума\s+за\s+плащане|наложен\s+платеж|кредитна\s+карта|плащане\s+с|корекция|отстъпк|total|subtotal|change|cash|благодарим|артикула|фискален\s+бон|унп:|дата:|час:/i.test(
      value
    )
  ) {
    return false;
  }

  if (/^[\d\s.,xх×=БB#-]+$/i.test(value)) {
    return false;
  }

  if (
    /^(?:евро|оператор|отстъпки|отстъпка)$/i.test(
      normalized
    )
  ) {
    return false;
  }

  return /[а-яa-z]/i.test(value);
}

function parseQuantityLine(
  text: string
): QuantityInfo | null {
  const normalized = text.replace(/\s+/g, " ").trim();

  const match = normalized.match(
    /^(\d+(?:[.,]\d+)?)\s*[xх×]\s*(\d+[.,]\d{2})(?:\s*=\s*(\d+[.,]\d{2}))?(?:\s+[БB56])?$/i
  );

  if (!match) return null;

  const quantity = Number(match[1].replace(",", "."));
  const unitPrice = parseMoney(match[2]);

  const printedTotal = match[3]
    ? parseMoney(match[3])
    : null;

  if (
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    unitPrice === null
  ) {
    return null;
  }

  return {
    quantity,
    unitPrice,
    printedTotal,
  };
}

function parsePrice(text: string): number | null {
  const normalized = text.replace(/\s+/g, " ").trim();

  const match = normalized.match(
    /^(\d+[.,]\d{2})\s*[БB56]?\s*$/i
  );

  if (!match) return null;

  return parseMoney(match[1]);
}

function parseInlineProductLine(
  text: string
): { name: string; price: number } | null {
  const normalized = text.replace(/\s+/g, " ").trim();

  const match = normalized.match(
    /^(.+?)\s+(\d+[.,]\d{2})\s*[БB56]?\s*$/i
  );

  if (!match) return null;

  const name = cleanName(match[1]);
  const price = parseMoney(match[2]);

  if (
    !name ||
    price === null ||
    !isProductName(name) ||
    hasPriceInName(name)
  ) {
    return null;
  }

  return { name, price };
}


function parseNegativePrice(text: string): number | null {
  const normalized = text.replace(/\s+/g, " ").trim();

  const match = normalized.match(
    /^-(\d+[.,]\d{2})\s*[БB56]?\s*$/i
  );

  if (!match) return null;

  return parseMoney(match[1]);
}

function getEntries(
  receipt: NormalizedReceipt
): SegmentEntry[] {
  const entries: SegmentEntry[] = [];

  receipt.rows.forEach((row, rowIndex) => {
    row.segments.forEach((segment) => {
      entries.push({
        segment,
        row,
        rowIndex,
        y: segment.normalizedCenterY,
      });
    });
  });

  return entries;
}

function getMaxVerticalDistance(
  receipt: NormalizedReceipt
): number {
  if (
    !receipt.hasCoordinates ||
    !receipt.bounds ||
    receipt.bounds.height <= 0
  ) {
    return 0;
  }

  // Прагът се адаптира към размера на текста
  // и височината на конкретната бележка.
  return Math.max(
    (receipt.medianWordHeight / receipt.bounds.height) * 2.5,
    0.025
  );
}

function quantityMatches(
  quantity: QuantityInfo,
  price: number
): boolean {
  const calculated = roundMoney(
    quantity.quantity * quantity.unitPrice
  );

  if (Math.abs(calculated - price) <= 0.02) {
    return true;
  }

  return (
    quantity.printedTotal !== null &&
    Math.abs(quantity.printedTotal - price) <= 0.02
  );
}

function createBillItem(
  product: ProductCandidate,
  index: number
): BillItem {
  return {
    id: `receipt-${index + 1}`,
    name: product.name,
    quantity: product.quantity,
    unitPrice: product.unitPrice,
    discount: product.discount,
    totalPrice: product.price,
    assignedTo: [],
  };
}



function mergeNameContinuations(
  names: NameEntry[],
  prices: PriceEntry[],
  maxDistance: number
): NameEntry[] {
  const sorted = [...names].sort(
    (a, b) => a.y - b.y
  );

  const result: NameEntry[] = [];

  for (const current of sorted) {
    const previous = result[result.length - 1];

    const isShortFragment =
      current.name.length <= 5;

    if (previous && isShortFragment) {
      const distance = current.y - previous.y;

      const hasPriceBetween = prices.some(
        (price) =>
          price.y > previous.y &&
          price.y < current.y
      );

      if (
        distance > 0 &&
        distance <= maxDistance * 1.5 &&
        !hasPriceBetween
      ) {
        previous.name = cleanName(
          `${previous.name} ${current.name}`
        );
        continue;
      }
    }

    result.push({ ...current });
  }

  return result;
}

// -------------------------
// COORDINATE-BASED PARSER
// -------------------------

function buildNormalizedItems(
  receipt: NormalizedReceipt
): BillItem[] {
  const entries = getEntries(receipt);

  const prices: PriceEntry[] = [];
  const negativePrices: PriceEntry[] = [];
  const names: NameEntry[] = [];
  const quantities: QuantityEntry[] = [];
  const inlineProducts: ProductCandidate[] = [];
  
  const maxDistance = getMaxVerticalDistance(receipt);
  
  const financialLabels = entries.filter((entry) =>
    isFinancialLabel(entry.segment.text)
  );
  
  const financialDistance = receipt.bounds
  ? Math.max(
      (receipt.medianWordHeight / receipt.bounds.height) * 0.75,
      0.008
    )
  : 0.008;

const isFinancialAmount = (entry: SegmentEntry) =>
  financialLabels.some(
    (label) =>
      label.rowIndex === entry.rowIndex ||
      Math.abs(label.y - entry.y) <= financialDistance
  );

  for (const entry of entries) {
    const text = entry.segment.text.trim();

    const quantity = parseQuantityLine(text);

    if (quantity) {
      quantities.push({
        ...entry,
        quantity,
      });
      continue;
    }

    const inlineProduct = parseInlineProductLine(text);

if (inlineProduct) {
  inlineProducts.push({
    name: inlineProduct.name,
    price: inlineProduct.price,
    quantity: 1,
    unitPrice: inlineProduct.price,
    discount: 0,
    y: entry.y,
    index: entry.rowIndex,
  });

  continue;
}

    const negativePrice = parseNegativePrice(text);

if (negativePrice !== null) {
  negativePrices.push({
    ...entry,
    price: negativePrice,
  });
  continue;
}

const price = parsePrice(text);

if (price !== null) {
  if (!isFinancialAmount(entry)) {
    prices.push({
      ...entry,
      price,
    });
  }

  continue;
}

    if (
      isProductName(text) &&
      !hasPriceInName(text)
    ) {
      names.push({
        ...entry,
        name: cleanName(text),
      });
    }
  }

  


  // const maxDistance = getMaxVerticalDistance(receipt);

const mergedNames = mergeNameContinuations(
  names,
  prices,
  maxDistance
);

  const usedNames = new Set<NameEntry>();
  const usedPrices = new Set<PriceEntry>();
  const usedQuantities = new Set<QuantityEntry>();

  const products: ProductCandidate[] = [...inlineProducts];

  // 1. Първо обработваме количествата.
  // Те дават математическо доказателство коя цена
  // принадлежи на конкретен артикул.

  for (const quantityEntry of quantities) {
    const matchingPrices = prices
      .filter(
        (priceEntry) =>
          !usedPrices.has(priceEntry) &&
          quantityMatches(
            quantityEntry.quantity,
            priceEntry.price
          )
      )
      .sort(
        (a, b) =>
          Math.abs(a.y - quantityEntry.y) -
          Math.abs(b.y - quantityEntry.y)
      );

    if (matchingPrices.length === 0) continue;

    const matchedPrice = matchingPrices[0];

    const matchingNames = mergedNames
    .filter((nameEntry) => !usedNames.has(nameEntry))
    .filter(
      (nameEntry) =>
        Math.abs(nameEntry.y - matchedPrice.y) <=
        maxDistance * 2
    )
    .sort(
      (a, b) =>
        Math.abs(a.y - matchedPrice.y) -
        Math.abs(b.y - matchedPrice.y)
    );
  
  if (matchingNames.length === 0) continue;
  
  const matchedName = matchingNames[0];

    products.push({
      name: matchedName.name,
      price: matchedPrice.price,
      quantity: quantityEntry.quantity.quantity,
      unitPrice: quantityEntry.quantity.unitPrice,
      discount: 0,
      y: matchedName.y,
      index: matchedName.rowIndex,
    });

    usedNames.add(matchedName);
    usedPrices.add(matchedPrice);
    usedQuantities.add(quantityEntry);
  }

  // 2. След количествените съвпадения обработваме
  // останалите имена и цени.
  // Избираме глобално най-близките двойки,
  // вместо всяко име самостоятелно да взема
  // първата свободна цена.

  const possiblePairs: {
    name: NameEntry;
    price: PriceEntry;
    distance: number;
  }[] = [];

  for (const name of mergedNames) {
    if (usedNames.has(name)) continue;

    for (const price of prices) {
      if (usedPrices.has(price)) continue;

      const distance = Math.abs(name.y - price.y);

      if (distance <= maxDistance) {
        possiblePairs.push({
          name,
          price,
          distance,
        });
      }
    }
  }

  possiblePairs.sort(
    (a, b) => a.distance - b.distance
  );

  for (const pair of possiblePairs) {
    if (
      usedNames.has(pair.name) ||
      usedPrices.has(pair.price)
    ) {
      continue;
    }

    products.push({
      name: pair.name.name,
      price: pair.price.price,
      quantity: 1,
      unitPrice: pair.price.price,
      discount: 0,
      y: pair.name.y,
      index: pair.name.rowIndex,
    });

    usedNames.add(pair.name);
    usedPrices.add(pair.price);
  }

  // Отрицателните суми се приспадат от
// последния намерен продукт преди тях.

negativePrices.sort((a, b) => a.y - b.y);

for (const negative of negativePrices) {
  const previousProducts = products
    .filter((product) => product.y < negative.y)
    .sort((a, b) => b.y - a.y);

  const product = previousProducts[0];

  if (!product) continue;

  const discount = Math.abs(negative.price);

  product.discount = roundMoney(
    product.discount + discount
  );

  product.price = roundMoney(
    Math.max(0, product.price - discount)
  );
}
  return products
    .sort((a, b) => a.index - b.index)
    .map(createBillItem);
}

// -------------------------
// FALLBACK FOR RECEIPTS
// WITHOUT COORDINATES
// -------------------------

function buildFallbackItems(
  receipt: NormalizedReceipt
): BillItem[] {
  const products: ProductCandidate[] = [];
  const quantities: {
    rowIndex: number;
    data: QuantityInfo;
  }[] = [];

  for (const row of receipt.rows) {
    const text = row.text;

    const quantity = parseQuantityLine(text);

    if (quantity) {
      quantities.push({
        rowIndex: row.index,
        data: quantity,
      });
      continue;
    }

    if (isIgnoredLine(text)) continue;

    const priceMatch = text.match(
      /(\d+[.,]\d{2})\s*[БB56]?\s*$/i
    );

    if (priceMatch && priceMatch.index !== undefined) {
      const price = parseMoney(priceMatch[1]);

      if (price !== null) {
        const name = cleanName(
          text.slice(0, priceMatch.index)
        );

        if (isProductName(name)) {
          products.push({
            name,
            price,
            quantity: 1,
            unitPrice: price,
            discount: 0,
            y: row.index,
            index: row.index,
          });
        }

        continue;
      }
    }

    if (
      isProductName(text) &&
      !hasPriceInName(text)
    ) {
      products.push({
        name: cleanName(text),
        price: 0,
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        y: row.index,
        index: row.index,
      });
    }
  }

  const usedQuantities = new Set<number>();

  // Първо свързваме количествата с вече намерените цени.
  for (const product of products) {
    if (product.price <= 0) continue;

    const candidates = quantities
      .map((entry, index) => ({
        ...entry,
        quantityIndex: index,
      }))
      .filter(
        (entry) =>
          !usedQuantities.has(entry.quantityIndex) &&
          quantityMatches(entry.data, product.price)
      )
      .sort(
        (a, b) =>
          Math.abs(a.rowIndex - product.index) -
          Math.abs(b.rowIndex - product.index)
      );

    if (candidates.length === 0) continue;

    const match = candidates[0];

    product.quantity = match.data.quantity;
    product.unitPrice = match.data.unitPrice;

    usedQuantities.add(match.quantityIndex);
  }

  // След това обработваме самостоятелните имена,
  // чиито количества съдържат цената.

  for (const product of products) {
    if (product.price > 0) continue;

    const candidates = quantities
      .map((entry, index) => ({
        ...entry,
        quantityIndex: index,
      }))
      .filter(
        (entry) =>
          !usedQuantities.has(entry.quantityIndex) &&
          Math.abs(entry.rowIndex - product.index) <= 2
      )
      .sort(
        (a, b) =>
          Math.abs(a.rowIndex - product.index) -
          Math.abs(b.rowIndex - product.index)
      );

    if (candidates.length === 0) continue;

    const match = candidates[0];

    product.quantity = match.data.quantity;
    product.unitPrice = match.data.unitPrice;
    product.price =
      match.data.printedTotal ??
      roundMoney(
        match.data.quantity * match.data.unitPrice
      );

    usedQuantities.add(match.quantityIndex);
  }

  return products
    .filter((product) => product.price > 0)
    .map(createBillItem);
}

// -------------------------
// RECEIPT TOTALS
// -------------------------

function findNearbyAmount(
  receipt: NormalizedReceipt,
  labelRegex: RegExp
): number | null {
  const entries = getEntries(receipt);

  const label = entries.find((entry) =>
    labelRegex.test(entry.segment.text)
  );

  if (!label) return null;

  const maxDistance = getMaxVerticalDistance(receipt);

  const candidates = entries
    .filter((entry) => {
      const distance = Math.abs(entry.y - label.y);

      return (
        entry.rowIndex === label.rowIndex ||
        distance <= Math.max(maxDistance, 0.025)
      );
    })
    .map((entry) => ({
      entry,
      amounts: extractAmounts(entry.segment.text),
    }))
    .filter((item) => item.amounts.length > 0)
    .sort(
      (a, b) =>
        Math.abs(a.entry.y - label.y) -
        Math.abs(b.entry.y - label.y)
    );

  if (candidates.length === 0) {
    // При fallback редовете координатите не са налични.
    // Проверяваме същия текстов ред.
    const row = receipt.rows.find((item) =>
      labelRegex.test(item.text)
    );

    if (row) {
      const amounts = extractAmounts(row.text);

      if (amounts.length > 0) {
        return amounts[amounts.length - 1];
      }
    }

    return null;
  }

  return candidates[0].amounts[
    candidates[0].amounts.length - 1
  ];
}

function extractReceiptTotal(
  receipt: NormalizedReceipt
): number | null {
  const totalLabels = [
    /обща\s+сума/i,
    /крайна\s+сума/i,
    /сума\s+за\s+плащане/i,
    /междинна\s+сума/i,
  ];

  for (const label of totalLabels) {
    const total = findNearbyAmount(receipt, label);

    if (total !== null) return total;
  }

  return null;
}

function extractReceiptDiscount(
  receipt: NormalizedReceipt
): number {
  return (
    findNearbyAmount(
      receipt,
      /обща\s+отстъпка|отстъпка\s+общо|общо\s+отстъпки|total\s+discount/i
    ) ?? 0
  );
}

// -------------------------
// MAIN PARSER
// -------------------------

export function parseReceipt(
  receipt: NormalizedReceipt
): ParsedReceipt {
  if (!receipt || receipt.rows.length === 0) {
    return {
      items: [],
      receiptTotal: null,
      receiptDiscount: 0,
    };
  }

  const items = receipt.hasCoordinates
    ? buildNormalizedItems(receipt)
    : buildFallbackItems(receipt);

  return {
    items,
    receiptTotal: extractReceiptTotal(receipt),
    receiptDiscount: extractReceiptDiscount(receipt),
  };
}



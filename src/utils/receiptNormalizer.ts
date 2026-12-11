
import type {
  OCRLine,
  OCRWord,
} from "@/storage/receiptStorage";

// -------------------------
// TYPES
// -------------------------

export type NormalizedWord = OCRWord & {
  normalizedX: number;
  normalizedY: number;
  normalizedWidth: number;
  normalizedHeight: number;
  normalizedCenterX: number;
  normalizedCenterY: number;

  sourceLineIndex: number;
  paragraphIndex?: number;
};

export type NormalizedSegment = {
  text: string;
  words: NormalizedWord[];

  left: number;
  right: number;
  top: number;
  bottom: number;
  centerY: number;

  normalizedLeft: number;
  normalizedRight: number;
  normalizedTop: number;
  normalizedBottom: number;
  normalizedCenterY: number;

  sourceLineIndices: number[];
  paragraphIndices: number[];
};

export type NormalizedRow = {
  index: number;
  text: string;

  y: number;
  top: number;
  bottom: number;

  normalizedY: number;
  normalizedTop: number;
  normalizedBottom: number;

  words: NormalizedWord[];
  segments: NormalizedSegment[];

  sourceLineIndices: number[];
  paragraphIndices: number[];
};

export type NormalizedReceipt = {
  rows: NormalizedRow[];

  bounds: {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  } | null;

  medianWordHeight: number;
  hasCoordinates: boolean;
};

// -------------------------
// INTERNAL TYPES
// -------------------------

type RawWord = OCRWord & {
  sourceLineIndex: number;
  paragraphIndex?: number;
};

type WordBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
};

type RowGroup = {
  words: NormalizedWord[];
  anchorY: number;
};

// -------------------------
// HELPERS
// -------------------------

function cleanText(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function median(values: number[]): number {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

function uniqueNumbers(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

// -------------------------
// VALIDATION
// -------------------------

function isValidWord(word: OCRWord): boolean {
  return (
    typeof word.text === "string" &&
    word.text.trim().length > 0 &&
    Number.isFinite(word.x) &&
    Number.isFinite(word.y) &&
    Number.isFinite(word.width) &&
    Number.isFinite(word.height) &&
    word.width >= 0 &&
    word.height >= 0
  );
}

// -------------------------
// EXTRACT WORDS
// -------------------------

function extractRawWords(lines: OCRLine[]): RawWord[] {
  const result: RawWord[] = [];

  lines.forEach((line, sourceLineIndex) => {
    if (!Array.isArray(line.words)) return;

    line.words.forEach((word) => {
      if (!isValidWord(word)) return;

      const centerX =
        Number.isFinite(word.centerX)
          ? word.centerX
          : word.x + word.width / 2;

      const centerY =
        Number.isFinite(word.centerY)
          ? word.centerY
          : word.y + word.height / 2;

      result.push({
        ...word,
        centerX,
        centerY,
        sourceLineIndex,
        paragraphIndex:
          typeof line.paragraphIndex === "number"
            ? line.paragraphIndex
            : undefined,
      });
    });
  });

  return result;
}

// -------------------------
// RECEIPT BOUNDS
// -------------------------

function getBounds(words: OCRWord[]): WordBounds | null {
  if (words.length === 0) return null;

  const left = Math.min(...words.map((word) => word.x));
  const top = Math.min(...words.map((word) => word.y));

  const right = Math.max(
    ...words.map((word) => word.x + word.width)
  );

  const bottom = Math.max(
    ...words.map((word) => word.y + word.height)
  );

  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

// -------------------------
// NORMALIZE COORDINATES
// -------------------------

function normalizeWord(
  word: RawWord,
  bounds: WordBounds
): NormalizedWord {
  const normalizedX =
    bounds.width > 0
      ? (word.x - bounds.left) / bounds.width
      : 0;

  const normalizedY =
    bounds.height > 0
      ? (word.y - bounds.top) / bounds.height
      : 0;

  const normalizedWidth =
    bounds.width > 0
      ? word.width / bounds.width
      : 0;

  const normalizedHeight =
    bounds.height > 0
      ? word.height / bounds.height
      : 0;

  return {
    ...word,

    normalizedX,
    normalizedY,
    normalizedWidth,
    normalizedHeight,

    normalizedCenterX:
      bounds.width > 0
        ? (word.centerX - bounds.left) / bounds.width
        : 0,

    normalizedCenterY:
      bounds.height > 0
        ? (word.centerY - bounds.top) / bounds.height
        : 0,
  };
}

// -------------------------
// GROUP WORDS INTO VISUAL ROWS
// -------------------------


function groupWordsIntoRows(
  words: NormalizedWord[],
  medianHeight: number
): NormalizedWord[][] {
  const sorted = [...words].sort(
    (a, b) => a.centerY - b.centerY || a.x - b.x
  );

  if (sorted.length === 0) return [];

  const tolerance = Math.max(medianHeight * 0.65, 3);

  type RowGroup = {
    words: NormalizedWord[];
    anchorY: number;
  };

  const groups: RowGroup[] = [];

  for (const word of sorted) {
    let bestGroup: RowGroup | null = null;
    let smallestDistance = Infinity;

    for (const group of groups) {
      // Сравняваме с първоначалната позиция на реда.
      // Не местим anchorY при добавяне на нови думи.
      const distance = Math.abs(word.centerY - group.anchorY);

      if (
        distance <= tolerance &&
        distance < smallestDistance
      ) {
        bestGroup = group;
        smallestDistance = distance;
      }
    }

    if (bestGroup) {
      bestGroup.words.push(word);
    } else {
      groups.push({
        words: [word],
        anchorY: word.centerY,
      });
    }
  }

  return groups
    .sort((a, b) => a.anchorY - b.anchorY)
    .map((group) =>
      [...group.words].sort((a, b) => a.x - b.x)
    );
}

// -------------------------
// SPLIT ROW INTO SEGMENTS
// -------------------------

function splitIntoSegments(
  words: NormalizedWord[],
  medianHeight: number
): NormalizedSegment[] {
  const sorted = [...words].sort(
    (a, b) => a.x - b.x
  );

  if (sorted.length === 0) return [];

  // Прагът се базира на реалния размер на текста.
  // Голямата празнина между колони създава нов сегмент.
  const horizontalGapTolerance = Math.max(
    medianHeight * 2.5,
    8
  );

  const groups: NormalizedWord[][] = [];
  let currentGroup: NormalizedWord[] = [];

  for (const word of sorted) {
    const previous = currentGroup[currentGroup.length - 1];

    if (!previous) {
      currentGroup.push(word);
      continue;
    }

    const gap = word.x - (previous.x + previous.width);

    if (gap > horizontalGapTolerance) {
      groups.push(currentGroup);
      currentGroup = [word];
    } else {
      currentGroup.push(word);
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups.map((group) => {
    const left = Math.min(
      ...group.map((word) => word.x)
    );

    const right = Math.max(
      ...group.map((word) => word.x + word.width)
    );

    const top = Math.min(
      ...group.map((word) => word.y)
    );

    const bottom = Math.max(
      ...group.map((word) => word.y + word.height)
    );

    const centerY = median(
      group.map((word) => word.centerY)
    );

    const firstWord = group[0];

    return {
      text: cleanText(
        group.map((word) => word.text).join(" ")
      ),

      words: group,

      left,
      right,
      top,
      bottom,
      centerY,

      normalizedLeft: firstWord
        ? Math.min(...group.map((word) => word.normalizedX))
        : 0,

      normalizedRight: Math.max(
        ...group.map(
          (word) => word.normalizedX + word.normalizedWidth
        )
      ),

      normalizedTop: Math.min(
        ...group.map((word) => word.normalizedY)
      ),

      normalizedBottom: Math.max(
        ...group.map(
          (word) => word.normalizedY + word.normalizedHeight
        )
      ),

      normalizedCenterY: median(
        group.map((word) => word.normalizedCenterY)
      ),

      sourceLineIndices: uniqueNumbers(
        group.map((word) => word.sourceLineIndex)
      ),

      paragraphIndices: uniqueNumbers(
        group
          .map((word) => word.paragraphIndex)
          .filter((value): value is number =>
            typeof value === "number"
          )
      ),
    };
  });
}

// -------------------------
// CREATE NORMALIZED ROW
// -------------------------

function createRow(
  words: NormalizedWord[],
  index: number,
  bounds: WordBounds,
  medianHeight: number
): NormalizedRow {
  const sortedWords = [...words].sort(
    (a, b) => a.x - b.x
  );

  const top = Math.min(
    ...sortedWords.map((word) => word.y)
  );

  const bottom = Math.max(
    ...sortedWords.map(
      (word) => word.y + word.height
    )
  );

  const y = median(
    sortedWords.map((word) => word.centerY)
  );

  const segments = splitIntoSegments(
    sortedWords,
    medianHeight
  );

  return {
    index,

    text: cleanText(
      segments.map((segment) => segment.text).join(" ")
    ),

    y,
    top,
    bottom,

    normalizedY:
      bounds.height > 0
        ? (y - bounds.top) / bounds.height
        : 0,

    normalizedTop:
      bounds.height > 0
        ? (top - bounds.top) / bounds.height
        : 0,

    normalizedBottom:
      bounds.height > 0
        ? (bottom - bounds.top) / bounds.height
        : 0,

    words: sortedWords,
    segments,

    sourceLineIndices: uniqueNumbers(
      sortedWords.map((word) => word.sourceLineIndex)
    ),

    paragraphIndices: uniqueNumbers(
      sortedWords
        .map((word) => word.paragraphIndex)
        .filter((value): value is number =>
          typeof value === "number"
        )
    ),
  };
}

// -------------------------
// FALLBACK FOR OLD RECEIPTS
// -------------------------

function createFallbackRows(
  lines: OCRLine[]
): NormalizedRow[] {
  return [...lines]
    .map((line) => ({
      text: cleanText(line.text || ""),
      y: Number.isFinite(line.y) ? line.y : 0,
      paragraphIndex: line.paragraphIndex,
    }))
    .filter((line) => line.text.length > 0)
    .sort((a, b) => a.y - b.y)
    .map((line, index) => ({
      index,
      text: line.text,

      y: line.y,
      top: line.y,
      bottom: line.y,

      normalizedY: 0,
      normalizedTop: 0,
      normalizedBottom: 0,

      words: [],

      segments: [
        {
          text: line.text,
          words: [],

          left: 0,
          right: 0,
          top: line.y,
          bottom: line.y,
          centerY: line.y,

          normalizedLeft: 0,
          normalizedRight: 0,
          normalizedTop: 0,
          normalizedBottom: 0,
          normalizedCenterY: 0,

          sourceLineIndices: [],
          paragraphIndices:
            typeof line.paragraphIndex === "number"
              ? [line.paragraphIndex]
              : [],
        },
      ],

      sourceLineIndices: [],
      paragraphIndices:
        typeof line.paragraphIndex === "number"
          ? [line.paragraphIndex]
          : [],
    }));
}

// -------------------------
// MAIN NORMALIZER
// -------------------------

export function normalizeReceipt(
  lines: OCRLine[]
): NormalizedReceipt {
  if (!Array.isArray(lines) || lines.length === 0) {
    return {
      rows: [],
      bounds: null,
      medianWordHeight: 0,
      hasCoordinates: false,
    };
  }

  const rawWords = extractRawWords(lines);

  // Старите бележки може да нямат координати.
  if (rawWords.length === 0) {
    return {
      rows: createFallbackRows(lines),
      bounds: null,
      medianWordHeight: 0,
      hasCoordinates: false,
    };
  }

  const bounds = getBounds(rawWords);

  if (!bounds) {
    return {
      rows: createFallbackRows(lines),
      bounds: null,
      medianWordHeight: 0,
      hasCoordinates: false,
    };
  }

  const heights = rawWords
    .map((word) => word.height)
    .filter((height) => height > 0);

  const medianHeight = median(heights);

  const normalizedWords = rawWords.map((word) =>
    normalizeWord(word, bounds)
  );

  const groupedRows = groupWordsIntoRows(
    normalizedWords,
    medianHeight
  );

  const rows = groupedRows.map((words, index) =>
    createRow(words, index, bounds, medianHeight)
  );

  return {
    rows,
    bounds,
    medianWordHeight: medianHeight,
    hasCoordinates: true,
  };
}


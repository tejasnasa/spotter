const WARNING_PATTERNS = [
  /\bchest\s+pain\b/i,
  /\bfaint(ed|ing)?\b/i,
  /\bpassed\s+out\b/i,
  /\bcan'?t\s+breathe\b/i,
  /\bshort(ness)?\s+of\s+breath\b/i,
  /\bdizz(y|iness)\b/i,
  /\bsharp\s+pain\b/i,
  /\bsevere\s+pain\b/i,
  /\bbroken\s+bone\b/i,
  /\bfractur(e|ed)\b/i,
  /\bsurgery\b/i,
  /\bconcussion\b/i,
  /\bbleeding\b/i,
  /\bheart\s+(attack|pain|racing)\b/i,
];

export interface SafetyCheckResult {
  blocked: boolean;
  reason?: string;
}

export function checkDailyNoteSafety(note: string | undefined | null): SafetyCheckResult {
  if (!note || note.trim() === "") {
    return { blocked: false };
  }
  const text = note.slice(0, 140);
  for (const pattern of WARNING_PATTERNS) {
    if (pattern.test(text)) {
      return {
        blocked: true,
        reason: "Warning sign detected in daily note",
      };
    }
  }
  return { blocked: false };
}

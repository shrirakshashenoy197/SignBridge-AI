export type SentenceLanguage = 'en' | 'kn';

type GroupKind =
  | 'painLocatable'
  | 'symptomClause'
  | 'bodyPart'
  | 'sinceWhen'
  | 'needItem'
  | 'statement'
  | 'yesNo';

interface CardRule {
  id: string;
  group: GroupKind;
  matchTexts: string[];
  en: {
    phrase: string;
    bareBody?: string;
    clausePrefix?: string;
  };
  kn: {
    phrase: string;
    bareBody?: string;
    locativeBody?: string;
    painNoun?: string;
  };
}

const CARD_RULES: CardRule[] = [
  // Pain (locatable to body parts)
  {
    id: 'pain-general',
    group: 'painLocatable',
    matchTexts: ['i have pain', 'ನನಗೆ ನೋವಾಗುತ್ತಿದೆ', 'pain', 'ನೋವು'],
    en: { phrase: 'pain' },
    kn: { phrase: 'ನೋವು', painNoun: 'ನೋವು' },
  },
  {
    id: 'pain-sharp',
    group: 'painLocatable',
    matchTexts: ['sharp pain', 'ಚುಚ್ಚುವ ನೋವು'],
    en: { phrase: 'sharp pain' },
    kn: { phrase: 'ಚುಚ್ಚುವ ನೋವು', painNoun: 'ಚುಚ್ಚುವ ನೋವು' },
  },
  {
    id: 'pain-burning',
    group: 'painLocatable',
    matchTexts: ['burning feeling', 'ಉರಿ ಅನುಭವ'],
    en: { phrase: 'a burning feeling' },
    kn: { phrase: 'ಉರಿ ಅನುಭವ', painNoun: 'ಉರಿ ಅನುಭವ' },
  },
  {
    id: 'pain-swelling',
    group: 'painLocatable',
    matchTexts: ['swelling', 'ಊತ ಇದೆ'],
    en: { phrase: 'swelling' },
    kn: { phrase: 'ಊತ', painNoun: 'ಊತ' },
  },

  // Body parts
  {
    id: 'body-head',
    group: 'bodyPart',
    matchTexts: ['head', 'ತಲೆ'],
    en: { phrase: 'head', bareBody: 'head' },
    kn: { phrase: 'ತಲೆ', bareBody: 'ತಲೆ', locativeBody: 'ತಲೆಯಲ್ಲಿ' },
  },
  {
    id: 'body-chest',
    group: 'bodyPart',
    matchTexts: ['chest', 'ಎದೆ'],
    en: { phrase: 'chest', bareBody: 'chest' },
    kn: { phrase: 'ಎದೆ', bareBody: 'ಎದೆ', locativeBody: 'ಎದೆಯಲ್ಲಿ' },
  },
  {
    id: 'body-stomach',
    group: 'bodyPart',
    matchTexts: ['stomach', 'ಹೊಟ್ಟೆ'],
    en: { phrase: 'stomach', bareBody: 'stomach' },
    kn: { phrase: 'ಹೊಟ್ಟೆ', bareBody: 'ಹೊಟ್ಟೆ', locativeBody: 'ಹೊಟ್ಟೆಯಲ್ಲಿ' },
  },
  {
    id: 'body-throat',
    group: 'bodyPart',
    matchTexts: ['throat', 'ಗಂಟಲು'],
    en: { phrase: 'throat', bareBody: 'throat' },
    kn: { phrase: 'ಗಂಟಲು', bareBody: 'ಗಂಟಲು', locativeBody: 'ಗಂಟಲಿನಲ್ಲಿ' },
  },
  {
    id: 'body-back',
    group: 'bodyPart',
    matchTexts: ['back', 'ಬೆನ್ನು'],
    en: { phrase: 'back', bareBody: 'back' },
    kn: { phrase: 'ಬೆನ್ನು', bareBody: 'ಬೆನ್ನು', locativeBody: 'ಬೆನ್ನಿನಲ್ಲಿ' },
  },
  {
    id: 'body-arm-leg',
    group: 'bodyPart',
    matchTexts: ['arm or leg', 'ಕೈ ಅಥವಾ ಕಾಲು'],
    en: { phrase: 'arm or leg', bareBody: 'arm or leg' },
    kn: { phrase: 'ಕೈ ಅಥವಾ ಕಾಲು', bareBody: 'ಕೈ ಅಥವಾ ಕಾಲು', locativeBody: 'ಕೈ ಅಥವಾ ಕಾಲಿನಲ್ಲಿ' },
  },

  // Since when
  {
    id: 'when-today',
    group: 'sinceWhen',
    matchTexts: ['since today', 'ಇಂದಿನಿಂದ'],
    en: { phrase: 'since today' },
    kn: { phrase: 'ಇಂದಿನಿಂದ' },
  },
  {
    id: 'when-yesterday',
    group: 'sinceWhen',
    matchTexts: ['since yesterday', 'ನಿನ್ನೆಯಿಂದ'],
    en: { phrase: 'since yesterday' },
    kn: { phrase: 'ನಿನ್ನೆಯಿಂದ' },
  },
  {
    id: 'when-days',
    group: 'sinceWhen',
    matchTexts: ['few days', 'ಕೆಲವು ದಿನಗಳಿಂದ'],
    en: { phrase: 'for a few days' },
    kn: { phrase: 'ಕೆಲವು ದಿನಗಳಿಂದ' },
  },
  {
    id: 'when-week',
    group: 'sinceWhen',
    matchTexts: ['more than a week', 'ಒಂದು ವಾರಕ್ಕಿಂತ ಹೆಚ್ಚು'],
    en: { phrase: 'for more than a week' },
    kn: { phrase: 'ಒಂದು ವಾರಕ್ಕಿಂತ ಹೆಚ್ಚು ಕಾಲದಿಂದ' },
  },

  // Food symptoms, washroom symptoms, feelings, medicine allergy/taken
  {
    id: 'food-cant-eat',
    group: 'symptomClause',
    matchTexts: ['cannot eat', 'ತಿನ್ನಲು ಆಗುತ್ತಿಲ್ಲ'],
    en: { phrase: 'I cannot eat' },
    kn: { phrase: 'ತಿನ್ನಲು ಆಗುತ್ತಿಲ್ಲ' },
  },
  {
    id: 'food-nausea',
    group: 'symptomClause',
    matchTexts: ['feel nauseous', 'ವಾಂತಿ ಬರುವಂತಿದೆ'],
    en: { phrase: 'I feel nauseous' },
    kn: { phrase: 'ವಾಂತಿ ಬರುವಂತಿದೆ' },
  },
  {
    id: 'washroom-irregular-motion',
    group: 'symptomClause',
    matchTexts: ['irregular motion', 'ಅನಿಯಮಿತ ಮಲವಿಸರ್ಜನೆ'],
    en: { phrase: 'I have irregular motion' },
    kn: { phrase: 'ಅನಿಯಮಿತ ಮಲವಿಸರ್ಜನೆ ಇದೆ' },
  },
  {
    id: 'washroom-loose-motion',
    group: 'symptomClause',
    matchTexts: ['loose motion', 'ಸಡಿಲ ಮಲವಿಸರ್ಜನೆ (ಭೇದಿ)'],
    en: { phrase: 'I have loose motion' },
    kn: { phrase: 'ಸಡಿಲ ಮಲವಿಸರ್ಜನೆ (ಭೇದಿ) ಆಗುತ್ತಿದೆ' },
  },
  {
    id: 'washroom-no-motion',
    group: 'symptomClause',
    matchTexts: ['no motion', 'ಮಲವಿಸರ್ಜನೆ ಆಗುತ್ತಿಲ್ಲ'],
    en: { phrase: 'I have no motion' },
    kn: { phrase: 'ಮಲವಿಸರ್ಜನೆ ಆಗುತ್ತಿಲ್ಲ' },
  },
  {
    id: 'feel-dizzy',
    group: 'symptomClause',
    matchTexts: ['feeling dizzy', 'ತಲೆ ಸುತ್ತುತ್ತಿದೆ'],
    en: { phrase: 'I feel dizzy' },
    kn: { phrase: 'ತಲೆ ಸುತ್ತುತ್ತಿದೆ' },
  },
  {
    id: 'feel-breath',
    group: 'symptomClause',
    matchTexts: ['hard to breathe', 'ಉಸಿರಾಡಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ'],
    en: { phrase: 'it is hard to breathe' },
    kn: { phrase: 'ಉಸಿರಾಡಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ' },
  },
  {
    id: 'feel-cold',
    group: 'symptomClause',
    matchTexts: ['feeling cold', 'ಚಳಿಯಾಗುತ್ತಿದೆ'],
    en: { phrase: 'I feel cold' },
    kn: { phrase: 'ಚಳಿಯಾಗುತ್ತಿದೆ' },
  },
  {
    id: 'feel-anxious',
    group: 'symptomClause',
    matchTexts: ['feeling scared or anxious', 'ಭಯ ಅಥವಾ ಆತಂಕವಾಗುತ್ತಿದೆ'],
    en: { phrase: 'I feel scared or anxious' },
    kn: { phrase: 'ಭಯ ಅಥವಾ ಆತಂಕವಾಗುತ್ತಿದೆ' },
  },
  {
    id: 'feel-tired',
    group: 'symptomClause',
    matchTexts: ['very tired', 'ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ'],
    en: { phrase: 'I am very tired' },
    kn: { phrase: 'ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ' },
  },
  {
    id: 'med-allergy',
    group: 'symptomClause',
    matchTexts: ['medicine allergy', 'ಔಷಧಿ ಅಲರ್ಜಿ ಇದೆ'],
    en: { phrase: 'I have a medicine allergy' },
    kn: { phrase: 'ನನಗೆ ಔಷಧಿ ಅಲರ್ಜಿ ಇದೆ' },
  },
  {
    id: 'med-taken',
    group: 'symptomClause',
    matchTexts: ['already took medicine', 'ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೇನೆ'],
    en: { phrase: 'I already took medicine' },
    kn: { phrase: 'ನಾನು ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೇನೆ' },
  },

  // Other needs (requests)
  {
    id: 'water-need',
    group: 'needItem',
    matchTexts: ['i need water', 'ನನಗೆ ನೀರು ಬೇಕು', 'water', 'ನೀರು'],
    en: { phrase: 'water' },
    kn: { phrase: 'ನೀರು' },
  },
  {
    id: 'water-warm',
    group: 'needItem',
    matchTexts: ['warm water please', 'ಬಿಸಿ ನೀರು ಕೊಡಿ'],
    en: { phrase: 'warm water' },
    kn: { phrase: 'ಬಿಸಿ ನೀರು' },
  },
  {
    id: 'med-need',
    group: 'needItem',
    matchTexts: ['need pain medicine', 'ನೋವಿನ ಔಷಧಿ ಬೇಕು'],
    en: { phrase: 'pain medicine' },
    kn: { phrase: 'ನೋವಿನ ಔಷಧಿ' },
  },

  // Statements (hunger, thirst)
  {
    id: 'water-thirsty',
    group: 'statement',
    matchTexts: ['very thirsty', 'ತುಂಬಾ ಬಾಯಾರಿಕೆಯಾಗಿದೆ'],
    en: { phrase: 'I am very thirsty' },
    kn: { phrase: 'ನನಗೆ ತುಂಬಾ ಬಾಯಾರಿಕೆಯಾಗಿದೆ' },
  },
  {
    id: 'food-hungry',
    group: 'statement',
    matchTexts: ['i am hungry', 'ನನಗೆ ಹಸಿವಾಗಿದೆ'],
    en: { phrase: 'I am hungry' },
    kn: { phrase: 'ನನಗೆ ಹಸಿವಾಗಿದೆ' },
  },

  // Yes / No & communication requests
  {
    id: 'yn-yes',
    group: 'yesNo',
    matchTexts: ['yes', 'ಹೌದು'],
    en: { phrase: 'Yes' },
    kn: { phrase: 'ಹೌದು' },
  },
  {
    id: 'yn-no',
    group: 'yesNo',
    matchTexts: ['no', 'ಇಲ್ಲ'],
    en: { phrase: 'No' },
    kn: { phrase: 'ಇಲ್ಲ' },
  },
  {
    id: 'yn-dont-know',
    group: 'yesNo',
    matchTexts: ['i do not know', 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ'],
    en: { phrase: 'I do not know' },
    kn: { phrase: 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ' },
  },
  {
    id: 'yn-understand',
    group: 'yesNo',
    matchTexts: ['please write or sign slower', 'ದಯವಿಟ್ಟು ಬರೆದು ಅಥವಾ ನಿಧಾನವಾಗಿ ತೋರಿಸಿ'],
    en: { phrase: 'Please write or sign slower' },
    kn: { phrase: 'ದಯವಿಟ್ಟು ಬರೆದು ಅಥವಾ ನಿಧಾನವಾಗಿ ತೋರಿಸಿ' },
  },
];

const RULE_BY_TOKEN = new Map<string, CardRule>();
for (const rule of CARD_RULES) {
  for (const text of rule.matchTexts) {
    RULE_BY_TOKEN.set(text.trim().toLowerCase(), rule);
  }
}

function joinListEn(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function joinListKn(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} ಮತ್ತು ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} ಮತ್ತು ${items[items.length - 1]}`;
}

function capitalizeEn(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function ensurePeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (/[.!?]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

function extractPainLevelFromToken(token: string): number | null {
  const match = token.match(
    /^(?:pain\s*(?:level)?\s*([1-5])\s*(?:\/\s*5|out of 5)?|ನೋವಿನ\s*ಮಟ್ಟ\s*([1-5])\s*\/\s*5|ನೋವು\s*([1-5])\s*\/\s*5)$/i
  );
  if (!match) return null;
  const num = Number(match[1] ?? match[2] ?? match[3]);
  return Number.isInteger(num) && num >= 1 && num <= 5 ? num : null;
}

export function buildRuleBasedSentence(
  words: string[],
  language: SentenceLanguage,
  painLevel?: number | null
): string {
  const seenKeys = new Set<string>();
  const painLocatables: CardRule[] = [];
  const symptomClauses: CardRule[] = [];
  const bodyParts: CardRule[] = [];
  const sinceWhens: CardRule[] = [];
  const needItems: CardRule[] = [];
  const statements: CardRule[] = [];
  const yesNos: CardRule[] = [];
  const extraTokens: string[] = [];

  let effectivePainLevel: number | null =
    typeof painLevel === 'number' && Number.isInteger(painLevel) && painLevel >= 1 && painLevel <= 5
      ? painLevel
      : null;

  for (const raw of words) {
    const clean = raw.trim();
    if (!clean) continue;

    const parsedPain = extractPainLevelFromToken(clean);
    if (parsedPain !== null) {
      if (effectivePainLevel === null) {
        effectivePainLevel = parsedPain;
      }
      continue;
    }

    const normalized = clean.toLowerCase();
    const rule = RULE_BY_TOKEN.get(normalized);
    const dedupeKey = rule ? `rule:${rule.id}` : `raw:${normalized}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    if (!rule) {
      extraTokens.push(clean);
      continue;
    }

    switch (rule.group) {
      case 'painLocatable':
        painLocatables.push(rule);
        break;
      case 'symptomClause':
        symptomClauses.push(rule);
        break;
      case 'bodyPart':
        bodyParts.push(rule);
        break;
      case 'sinceWhen':
        sinceWhens.push(rule);
        break;
      case 'needItem':
        needItems.push(rule);
        break;
      case 'statement':
        statements.push(rule);
        break;
      case 'yesNo':
        yesNos.push(rule);
        break;
    }
  }

  const sentences: string[] = [];

  if (language === 'en') {
    const bodySuffix =
      bodyParts.length > 0
        ? `in my ${joinListEn(bodyParts.map((b) => b.en.bareBody ?? b.en.phrase))}`
        : '';
    const whenSuffix =
      sinceWhens.length > 0 ? joinListEn(sinceWhens.map((w) => w.en.phrase)) : '';

    let usedWhen = false;

    // 1. Locatable pain / swelling + body part + since when
    if (painLocatables.length > 0) {
      const painExpr = joinListEn(painLocatables.map((p) => p.en.phrase));
      const parts = [`I have ${painExpr}`];
      if (bodySuffix) parts.push(bodySuffix);
      if (whenSuffix) {
        parts.push(whenSuffix);
        usedWhen = true;
      }
      sentences.push(ensurePeriod(parts.join(' ')));
    } else if (bodyParts.length > 0) {
      if (effectivePainLevel !== null) {
        const parts = [`I have pain ${bodySuffix}`];
        if (whenSuffix) {
          parts.push(whenSuffix);
          usedWhen = true;
        }
        sentences.push(ensurePeriod(parts.join(' ')));
      } else {
        const parts = [`It affects my ${joinListEn(bodyParts.map((b) => b.en.bareBody ?? b.en.phrase))}`];
        if (whenSuffix) {
          parts.push(whenSuffix);
          usedWhen = true;
        }
        sentences.push(ensurePeriod(parts.join(' ')));
      }
    }

    // 2. Other symptom clauses
    if (symptomClauses.length > 0) {
      const clauseStrings = symptomClauses.map((s) => s.en.phrase);
      let combined = joinListEn(clauseStrings);
      combined = capitalizeEn(combined);
      if (!usedWhen && whenSuffix) {
        combined = `${combined} ${whenSuffix}`;
        usedWhen = true;
      }
      sentences.push(ensurePeriod(combined));
    }

    // If only sinceWhen (+ maybe painLevel/other) was selected without pain/body/symptoms
    if (!usedWhen && whenSuffix) {
      if (effectivePainLevel !== null) {
        sentences.push(ensurePeriod(`I have pain ${whenSuffix}`));
      } else {
        sentences.push(ensurePeriod(capitalizeEn(whenSuffix)));
      }
    }

    // 3. Pain level
    if (effectivePainLevel !== null) {
      sentences.push(`My pain level is ${effectivePainLevel} out of 5.`);
    }

    // 4. Needs
    if (needItems.length > 0) {
      sentences.push(`I need ${joinListEn(needItems.map((n) => n.en.phrase))}.`);
    }

    // 5. Statements & Yes/No & extra tokens
    for (const st of statements) {
      sentences.push(ensurePeriod(capitalizeEn(st.en.phrase)));
    }

    for (const yn of yesNos) {
      sentences.push(ensurePeriod(capitalizeEn(yn.en.phrase)));
    }

    if (extraTokens.length > 0) {
      sentences.push(ensurePeriod(capitalizeEn(extraTokens.join(', '))));
    }

    return sentences.join(' ').trim();
  }

  // Kannada sentence generation
  const bodyLocativeText =
    bodyParts.length === 1
      ? bodyParts[0].kn.locativeBody ?? `${bodyParts[0].kn.phrase}ಯಲ್ಲಿ`
      : bodyParts.length > 1
        ? `${bodyParts
            .slice(0, -1)
            .map((b) => b.kn.bareBody ?? b.kn.phrase)
            .join(', ')} ಮತ್ತು ${
            bodyParts[bodyParts.length - 1].kn.locativeBody ??
            bodyParts[bodyParts.length - 1].kn.phrase
          }`
        : '';

  const whenPrefix =
    sinceWhens.length > 0 ? joinListKn(sinceWhens.map((w) => w.kn.phrase)) : '';
  let usedWhen = false;

  // 1. Pain + body parts + since when
  if (painLocatables.length > 0) {
    const parts: string[] = [];
    if (whenPrefix) {
      parts.push(whenPrefix);
      usedWhen = true;
    }
    parts.push('ನನಗೆ');
    if (bodyLocativeText) {
      parts.push(bodyLocativeText);
    }

    if (painLocatables.length === 1) {
      const only = painLocatables[0];
      if (only.id === 'pain-general') {
        parts.push('ನೋವಾಗುತ್ತಿದೆ');
      } else if (only.id === 'pain-burning') {
        parts.push('ಉರಿ ಅನುಭವ ಆಗುತ್ತಿದೆ');
      } else {
        parts.push(`${only.kn.painNoun ?? only.kn.phrase} ಇದೆ`);
      }
    } else {
      const nouns = painLocatables.map((p) => p.kn.painNoun ?? p.kn.phrase);
      parts.push(`${joinListKn(nouns)} ಇದೆ`);
    }

    sentences.push(ensurePeriod(parts.join(' ')));
  } else if (bodyParts.length > 0) {
    const parts: string[] = [];
    if (whenPrefix) {
      parts.push(whenPrefix);
      usedWhen = true;
    }
    if (effectivePainLevel !== null) {
      parts.push(`ನನಗೆ ${bodyLocativeText} ನೋವಾಗುತ್ತಿದೆ`);
    } else {
      parts.push(`ನನಗೆ ${bodyLocativeText} ಸಮಸ್ಯೆ ಇದೆ`);
    }
    sentences.push(ensurePeriod(parts.join(' ')));
  }

  // 2. Other symptom clauses
  if (symptomClauses.length > 0) {
    const joinedSymptoms = joinListKn(symptomClauses.map((s) => s.kn.phrase));
    if (!usedWhen && whenPrefix) {
      sentences.push(ensurePeriod(`${whenPrefix} ${joinedSymptoms}`));
      usedWhen = true;
    } else {
      sentences.push(ensurePeriod(joinedSymptoms));
    }
  }

  // Since when standalone (or with painLevel)
  if (!usedWhen && whenPrefix) {
    if (effectivePainLevel !== null) {
      sentences.push(ensurePeriod(`${whenPrefix} ನೋವಾಗುತ್ತಿದೆ`));
    } else {
      sentences.push(ensurePeriod(whenPrefix));
    }
  }

  // 3. Pain level
  if (effectivePainLevel !== null) {
    sentences.push(`ನೋವಿನ ಮಟ್ಟ ${effectivePainLevel}/5 ಇದೆ.`);
  }

  // 4. Needs
  if (needItems.length > 0) {
    sentences.push(`ನನಗೆ ${joinListKn(needItems.map((n) => n.kn.phrase))} ಬೇಕು.`);
  }

  // 5. Statements, Yes/No, Extra tokens
  for (const st of statements) {
    sentences.push(ensurePeriod(st.kn.phrase));
  }

  for (const yn of yesNos) {
    sentences.push(ensurePeriod(yn.kn.phrase));
  }

  if (extraTokens.length > 0) {
    sentences.push(ensurePeriod(extraTokens.join(', ')));
  }

  return sentences.join(' ').trim();
}

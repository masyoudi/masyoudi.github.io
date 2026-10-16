const LOREM_WORDS = [
  'ad', 'adipiscing', 'aliqua', 'aliquip', 'amet', 'anim', 'aute', 'cillum', 'commodo',
  'consectetur', 'consequat', 'culpa', 'cupidatat', 'deserunt', 'do', 'dolor', 'dolore',
  'duis', 'ea', 'eiusmod', 'elit', 'enim', 'esse', 'est', 'et', 'eu', 'ex', 'excepteur',
  'exercitation', 'fugiat', 'id', 'in', 'incididunt', 'ipsum', 'irure', 'labore', 'laboris',
  'laborum', 'lorem', 'magna', 'minim', 'mollit', 'nisi', 'non', 'nostrud', 'nulla',
  'occaecat', 'officia', 'pariatur', 'proident', 'qui', 'quis', 'reprehenderit', 'sint',
  'sit', 'sunt', 'tempor', 'ullamco', 'velit', 'veniam', 'voluptate'
];

const ENGLISH_WORDS = [
  'ability', 'about', 'above', 'accept', 'access', 'across', 'action', 'active', 'actual',
  'address', 'after', 'again', 'against', 'agency', 'almost', 'already', 'always', 'among',
  'amount', 'analysis', 'animal', 'another', 'answer', 'anyone', 'appear', 'apply', 'approach',
  'area', 'around', 'arrive', 'article', 'artist', 'aspect', 'attack', 'author', 'balance',
  'become', 'before', 'begin', 'behavior', 'behind', 'believe', 'benefit', 'better', 'between',
  'beyond', 'billion', 'brother', 'budget', 'build', 'business', 'camera', 'campaign', 'capital',
  'career', 'center', 'central', 'century', 'certain', 'chance', 'change', 'charge', 'choice',
  'choose', 'church', 'citizen', 'clear', 'client', 'coach', 'common', 'company', 'compare',
  'complex', 'computer', 'concept', 'concern', 'condition', 'conference', 'consider', 'contain',
  'continue', 'control', 'country', 'course', 'create', 'cultural', 'current', 'customer', 'damage',
  'daughter', 'decade', 'decide', 'decision', 'defense', 'degree', 'describe', 'design', 'despite',
  'detail', 'develop', 'device', 'differ', 'dinner', 'direction', 'director', 'discover', 'discuss',
  'disease', 'doctor', 'during', 'economic', 'economy', 'edge', 'education', 'effect', 'effort',
  'election', 'electric', 'element', 'energy', 'enjoy', 'enough', 'ensure', 'entire', 'evening',
  'evidence', 'example', 'executive', 'exist', 'expect', 'expert', 'explain', 'factor', 'family',
  'father', 'federal', 'feeling', 'figure', 'financial', 'finger', 'finish', 'flight', 'focus',
  'follow', 'foreign', 'forget', 'former', 'forward', 'foundation', 'friend', 'future', 'garden',
  'general', 'generation', 'global', 'government', 'ground', 'growth', 'happen', 'health', 'history',
  'hospital', 'identity', 'imagine', 'impact', 'important', 'improve', 'include', 'increase', 'indeed',
  'indicate', 'industry', 'inside', 'instead', 'institution', 'interest', 'international', 'interview',
  'investment', 'kitchen', 'knowledge', 'language', 'leader', 'learning', 'letter', 'machine',
  'maintain', 'majority', 'manage', 'management', 'manager', 'market', 'marriage', 'material',
  'measure', 'medical', 'meeting', 'member', 'memory', 'message', 'method', 'middle', 'military',
  'minute', 'mission', 'modern', 'moment', 'movement', 'nation', 'national', 'nature', 'necessary',
  'network', 'newspaper', 'nothing', 'number', 'officer', 'official', 'operate', 'operation', 'option',
  'organization', 'painting', 'parent', 'participant', 'particular', 'partner', 'patient', 'pattern',
  'performance', 'perhaps', 'personal', 'picture', 'platform', 'policy', 'popular', 'population',
  'position', 'positive', 'possible', 'practice', 'prepare', 'present', 'president', 'pressure',
  'prevent', 'private', 'probably', 'problem', 'process', 'produce', 'product', 'program', 'project',
  'property', 'protect', 'provide', 'public', 'purpose', 'quality', 'question', 'reality', 'receive',
  'recognize', 'record', 'reduce', 'reflect', 'region', 'relation', 'remember', 'represent', 'require',
  'research', 'resource', 'respond', 'response', 'result', 'return', 'reveal', 'science', 'scientist',
  'section', 'security', 'service', 'several', 'shoulder', 'similar', 'simple', 'situation', 'society',
  'solution', 'someone', 'something', 'source', 'special', 'specific', 'standard', 'statement', 'station',
  'strategy', 'structure', 'student', 'subject', 'success', 'support', 'surface', 'system', 'teacher',
  'technology', 'television', 'thousand', 'throughout', 'together', 'tonight', 'traditional', 'training',
  'treatment', 'understand', 'various', 'vehicle', 'victim', 'violence', 'virtual', 'weapon', 'window'
];

export type StringEnclosure = 'none' | 'quotes' | 'single' | 'brackets' | 'braces';
export type TextMode = 'words' | 'sentences' | 'paragraphs' | 'characters';
export type TextType = 'lorem' | 'english';
export type HtmlWrapper = 'none' | 'p' | 'li';

export interface RandomStringOptions {
  length: number;
  count: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  customCharset?: string;
  enclosure?: StringEnclosure;
}

export interface RandomTextOptions {
  mode: TextMode;
  count: number;
  lengthPerItem?: number;
  type: TextType;
  startWithLorem: boolean;
  htmlWrapper: HtmlWrapper;
}

export interface TextStats {
  charactersWithSpaces: number;
  charactersWithoutSpaces: number;
  words: number;
  lines: number;
  estimatedBytes: number;
}

/**
 * Returns a cryptographically secure random integer in [0, max) using rejection sampling to eliminate modulo bias.
 */
export function getSecureRandomInt(max: number): number {
  if (max <= 1) {
    return 0;
  }
  const limit = 0xFFFFFFFF - (0xFFFFFFFF % max);
  const arr = new Uint32Array(1);
  let rand: number;
  do {
    crypto.getRandomValues(arr);
    rand = arr[0]!;
  } while (rand >= limit);
  return rand % max;
}

/**
 * Generates an array of random strings with customizable charset, length, and quantity.
 */
export function generateRandomStrings(options: RandomStringOptions): string[] {
  let charset = '';
  if (options.customCharset && options.customCharset.trim().length > 0) {
    charset = options.customCharset.trim();
  }
  else {
    if (options.uppercase) {
      charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    }
    if (options.lowercase) {
      charset += 'abcdefghijklmnopqrstuvwxyz';
    }
    if (options.numbers) {
      charset += '0123456789';
    }
    if (options.symbols) {
      charset += '!@#$%^&*()_+-=[]{}|;:,.<>?~';
    }
    if (options.excludeAmbiguous) {
      charset = charset.replace(/[0Oo1lI|]/g, '');
    }
  }

  if (charset.length === 0) {
    return [];
  }

  const length = Math.max(1, Math.min(1024, Math.floor(options.length)));
  const count = Math.max(1, Math.min(500, Math.floor(options.count)));
  const results: string[] = [];

  for (let i = 0; i < count; i++) {
    let str = '';
    for (let j = 0; j < length; j++) {
      const idx = getSecureRandomInt(charset.length);
      str += charset[idx];
    }
    if (options.enclosure === 'quotes') {
      str = `"${str}"`;
    }
    else if (options.enclosure === 'single') {
      str = `'${str}'`;
    }
    else if (options.enclosure === 'brackets') {
      str = `[${str}]`;
    }
    else if (options.enclosure === 'braces') {
      str = `{${str}}`;
    }
    results.push(str);
  }

  return results;
}

function generateSentence(dictionary: string[], wordCount: number, startWithLorem: boolean): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i++) {
    if (startWithLorem && i === 0) {
      words.push('Lorem');
    }
    else if (startWithLorem && i === 1) {
      words.push('ipsum');
    }
    else if (startWithLorem && i === 2) {
      words.push('dolor');
    }
    else if (startWithLorem && i === 3) {
      words.push('sit');
    }
    else if (startWithLorem && i === 4) {
      words.push('amet');
    }
    else {
      words.push(dictionary[getSecureRandomInt(dictionary.length)]!);
    }
  }

  words[0] = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1);

  if (wordCount > 7 && !startWithLorem) {
    const commaPos = 3 + getSecureRandomInt(wordCount - 5);
    words[commaPos] = words[commaPos] + ',';
  }

  return words.join(' ') + '.';
}

/**
 * Generates an array of words, sentences, or paragraphs of dummy text with customizable length and count.
 */
export function generateDummyText(options: RandomTextOptions): string[] {
  const dictionary = options.type === 'english' ? ENGLISH_WORDS : LOREM_WORDS;
  const count = Math.max(1, Math.min(500, Math.floor(options.count)));
  const results: string[] = [];

  const getRandomWord = () => dictionary[getSecureRandomInt(dictionary.length)]!;

  if (options.mode === 'words') {
    const wordsPerItem = Math.max(1, Math.min(500, Math.floor(options.lengthPerItem ?? 10)));
    for (let i = 0; i < count; i++) {
      const words: string[] = [];
      for (let j = 0; j < wordsPerItem; j++) {
        if (i === 0 && j === 0 && options.startWithLorem) {
          words.push('Lorem');
        }
        else if (i === 0 && j === 1 && options.startWithLorem) {
          words.push('ipsum');
        }
        else {
          words.push(getRandomWord());
        }
      }
      let line = words.join(' ');
      if (options.htmlWrapper === 'p') {
        line = `<p>${line}</p>`;
      }
      else if (options.htmlWrapper === 'li') {
        line = `<li>${line}</li>`;
      }
      results.push(line);
    }
  }
  else if (options.mode === 'sentences') {
    const wordsPerSentence = Math.max(4, Math.min(40, Math.floor(options.lengthPerItem ?? 10)));
    for (let i = 0; i < count; i++) {
      let sentence = generateSentence(dictionary, wordsPerSentence, i === 0 && options.startWithLorem);
      if (options.htmlWrapper === 'p') {
        sentence = `<p>${sentence}</p>`;
      }
      else if (options.htmlWrapper === 'li') {
        sentence = `<li>${sentence}</li>`;
      }
      results.push(sentence);
    }
  }
  else if (options.mode === 'paragraphs') {
    const sentencesPerPara = Math.max(2, Math.min(15, Math.floor(options.lengthPerItem ?? 4)));
    for (let i = 0; i < count; i++) {
      const sentences: string[] = [];
      for (let s = 0; s < sentencesPerPara; s++) {
        sentences.push(generateSentence(dictionary, 8 + getSecureRandomInt(8), i === 0 && s === 0 && options.startWithLorem));
      }
      let para = sentences.join(' ');
      if (options.htmlWrapper === 'p') {
        para = `<p>${para}</p>`;
      }
      else if (options.htmlWrapper === 'li') {
        para = `<li>${para}</li>`;
      }
      results.push(para);
    }
  }
  else if (options.mode === 'characters') {
    const targetLength = Math.max(1, Math.min(10000, Math.floor(options.lengthPerItem ?? 200)));
    for (let i = 0; i < count; i++) {
      let block = '';
      let isFirst = true;
      while (block.length < targetLength) {
        const sentence = generateSentence(dictionary, 8 + getSecureRandomInt(8), i === 0 && isFirst && options.startWithLorem);
        isFirst = false;
        block += (block.length === 0 ? '' : ' ') + sentence;
      }
      let trimmed = block.slice(0, targetLength);
      if (options.htmlWrapper === 'p') {
        trimmed = `<p>${trimmed}</p>`;
      }
      else if (options.htmlWrapper === 'li') {
        trimmed = `<li>${trimmed}</li>`;
      }
      results.push(trimmed);
    }
  }

  return results;
}

/**
 * Calculates text statistics: character count, word count, line count, and byte size.
 */
export function calculateTextStats(lines: string[]): TextStats {
  const fullText = lines.join('\n');
  const charactersWithSpaces = fullText.length;
  const charactersWithoutSpaces = fullText.replace(/\s/g, '').length;
  const words = fullText.trim() ? (fullText.trim().match(/\S+/g)?.length ?? 0) : 0;
  const lineCount = lines.length;
  const estimatedBytes = new TextEncoder().encode(fullText).length;

  return {
    charactersWithSpaces,
    charactersWithoutSpaces,
    words,
    lines: lineCount,
    estimatedBytes
  };
}

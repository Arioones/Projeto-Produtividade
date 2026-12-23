/**
 * Foco & Rotina V3 - Categorização Inteligente e Parser de Listas (WhatsApp & Voz)
 */

import { normalizeKey } from './state.js';

export const SHOPPING_CATEGORIES = [
  'HORTIFRUTI',
  'PADARIA & CAFÉ',
  'LATICÍNIOS & FRIOS',
  'AÇOUGUE & PEIXARIA',
  'MERCEARIA',
  'BEBIDAS',
  'CONGELADOS',
  'LIMPEZA',
  'HIGIENE PESSOAL',
  'PET & CASA',
  'OUTROS'
];

const RAW_CATEGORY_ENTRIES = {
  'HORTIFRUTI': [
    'maca', 'banana', 'laranja', 'limao', 'uva', 'morango', 'melancia', 'melao',
    'mamao', 'abacaxi', 'manga', 'pera', 'pessego', 'kiwi', 'abacate', 'goiaba',
    'maracuja', 'mexerica', 'tangerina', 'acerola', 'coco', 'ameixa', 'caqui',
    'alface', 'rucula', 'agriao', 'espinafre', 'couve', 'repolho', 'brocolis',
    'couve-flor', 'couve flor', 'tomate', 'tomate cereja', 'cebola', 'cebola roxa',
    'alho', 'batata', 'batata doce', 'batata inglesa', 'cenoura', 'beterraba',
    'abobrinha', 'abobora', 'chuchu', 'pepino', 'pimentao', 'berinjela', 'quiabo',
    'vagem', 'mandioca', 'aipim', 'inhame', 'milho verde', 'cheiro verde',
    'salsinha', 'cebolinha', 'coentro', 'manjericao', 'hortela', 'gengibre',
    'cogumelo', 'champignon', 'ovos', 'ovo', 'verdura', 'legume', 'fruta'
  ],
  'PADARIA & CAFÉ': [
    'pao', 'pao frances', 'pao de forma', 'pao integral', 'pao de queijo',
    'pao sirio', 'pao de hamburguer', 'bisnaguinha', 'torrada', 'bolo', 'broa',
    'croissant', 'cuca', 'sonho', 'rosquinha', 'brioche', 'cafe', 'cafe em po',
    'cafe soluvel', 'cafe em grao', 'capsula de cafe', 'cha', 'cha mate',
    'filtro de cafe', 'coador', 'achocolatado', 'nescau', 'toddy',
    'chocolate em po', 'granola', 'aveia', 'cereal', 'sucrilhos', 'geleia',
    'mel', 'pasta de amendoim', 'biscoito', 'bolacha', 'biscoito recheado',
    'bolacha agua e sal', 'agua e sal', 'cream cracker', 'tapioca', 'cuscuz',
    'requeijao cremoso de padaria', 'cookies'
  ],
  'LATICÍNIOS & FRIOS': [
    'leite', 'leite integral', 'leite desnatado', 'leite semidesnatado',
    'leite zero lactose', 'leite vegetal', 'leite de aveia', 'leite de amendoa',
    'queijo', 'queijo minas', 'queijo prato', 'mussarela', 'mucarela',
    'parmesao', 'queijo ralado', 'cheddar', 'gorgonzola', 'ricota', 'cottage',
    'requeijao', 'cream cheese', 'manteiga', 'margarina', 'iogurte', 'yakult',
    'leite fermentado', 'bebida lactea', 'nata', 'creme de leite fresco',
    'presunto', 'peito de peru', 'salame', 'mortadela', 'blanquet', 'copa',
    'bacon', 'calabresa', 'linguica calabresa', 'tofu', 'frios', 'coalhada'
  ],
  'AÇOUGUE & PEIXARIA': [
    'carne', 'carne moida', 'acem', 'patinho', 'alcatra', 'contrafile',
    'contra file', 'picanha', 'maminha', 'fraldinha', 'coxao mole', 'coxao duro',
    'musculo', 'costela', 'bife', 'figado', 'frango', 'peito de frango',
    'file de frango', 'coxa de frango', 'sobrecoxa', 'asa de frango', 'tulipa',
    'frango a passarinho', 'lombo', 'bisteca', 'pernil', 'carne de porco',
    'suina', 'linguica', 'linguica toscana', 'salsicha', 'hamburguer',
    'peixe', 'tilapia', 'salmao', 'merluza', 'sardinha', 'atum fresco',
    'camarao', 'bacalhau', 'file de peixe', 'lula', 'polvo', 'costelinha'
  ],
  'MERCEARIA': [
    'arroz', 'arroz integral', 'feijao', 'feijao preto', 'feijao carioca',
    'lentilha', 'grao de bico', 'ervilha', 'milho em conserva', 'macarrao',
    'espaguete', 'penne', 'parafuso', 'miojo', 'lasanha', 'massa de tomate',
    'molho de tomate', 'extrato de tomate', 'ketchup', 'catchup', 'mostarda',
    'maionese', 'azeite', 'azeite de oliva', 'oleo', 'oleo de soja',
    'oleo de girassol', 'oleo de coco', 'vinagre', 'shoyu', 'sal', 'acucar',
    'acucar mascavo', 'demerara', 'adocante', 'farinha', 'farinha de trigo',
    'farinha de mandioca', 'farinha de rosca', 'fuba', 'amido de milho',
    'maisena', 'fermento', 'leite condensado', 'creme de leite', 'leite de coco',
    'atum', 'atum em lata', 'sardinha em lata', 'azeitona', 'palmito',
    'batata palha', 'salgadinho', 'amendoim', 'castanha', 'nozes', 'pipoca',
    'chocolate', 'bombom', 'barra de cereal', 'gelatina', 'tempero', 'oregano',
    'pimenta', 'pimenta do reino', 'cominho', 'paprica', 'colorau', 'caldo knorr',
    'sazon', 'vinagrete', 'massa pronta', 'farofa', 'sal grosso'
  ],
  'BEBIDAS': [
    'agua', 'agua mineral', 'agua com gas', 'agua de coco', 'suco',
    'suco de laranja', 'suco de uva', 'suco integral', 'suco em po',
    'refrigerante', 'coca', 'coca cola', 'coca-cola', 'guarana', 'fanta',
    'sprite', 'pepsi', 'tonica', 'agua tonica', 'energetico', 'red bull',
    'isotonico', 'gatorade', 'cerveja', 'heineken', 'skol', 'brahma', 'amstel',
    'vinho', 'espumante', 'vodka', 'gin', 'whisky', 'cachaca', 'cha gelado',
    'mate leao', 'kombucha', 'leite de soja'
  ],
  'CONGELADOS': [
    'congelado', 'batata frita', 'nuggets', 'empanado', 'pizza',
    'pizza congelada', 'lasanha congelada', 'pao de queijo congelado',
    'hamburguer congelado', 'sorvete', 'acai', 'polpa de fruta', 'polpa',
    'legumes congelados', 'brocolis congelado', 'ervilha congelada', 'gelo',
    'massa folhada', 'pastel', 'massa de pastel', 'escondidinho'
  ],
  'LIMPEZA': [
    'sabao', 'sabao em po', 'sabao liquido', 'sabao em barra', 'omo',
    'amaciante', 'amaciante de roupas', 'detergente', 'agua sanitaria',
    'candida', 'qboa', 'desinfetante', 'alvejante', 'veja', 'multiuso',
    'limpa vidros', 'limpa forno', 'desengordurante', 'alcool', 'alcool 70',
    'alcool em gel', 'esponja', 'bucha', 'bombril', 'palha de aco',
    'pano de chao', 'flanela', 'rodo', 'vassoura', 'pa de lixo',
    'saco de lixo', 'sacola', 'papel toalha', 'guardanapo', 'papel aluminio',
    'filme pvc', 'papel filme', 'papel manteiga', 'inseticida', 'sbp',
    'odorizador', 'bom ar', 'pastilha sanitaria', 'pedra sanitaria', 'cera',
    'lustra moveis', 'cloro', 'soda caustica', 'tira manchas', 'vanish',
    'limpador', 'lava loucas'
  ],
  'HIGIENE PESSOAL': [
    'shampoo', 'xampu', 'condicionador', 'mascara capilar', 'creme de pentear',
    'sabonete', 'sabonete liquido', 'creme dental', 'pasta de dente',
    'escova de dente', 'fio dental', 'enxaguante bucal', 'listerine',
    'desodorante', 'antitranspirante', 'papel higienico', 'lenco umedecido',
    'lenco de papel', 'absorvente', 'protetor diario', 'fralda', 'algodao',
    'cotonete', 'haste flexivel', 'hidratante', 'creme corporal',
    'protetor solar', 'filtro solar', 'barbeador', 'gilete', 'lamina de barbear',
    'espuma de barbear', 'acetona', 'esmalte', 'curativo', 'band aid',
    'remedio', 'dipirona', 'paracetamol', 'ibuprofeno', 'perfume', 'gel de cabelo'
  ],
  'PET & CASA': [
    'racao', 'racao de cachorro', 'racao de gato', 'petisco', 'sache',
    'areia de gato', 'areia higienica', 'tapete higienico', 'antipulgas',
    'pilha', 'bateria', 'lampada', 'vela', 'fosforo', 'isqueiro', 'cola',
    'fita adesiva', 'durex', 'prendedor', 'pregador', 'filtro de agua',
    'carvao', 'carvao vegetal', 'acendedor', 'vaso', 'adubo'
  ]
};

// Constroi lista plana ordenada por comprimento decrescente (compostos antes de simples)
const BASE_DICT_SORTED = [];
for (const [category, terms] of Object.entries(RAW_CATEGORY_ENTRIES)) {
  for (const term of terms) {
    const normalized = normalizeKey(term);
    if (normalized) {
      BASE_DICT_SORTED.push({ term: normalized, category });
    }
  }
}
BASE_DICT_SORTED.sort((a, b) => b.term.length - a.term.length);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildWordBoundaryRegex(term) {
  return new RegExp(`(?:^|\\s)${escapeRegex(term)}(?:\\s|$)`);
}

// Singularização simples para português (usada apenas como fallback)
function singularizePhrase(normalizedPhrase) {
  return normalizedPhrase
    .split(' ')
    .map(word => {
      if (word.length <= 3) return word;
      if (word.endsWith('oes')) return word.slice(0, -3) + 'ao';
      if (word.endsWith('aes')) return word.slice(0, -3) + 'ao';
      if (word.endsWith('eis')) return word.slice(0, -3) + 'el';
      if (word.endsWith('is')) return word.slice(0, -2) + 'il';
      if (word.endsWith('ns')) return word.slice(0, -2) + 'm';
      if (word.endsWith('s')) return word.slice(0, -1);
      return word;
    })
    .join(' ');
}

/**
 * Classifica um item consultando primeiro o dicionário aprendido (customCategories)
 * e depois o dicionário brasileiro amplo (termos compostos antes dos curtos).
 */
export function categorizeItem(itemName, customCategories = {}) {
  const normalized = normalizeKey(itemName);
  if (!normalized) return 'OUTROS';
  const singular = singularizePhrase(normalized);

  // 1. Precedência total ao aprendizado do usuário
  if (customCategories && typeof customCategories === 'object') {
    const customEntries = Object.entries(customCategories)
      .map(([k, v]) => [normalizeKey(k), v])
      .filter(([k, v]) => k && SHOPPING_CATEGORIES.includes(v));

    // Match exato primeiro
    for (const [key, category] of customEntries) {
      if (normalized === key || singular === key) return category;
    }

    // Match por fronteira de palavra (mais longos primeiro)
    customEntries.sort((a, b) => b[0].length - a[0].length);
    for (const [key, category] of customEntries) {
      const re = buildWordBoundaryRegex(key);
      if (re.test(normalized) || re.test(singular)) return category;
    }
  }

  // 2. Dicionário brasileiro amplo (longest-first + fronteira de palavra)
  for (const entry of BASE_DICT_SORTED) {
    const re = buildWordBoundaryRegex(entry.term);
    if (re.test(normalized)) return entry.category;
  }

  // 3. Fallback com singularização simples
  if (singular !== normalized) {
    for (const entry of BASE_DICT_SORTED) {
      const re = buildWordBoundaryRegex(entry.term);
      if (re.test(singular)) return entry.category;
    }
  }

  return 'OUTROS';
}

const SPOKEN_NUMBERS = {
  um: '1',
  uma: '1',
  dois: '2',
  duas: '2',
  tres: '3',
  quatro: '4',
  cinco: '5',
  seis: '6',
  sete: '7',
  oito: '8',
  nove: '9',
  dez: '10',
  onze: '11',
  doze: '12'
};

function normalizeUnit(unitRaw) {
  const u = normalizeKey(unitRaw);
  if (['kg', 'quilo', 'quilos', 'kilo', 'kilos'].includes(u)) return 'kg';
  if (['g', 'gr', 'grama', 'gramas'].includes(u)) return 'g';
  if (['l', 'lt', 'lts', 'litro', 'litros'].includes(u)) return 'L';
  if (['ml', 'mls', 'mililitro', 'mililitros'].includes(u)) return 'ml';
  if (['un', 'und', 'unid', 'unidade', 'unidades'].includes(u)) return 'un';
  if (['pct', 'pacote', 'pacotes', 'pcts'].includes(u)) return 'pct';
  if (['cx', 'caixa', 'caixas'].includes(u)) return 'cx';
  if (['lata', 'latas'].includes(u)) return 'lata';
  if (['garrafa', 'garrafas', 'gf'].includes(u)) return 'gf';
  if (['bandeja', 'bandejas', 'bdj'].includes(u)) return 'bdj';
  if (['dz', 'duzia', 'duzias'].includes(u)) return 'dz';
  if (['x'].includes(u)) return 'x';
  return u;
}

const UNIT_PATTERN = 'kg|quilos?|kilos?|gr|gramas?|g|litros?|lts?|lt|l|mililitros?|mls?|ml|unidades?|unid|und|un|pacotes?|pcts?|pct|caixas?|cx|latas?|garrafas?|gf|bandejas?|bdj|duzias?|dz|x';

function cleanResidualPreposition(str) {
  return str.replace(/^\s*(?:de|do|da|dos|das)\s+/i, '').trim();
}

function capitalizeFirst(str) {
  const trimmed = String(str || '').trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Extrai quantidade/unidade de um trecho e devolve { name, quantity }.
 */
export function extractQuantity(rawSegment) {
  let text = String(rawSegment || '').trim().replace(/\s+/g, ' ');
  if (!text) return { name: '', quantity: '' };

  let quantity = '';

  // Padrões especiais falados no início
  const meioQuiloMatch = text.match(/^meio\s+(?:quilo|kilo|kg)\s+(?:de\s+)?(.+)$/i);
  if (meioQuiloMatch) {
    return { quantity: '500g', name: capitalizeFirst(meioQuiloMatch[1]) };
  }

  const meiaDuziaMatch = text.match(/^meia\s+d[uú]zia\s+(?:de\s+)?(.+)$/i);
  if (meiaDuziaMatch) {
    return { quantity: '6 un', name: capitalizeFirst(meiaDuziaMatch[1]) };
  }

  // Converte número por extenso no início (ex.: "dois quilos de batata", "três leites")
  const words = text.split(' ');
  const firstNorm = normalizeKey(words[0]);
  if (words.length >= 2 && Object.prototype.hasOwnProperty.call(SPOKEN_NUMBERS, firstNorm)) {
    words[0] = SPOKEN_NUMBERS[firstNorm];
    text = words.join(' ');
  }

  // 1) Quantidade + unidade no início (ex.: "2kg de frango", "3x detergente", "1,5L leite")
  const startQtyUnitRe = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})\\b\\s*(.+)$`, 'i');
  const startQtyUnitMatch = text.match(startQtyUnitRe);
  if (startQtyUnitMatch) {
    const num = startQtyUnitMatch[1].replace(',', '.');
    const unit = normalizeUnit(startQtyUnitMatch[2]);
    const rest = cleanResidualPreposition(startQtyUnitMatch[3]);
    if (rest) {
      quantity = ['un', 'pct', 'cx', 'lata', 'gf', 'bdj', 'dz'].includes(unit)
        ? `${num} ${unit}`
        : `${num}${unit}`;
      return { quantity, name: capitalizeFirst(rest) };
    }
  }

  // 2) Número solto no início (ex.: "3 leites", "2 sabonetes")
  const startNumRe = /^(\d+)\s+(.+)$/;
  const startNumMatch = text.match(startNumRe);
  if (startNumMatch) {
    const num = startNumMatch[1];
    const rest = cleanResidualPreposition(startNumMatch[2]);
    if (rest) {
      return { quantity: `${num}x`, name: capitalizeFirst(rest) };
    }
  }

  // 3) Quantidade + unidade no final (ex.: "frango 2kg", "leite 3x", "queijo 500g")
  const endQtyUnitRe = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${UNIT_PATTERN})\\b$`, 'i');
  const endQtyUnitMatch = text.match(endQtyUnitRe);
  if (endQtyUnitMatch) {
    const namePart = endQtyUnitMatch[1].trim();
    const num = endQtyUnitMatch[2].replace(',', '.');
    const unit = normalizeUnit(endQtyUnitMatch[3]);
    if (namePart) {
      quantity = ['un', 'pct', 'cx', 'lata', 'gf', 'bdj', 'dz'].includes(unit)
        ? `${num} ${unit}`
        : `${num}${unit}`;
      return { quantity, name: capitalizeFirst(namePart) };
    }
  }

  return { name: capitalizeFirst(text), quantity: '' };
}

// Expressões compostas que não devem ser divididas no " e "
const PROTECTED_E_PHRASES = [
  'agua e sal',
  'sal e pimenta',
  'leite e mel',
  'pao e manteiga',
  'biscoito agua e sal',
  'bolacha agua e sal',
  'preto e branco',
  'arroz e feijao' // mantemos protegido só se quiser? Não, melhor dividir arroz e feijao!
].filter(p => p !== 'arroz e feijao');

function splitByConjunctionE(segment) {
  let protectedStr = segment;
  const placeholders = [];

  for (const phrase of PROTECTED_E_PHRASES) {
    const re = new RegExp(escapeRegex(phrase), 'gi');
    protectedStr = protectedStr.replace(re, match => {
      const idx = placeholders.length;
      placeholders.push(match);
      return `__PROT_${idx}__`;
    });
  }

  const parts = protectedStr
    .split(/\s+e\s+/i)
    .map(part => {
      let restored = part;
      placeholders.forEach((orig, idx) => {
        restored = restored.replace(`__PROT_${idx}__`, orig);
      });
      return restored.trim();
    })
    .filter(Boolean);

  return parts;
}

// Remove emojis e marcadores de lista no início de uma linha
function stripLeadingMarkers(line) {
  return line
    .replace(/^\s*(?:\[[ xX]?\]\s*)+/, '')
    .replace(/^\s*(?:\d{1,3}[.)\-]\s+)+/, '')
    .replace(/^\s*[\-*•–—▪◦►▸✓✔☑✅🛒📝🔸🔹]+\s*/u, '')
    .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu, '')
    .trim();
}

function stripTrailingPunctuation(line) {
  return line.replace(/[\s.,;:!?]+$/g, '').trim();
}

// Detecta linhas puramente conversacionais / saudações / despedidas
const CONVERSATIONAL_ONLY_RE = /^(?:(?:oi|ola|amor|vida|moz[aã]o|querid[oa]|bom dia|boa tarde|boa noite|por favor|pfv|pf|obrigad[oa]|valeu|vlw|bjs|bjss|beijos?|abraco|te amo|tudo bem|precis[oa] comprar|precisamos comprar|compra(?:r)?|traz(?:er)?|pega(?:r)?|no mercado|supermercado|lista(?: de compras)?|faltando|acabou|em casa)[\s,!.:;]*)+$/i;

// Remove cabeçalhos conversacionais antes de ":" (ex.: "Amor, compra no mercado: leite, pão")
function stripConversationalPrefix(line) {
  const colonIdx = line.indexOf(':');
  if (colonIdx === -1) return line;
  const before = normalizeKey(line.slice(0, colonIdx));
  const after = line.slice(colonIdx + 1).trim();

  const headerHints = [
    'amor', 'vida', 'oi', 'ola', 'lista', 'compra', 'mercado',
    'supermercado', 'falta', 'faltando', 'pegar', 'traz', 'trazer',
    'precisa', 'precisamos', 'por favor', 'bom dia', 'boa tarde', 'boa noite',
    'segue', 'anota', 'itens', 'feira'
  ];

  const looksLikeHeader = before.length <= 55 && headerHints.some(hint => before.includes(hint));
  if (looksLikeHeader) {
    return after; // Pode ficar vazio se a linha era só o cabeçalho
  }
  return line;
}

/**
 * Converte texto livre (WhatsApp ou transcrição de voz) em itens estruturados.
 */
export function parseShoppingText(rawText, customCategories = {}, existingPendingItems = []) {
  if (!rawText || typeof rawText !== 'string') return [];

  // Remove timestamps e remetentes típicos de cópia do WhatsApp
  const withoutTimestamps = rawText.replace(
    /^\[?\d{1,2}[:h]\d{2}(?:,\s*\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)?\]?\s*(?:-\s*)?[^:\n]{1,35}:\s*/gm,
    ''
  );

  const pendingKeys = new Set(
    (existingPendingItems || [])
      .filter(i => i && !i.completed)
      .map(i => normalizeKey(i.text))
  );

  const seenInBatch = new Set();
  const results = [];

  const lines = withoutTimestamps.split(/\r?\n/);
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    line = stripLeadingMarkers(line);
    if (!line) continue;

    line = stripConversationalPrefix(line);
    line = stripLeadingMarkers(line);
    if (!line) continue;

    const cleanForCheck = stripTrailingPunctuation(line);
    if (!cleanForCheck || CONVERSATIONAL_ONLY_RE.test(normalizeKey(cleanForCheck))) {
      continue;
    }

    // Divide por ; , / (mantendo vírgulas decimais como 1,5L ou 2,5kg intactas)
    const commaProtected = line.replace(/(\d),(\d)/g, '$1__DEC__$2');
    const chunks = commaProtected
      .split(/\s*[;,/]\s*/)
      .map(c => c.replace(/__DEC__/g, ',').trim())
      .filter(Boolean);

    for (const chunk of chunks) {
      const subParts = splitByConjunctionE(chunk);
      for (let part of subParts) {
        part = stripLeadingMarkers(part);
        part = stripTrailingPunctuation(part);
        if (!part) continue;

        // Descarta trechos conversacionais soltos que sobraram após split
        if (CONVERSATIONAL_ONLY_RE.test(normalizeKey(part))) continue;

        const { name, quantity } = extractQuantity(part);
        const cleanName = stripTrailingPunctuation(name);
        if (!cleanName || cleanName.length < 2) continue;

        const normName = normalizeKey(cleanName);
        if (CONVERSATIONAL_ONLY_RE.test(normName)) continue;

        const category = categorizeItem(cleanName, customCategories);
        const isDuplicate = pendingKeys.has(normName) || seenInBatch.has(normName);
        seenInBatch.add(normName);

        results.push({
          name: cleanName,
          quantity,
          category,
          isDuplicate,
          selected: !isDuplicate
        });
      }
    }
  }

  return results;
}

/**
 * Indica se um texto representa múltiplos itens (ideal para abrir o modal de preview).
 */
export function isMultiItemText(text) {
  if (!text || typeof text !== 'string') return false;
  if (/\r?\n/.test(text.trim())) return true;
  return parseShoppingText(text).length >= 2;
}

// ============================================================================
// DATOS CANÓNICOS WOTLK 3.3.5a & SEMILLA OFICIAL DE WORLD OF WANOS
// ============================================================================

const WOW_CLASSES = {
  paladin: {
    name: "Paladín",
    color: "#F58CBA",
    specs: ["Pala Sagrado", "Pala Protección", "Pala Reprensión"]
  },
  deathknight: {
    name: "Caballero de la Muerte",
    color: "#C41F3B",
    specs: ["DK Sangre (Tank)", "DK Escarcha", "DK Profano"]
  },
  warrior: {
    name: "Guerrero",
    color: "#C79C6E",
    specs: ["Guerrero Protección", "Guerrero Furia", "Guerrero Armas"]
  },
  shaman: {
    name: "Chamán",
    color: "#0070DE",
    specs: ["Chamán Resto", "Chamán Ele", "Chamán Mejora"]
  },
  druid: {
    name: "Druida",
    color: "#FF7D0A",
    specs: ["Dudu Árbol", "Dudu Oso (Tank)", "Dudu Feral", "Dudu Pollo"]
  },
  priest: {
    name: "Sacerdote",
    color: "#FFFFFF",
    specs: ["Sacer Disci", "Sacer Sagrado", "Sacer Sombras"]
  },
  warlock: {
    name: "Brujo",
    color: "#9482C9",
    specs: ["Brujo Demo", "Brujo Afli", "Brujo Destro", "Brujo Afli/Destro"]
  },
  mage: {
    name: "Mago",
    color: "#69CCF0",
    specs: ["Mago Arcano", "Mago Fuego", "Mago Escarcha", "Mago Arcano/Fuego"]
  },
  hunter: {
    name: "Cazador",
    color: "#ABD473",
    specs: ["Cazador Puntería", "Cazador Supervivencia", "Cazador Bestias"]
  },
  rogue: {
    name: "Pícaro",
    color: "#FFF569",
    specs: ["Pícaro Combate", "Pícaro Asesinato", "Pícaro Sutileza"]
  },
  none: {
    name: "Por definir",
    color: "#94a3b8",
    specs: ["Por definir", "Flex / Heal", "Flex / DPS", "Flex / Tank"]
  }
};

const SPEC_ROLES = {
  "Pala Protección": "tank",
  "Guerrero Protección": "tank",
  "DK Sangre (Tank)": "tank",
  "Dudu Oso (Tank)": "tank",
  "Flex / Tank": "tank",

  "Pala Sagrado": "healer",
  "Sacer Disci": "healer",
  "Sacer Sagrado": "healer",
  "Dudu Árbol": "healer",
  "Chamán Resto": "healer",
  "Flex / Heal": "healer",

  "Cazador Puntería": "ranged",
  "Cazador Supervivencia": "ranged",
  "Cazador Bestias": "ranged",
  "Mago Arcano": "ranged",
  "Mago Fuego": "ranged",
  "Mago Escarcha": "ranged",
  "Mago Arcano/Fuego": "ranged",
  "Brujo Demo": "ranged",
  "Brujo Afli": "ranged",
  "Brujo Destro": "ranged",
  "Brujo Afli/Destro": "ranged",
  "Sacer Sombras": "ranged",
  "Dudu Pollo": "ranged",
  "Chamán Ele": "ranged",
  "Flex / DPS": "ranged",

  "Guerrero Furia": "melee",
  "Guerrero Armas": "melee",
  "DK Escarcha": "melee",
  "DK Profano": "melee",
  "Pícaro Combate": "melee",
  "Pícaro Asesinato": "melee",
  "Pícaro Sutileza": "melee",
  "Pala Reprensión": "melee",
  "Chamán Mejora": "melee",
  "Dudu Feral": "melee"
};

const ROLE_META = {
  tank: { label: "Tanques", short: "Tank", icon: "🛡️" },
  healer: { label: "Sanadores / Healers", short: "Heal", icon: "💚" },
  ranged: { label: "DPS Distancia / Ranged", short: "Ranged", icon: "🏹" },
  melee: { label: "DPS Cuerpo a Cuerpo / Melee", short: "Melee", icon: "🗡️" }
};

// Plantillas completas de todas las bandas de WotLK 3.3.5a
const INSTANCE_TEMPLATES = {
  icc25n: {
    label: "ICC 25 Normal",
    short: "ICC 25N",
    heroic: false,
    size: 25,
    minGs: 5400,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "SR (2 reservas) > MS > OS · Saros reservados banco hermandad"
  },
  icc25h: {
    label: "ICC 25 Heroico",
    short: "ICC 25H",
    heroic: true,
    size: 25,
    minGs: 5800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "Prioridad Core + SR > MS > OS · Marcas H por rendimiento/asistencia"
  },
  icc10h: {
    label: "ICC 10 Heroico",
    short: "ICC 10H",
    heroic: true,
    size: 10,
    minGs: 5600,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Sin reservas"
  },
  icc10n: {
    label: "ICC 10 Normal",
    short: "ICC 10N",
    heroic: false,
    size: 10,
    minGs: 5100,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Ideal alters / equipamiento"
  },
  rs25n: {
    label: "Sagrario Rubí 25N (Halion)",
    short: "SR 25N",
    heroic: false,
    size: 25,
    minGs: 5500,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "SR (1 reserva) > MS > OS"
  },
  rs25h: {
    label: "Sagrario Rubí 25H (Halion)",
    short: "SR 25H",
    heroic: true,
    size: 25,
    minGs: 6000,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "Core 25H · Abalorios por rendimiento"
  },
  rs10h: {
    label: "Sagrario Rubí 10H (Halion)",
    short: "SR 10H",
    heroic: true,
    size: 10,
    minGs: 5700,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Requisitos de DPS/Heal"
  },
  rs10n: {
    label: "Sagrario Rubí 10N (Halion)",
    short: "SR 10N",
    heroic: false,
    size: 10,
    minGs: 5200,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Semanal"
  },
  toc25h: {
    label: "Prueba del Gran Cruzado 25H (TOGC)",
    short: "TOC 25H",
    heroic: true,
    size: 25,
    minGs: 5400,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "SR > MS > OS · Capa 50 intentos por dados Core"
  },
  toc25n: {
    label: "Prueba del Cruzado 25N (TOC)",
    short: "TOC 25N",
    heroic: false,
    size: 25,
    minGs: 4800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS · Trofeos de la Cruzada"
  },
  toc10h: {
    label: "Prueba del Gran Cruzado 10H",
    short: "TOC 10H",
    heroic: true,
    size: 10,
    minGs: 5200,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Logro 50 intentos"
  },
  toc10n: {
    label: "Prueba del Cruzado 10N",
    short: "TOC 10N",
    heroic: false,
    size: 10,
    minGs: 4500,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Equipar alters"
  },
  ulduar25: {
    label: "Ulduar 25 (Logros / Val'anyr / Yogg+0)",
    short: "Ulduar 25",
    heroic: false,
    size: 25,
    minGs: 4900,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "Fragmentos Val'anyr reservados · Resto MS > OS"
  },
  ulduar10: {
    label: "Ulduar 10 (Algalon / Logros)",
    short: "Ulduar 10",
    heroic: false,
    size: 10,
    minGs: 4700,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Montura Protodraco"
  },
  voa25: {
    label: "Cámara de Archavon 25 (Toravon)",
    short: "VOA 25",
    heroic: false,
    size: 25,
    minGs: 4800,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "Por clase y especificación (PvE > PvP)"
  },
  voa10: {
    label: "Cámara de Archavon 10",
    short: "VOA 10",
    heroic: false,
    size: 10,
    minGs: 4600,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "Por clase y especificación"
  },
  onyxia25: {
    label: "Guarida de Onyxia 25",
    short: "Onyxia 25",
    heroic: false,
    size: 25,
    minGs: 4600,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Montura y bolsas por dados"
  },
  onyxia10: {
    label: "Guarida de Onyxia 10",
    short: "Onyxia 10",
    heroic: false,
    size: 10,
    minGs: 4400,
    slots: { tank: 1, healer: 2, ranged: 4, melee: 3 },
    defaultLoot: "MS > OS · Montura por dados"
  },
  naxx25: {
    label: "Naxxramas 25 (Semanal / Logros)",
    short: "Naxx 25",
    heroic: false,
    size: 25,
    minGs: 3800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS · Transfiguración y logros"
  },
  naxx10: {
    label: "Naxxramas 10",
    short: "Naxx 10",
    heroic: false,
    size: 10,
    minGs: 3500,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS"
  },
  os25: {
    label: "Sagrario Obsidiana 25 (Sartharion 3D)",
    short: "SO 25",
    heroic: false,
    size: 25,
    minGs: 4600,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Draco Crepuscular por dados"
  },
  os10: {
    label: "Sagrario Obsidiana 10 (Sartharion 3D)",
    short: "SO 10",
    heroic: false,
    size: 10,
    minGs: 4400,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Draco Negro por dados"
  },
  eoe25: {
    label: "Ojo de la Eternidad 25 (Malygos)",
    short: "Malygos 25",
    heroic: false,
    size: 25,
    minGs: 4300,
    slots: { tank: 1, healer: 5, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Semanal / Montura"
  },
  eoe10: {
    label: "Ojo de la Eternidad 10 (Malygos)",
    short: "Malygos 10",
    heroic: false,
    size: 10,
    minGs: 4000,
    slots: { tank: 1, healer: 2, ranged: 4, melee: 3 },
    defaultLoot: "MS > OS"
  },
  custom: {
    label: "Banda Personalizada / Evento",
    short: "Evento",
    heroic: false,
    size: 25,
    minGs: 5000,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "A definir por el Raid Leader"
  }
};

const APP_ROLES_INFO = {
  admin: {
    label: "Guild Master / Admin",
    icon: "👑",
    permissions: [
      "Todo lo de Coronel",
      "Eliminar cualquier PJ o ficha completa del Censo",
      "Configurar mapeo de Roles de Discord y copias JSON"
    ]
  },
  coronel: {
    label: "Coronel",
    icon: "🎖️",
    permissions: [
      "Todo lo de Oficial / Raid Leader",
      "Editar cualquier PJ del Censo completo",
      "Reordenar fichas y alters dentro del Censo"
    ]
  },
  officer: {
    label: "Oficial / Raid Leader",
    icon: "⚔️",
    permissions: [
      "Crear, editar, cerrar o cancelar raids",
      "Leer y escribir notas privadas de Oficial por PJ",
      "Mover jugadores entre Core, Banquillo y Grupos 5x5",
      "Reclutar cualquier PJ del censo y anunciar en Discord",
      "Editar sus propios PJs (sin editar PJs ajenos)"
    ]
  },
  raider: {
    label: "Core Raider",
    icon: "🛡️",
    permissions: [
      "Apuntarse a raids abiertas con Main o Alters",
      "Crear, editar y eliminar sus propios personajes",
      "Ver calendario, grupos 5x5, sinergias y censo público"
    ]
  },
  member: {
    label: "Miembro Hermandad",
    icon: "🌿",
    permissions: [
      "Apuntarse a raids abiertas con sus PJs",
      "Crear y actualizar sus propias fichas",
      "Consultar calendario y composición de banda"
    ]
  },
  guest: {
    label: "Externo / Invitado",
    icon: "🌐",
    permissions: [
      "Ver calendario público y composición",
      "Apuntarse solo en raids que permitan externos"
    ]
  }
};

// Enciclopedia completa de Bufos y Sinergias WotLK 3.3.5a (13 sinergias clave de ICC 25)
const RAID_BUFFS_CONFIG = [
  {
    id: "bloodlust",
    name: "Ansia de Sangre / Heroísmo",
    desc: "+30% de celeridad durante 40 segundos",
    icon: "⚡",
    category: "Bufo de Banda (Temporal / CD Mayor)",
    detailedDesc: "Aumenta la velocidad de ataque cuerpo a cuerpo, a distancia y de lanzamiento de hechizos en un +30% durante 40 segundos a toda la banda. Es el recurso de daño explosivo colectivo más potente de todo WotLK para fases de quemar jefes o transiciones difíciles. Deja el perjuicio de Saciado / Agotamiento (10 minutos) que impide recibir otro en el mismo combate.",
    providers: [
      { classKey: "shaman", specName: "Cualquier Chamán (Elemental, Mejora, Resto)", spellName: "Ansia de Sangre (Horda) / Heroísmo (Alianza)", talentNote: "Habilidad base aprendida a nivel 70. Requiere coordinación con el Raid Leader." }
    ],
    matchPlayer: (p) => p.class_key === "shaman"
  },
  {
    id: "spell_dmg",
    name: "+13% Daño Mágico recibido",
    desc: "Aumenta todo el daño mágico sobre los jefes",
    icon: "🔮",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Provoca que el jefe reciba un +13% de daño extra de cualquier fuente mágica (Fuego, Escarcha, Sombras, Arcano, Naturaleza y Sagrado). Indispensable para maximizar el DPS de Magos, Brujos, Chamanes Ele, Sacerdotes Sombras, Druidas Pollo e incluso Paladines. Basta con que una sola clase lo aplique en el combate.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Tierra y Luna", talentNote: "Talento pasivo en rama Equilibrio (Fila 10). Se aplica automáticamente al castear Fuego Estelar o Cólera." },
      { classKey: "warlock", specName: "Brujo (Aflicción / Cualquiera)", spellName: "Maleficio de los Elementos", talentNote: "Maldición activa instantánea. Suele asignarse al Brujo Aflicción." },
      { classKey: "deathknight", specName: "DK Profano (Unholy)", spellName: "Pesteador de Ébano", talentNote: "Talento en rama Profano (Fila 9). Se aplica pasivamente con Fiebre del Criptócrata." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.spec.includes("Afli") || p.spec.includes("Profano")
  },
  {
    id: "spell_crit",
    name: "+5% Crítico con Hechizos",
    desc: "Otorga 5% de crítico mágico a toda la banda",
    icon: "✨",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Incrementa un +5% la probabilidad de golpe crítico con todos los hechizos mágicos y sanaciones a toda la banda. Multiplica la probabilidad de golpes devastadores para casters y curas críticas de sanadores.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Aura de Forma de Lechúcico Lunar", talentNote: "Aura permanente mientras esté en forma de pollo." },
      { classKey: "shaman", specName: "Chamán Elemental", spellName: "Juramento Elemental", talentNote: "Talento pasivo en rama Elemental (Fila 8). Otorga el 5% de crítico a la banda tras asestar un crítico." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.spec.includes("Chamán Ele")
  },
  {
    id: "melee_crit",
    name: "+5% Crítico Melee y a Distancia",
    desc: "Líder de la manada o Furia desatada",
    icon: "🐾",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Otorga un +5% de probabilidad de golpe crítico físico tanto cuerpo a cuerpo como a distancia a toda la banda. Vital para activar procs de Guerreros, Pícaros y Cazadores.",
    providers: [
      { classKey: "druid", specName: "Druida Feral (Gato o Tanque Oso)", spellName: "Líder de la Manada", talentNote: "Aura pasiva de rama Feral (Fila 7). Además cura a los miembros al hacer crítico." },
      { classKey: "warrior", specName: "Guerrero Furia", spellName: "Furia Desatada (Rampage)", talentNote: "Talento pasivo en rama Furia (Fila 9). Se activa automáticamente al golpear." }
    ],
    matchPlayer: (p) => p.spec.includes("Feral") || p.spec.includes("Oso") || p.spec.includes("Furia")
  },
  {
    id: "general_dmg",
    name: "+3% Daño General de Banda",
    desc: "Veredicto santificado o Presencia arcana",
    icon: "⚔️",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Aumenta un +3% plano todo el daño infligido por todos los miembros de la banda (físico y mágico). Se acumula multiplicativamente con todos los demás bufos.",
    providers: [
      { classKey: "paladin", specName: "Paladín Reprensión", spellName: "Veredicto Santificado", talentNote: "Talento pasivo en rama Reprensión (Fila 9). Afecta a toda la banda en aura de 40m." },
      { classKey: "mage", specName: "Mago Arcano", spellName: "Presencia Arcana Mejorada", talentNote: "Talento pasivo en rama Arcano (Fila 9)." }
    ],
    matchPlayer: (p) => p.spec.includes("Reprensión") || p.spec.includes("Arcano")
  },
  {
    id: "spell_haste",
    name: "+5% Celeridad de Hechizos",
    desc: "Tótem cólera de aire o Forma de sombras",
    icon: "🌀",
    category: "Bufo de Banda / Tótem o Aura",
    detailedDesc: "Acelera un +5% la velocidad de lanzamiento de todos los hechizos y adelanta los pulsos periódicos de DoTs y HoTs. Esencial para sanadores y casters.",
    providers: [
      { classKey: "shaman", specName: "Cualquier Chamán (Elemental, Mejora, Resto)", spellName: "Tótem Cólera de Aire", talentNote: "Tótem básico de la escuela de Aire. Debe estar colocado en el suelo." },
      { classKey: "priest", specName: "Sacerdote Sombras", spellName: "Forma de Sombras Mejorada", talentNote: "Aura pasiva al estar en Forma de Sombras (Talento fila 7 en Sombras)." }
    ],
    matchPlayer: (p) => p.class_key === "shaman" || p.spec.includes("Sombras")
  },
  {
    id: "melee_haste",
    name: "+20% Celeridad Melee",
    desc: "Tótem Viento Furioso (Mejora) o Garras heladas de DK",
    icon: "💨",
    category: "Bufo de Banda / Aura o Tótem",
    detailedDesc: "Aumenta un +20% la velocidad de ataque automático con armas cuerpo a cuerpo, multiplicando generación de Ira, Energía, Runas y procs de sellos y venenos.",
    providers: [
      { classKey: "deathknight", specName: "DK Sangre Tanque (Híbrido 43/21/7)", spellName: "Garras Heladas Mejoradas", talentNote: "Pone 21p en rama Escarcha alcanzando Garras Heladas Mejoradas manteniendo supervivencia de Tanque." },
      { classKey: "deathknight", specName: "DK Escarcha (DPS o Tanque puro)", spellName: "Garras Heladas Mejoradas", talentNote: "Talento natural en rama Escarcha (Fila 5). Se activa al aplicar Fiebre de Escarcha." },
      { classKey: "shaman", specName: "Chamán Mejora", spellName: "Tótem Viento Furioso Mejorado", talentNote: "Talento en rama Mejora (Fila 4). Requiere colocar el tótem de viento." }
    ],
    matchPlayer: (p) =>
      p.spec.includes("Mejora") ||
      p.spec.includes("DK Escarcha") ||
      (p.class_key === "deathknight" && (p.notes || "").toLowerCase().includes("garras"))
  },
  {
    id: "replenishment",
    name: "Reposición (Replenishment)",
    desc: "Regenera el 1% del maná máximo cada 5s",
    icon: "💧",
    category: "Bufo de Banda / Regeneración de Maná",
    detailedDesc: "Otorga una regeneración pasiva y continua del 1% del maná total cada 5 segundos a los 10 jugadores con menor porcentaje de maná. Pilar fundamental en los combates largos de ICC.",
    providers: [
      { classKey: "priest", specName: "Sacerdote Sombras", spellName: "Toque Vampírico", talentNote: "Aplica Reposición a 10 personas al golpear con Explosión Mental bajo Toque Vampírico." },
      { classKey: "paladin", specName: "Paladín Reprensión", spellName: "Sentencias del Sabio", talentNote: "Talento en rama Reprensión (Fila 6). Se activa con cada Sentencia." },
      { classKey: "warlock", specName: "Brujo Destrucción", spellName: "Alma Desalmada", talentNote: "Talento en rama Destrucción (Fila 8)." },
      { classKey: "hunter", specName: "Cazador Supervivencia", spellName: "Cazar y Recolectar", talentNote: "Talento en rama Supervivencia (Fila 9)." }
    ],
    matchPlayer: (p) =>
      p.spec.includes("Sombras") || p.spec.includes("Reprensión") || p.spec.includes("Destro") || p.spec.includes("Supervivencia")
  },
  {
    id: "sp_power",
    name: "Poder con Hechizos Dinámico (+SP)",
    desc: "Pacto Demoníaco (+10% SP) o Tótem Cólera (+280 SP)",
    icon: "🔥",
    category: "Bufo de Banda (Potenciador de Daño Mágico)",
    detailedDesc: "Otorga un aumento brutal de Poder con Hechizos (Spell Power) a todos los lanzadores de hechizos y sanadores. El Pacto Demoníaco escala con el equipo del brujo (+350 a +500 SP), superando al tótem estático.",
    providers: [
      { classKey: "warlock", specName: "Brujo Demonología", spellName: "Pacto Demoníaco", talentNote: "Talento en rama Demonología (Fila 9). Cuando la pet hace crítico otorga el 10% del SP del brujo a la banda." },
      { classKey: "shaman", specName: "Chamán Elemental", spellName: "Tótem de Cólera", talentNote: "Tótem de fuego que da +280 SP plano. Pacto Demoníaco lo sobrescribe si es mayor." }
    ],
    matchPlayer: (p) => p.spec.includes("Demo") || p.spec.includes("Chamán Ele")
  },
  {
    id: "armor_major",
    name: "-20% Armadura Mayor del Jefe",
    desc: "Hender Armadura o Exponer Armadura",
    icon: "🛡️",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Destruye un 20% de la armadura total del jefe. La armadura de los bosses de ICC mitiga gran parte del daño físico; perforarla dispara el DPS melee y de cazadores.",
    providers: [
      { classKey: "warrior", specName: "Guerrero (Tanque, Furia o Armas)", spellName: "Hender Armadura (5 cargas)", talentNote: "Habilidad base. Reduce 4% por carga hasta un máximo de 5 cargas (-20%)." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Exponer Armadura", talentNote: "Remate que gasta puntos de combo. Reduce el 20% de golpe durante 30s." }
    ],
    matchPlayer: (p) => p.class_key === "warrior" || p.class_key === "rogue"
  },
  {
    id: "armor_minor",
    name: "-5% Armadura Menor del Jefe",
    desc: "Fuego feérico o Maleficio de debilidad",
    icon: "🌿",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Aplica una reducción de armadura complementaria del 5% acumulable con el -20% de armadura mayor, dejando al jefe en su resistencia física mínima.",
    providers: [
      { classKey: "druid", specName: "Druida (Feral, Pollo o Resto)", spellName: "Fuego Feérico (Faerie Fire)", talentNote: "Dura 5 minutos. También evita que los objetivos se vuelvan invisibles." },
      { classKey: "warlock", specName: "Brujo (Cualquiera)", spellName: "Maleficio de Debilidad", talentNote: "Maldición activa que reduce armadura y daño físico del jefe." }
    ],
    matchPlayer: (p) => p.class_key === "druid" || p.class_key === "warlock"
  },
  {
    id: "phys_dmg",
    name: "+4% Daño Físico recibido",
    desc: "Pícaro Combate o Guerrero Armas",
    icon: "🗡️",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Provoca que el jefe reciba un +4% de daño físico directo adicional de todos los ataques cuerpo a cuerpo y a distancia. Análogo físico al +13% de daño mágico.",
    providers: [
      { classKey: "rogue", specName: "Pícaro Combate", spellName: "Golpes Salvajes (Savage Combat)", talentNote: "Talento en rama Combate (Fila 9). Se aplica automáticamente al envenenar al jefe." },
      { classKey: "warrior", specName: "Guerrero Armas", spellName: "Frenesí Sangriento", talentNote: "Talento en rama Armas (Fila 9). Se aplica automáticamente con Desgarrar o Heridas profundas." }
    ],
    matchPlayer: (p) => p.spec.includes("Combate") || p.spec.includes("Armas")
  },
  {
    id: "bleed_dmg",
    name: "+30% Daño de Sangrados",
    desc: "Destrozar de Druida o Trauma de Guerrero Armas",
    icon: "🩸",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Incrementa un +30% todo el daño causado por sangrados en el objetivo (Heridas Profundas, Desgarrar, Ruptura, Destripar, Arañazo).",
    providers: [
      { classKey: "druid", specName: "Druida Feral (Gato o Tanque)", spellName: "Destrozar (Mangle)", talentNote: "Habilidad básica en la rotación feral. Dura 1 minuto en el jefe." },
      { classKey: "warrior", specName: "Guerrero Armas", spellName: "Trauma", talentNote: "Talento pasivo en rama Armas (Fila 6). Se activa al hacer crítico cuerpo a cuerpo." }
    ],
    matchPlayer: (p) => p.class_key === "druid" || p.spec.includes("Armas")
  },
  {
    id: "boss_miss",
    name: "-3% Probabilidad de Golpe del Jefe",
    desc: "Luciérnagas de Pollo o Picadura de escorpido",
    icon: "🎯",
    category: "Perjuicio (Debuff) de Mitigación",
    detailedDesc: "Reduce un 3% la probabilidad de impacto del jefe con sus ataques físicos contra los tanques. Mitigación pasiva enorme en combates duros como Rey Exánime o Panzachancro.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Luciérnagas Mejoradas", talentNote: "Talento en rama Equilibrio (Fila 7). Reduce el golpe del jefe en 3% y suma +3% crítico de raid." },
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Picadura de Escorpido", talentNote: "Picadura activa. Disminuye la probabilidad de golpe del objetivo un 3%." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.class_key === "hunter"
  },
  // UTILIDADES ESPECÍFICAS POR BANDA / ENCUENTRO WOTLK 3.3.5a
  {
    id: "icc_frost_res",
    name: "Resistencia a Escarcha (Sindragosa)",
    desc: "Aura de Paladín o Tótem de Chamán para Aliento/Sacudida",
    icon: "❄️",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "Imprescindible en Sindragosa (especialmente en 25H/10H) y útil en Reina de Sangre/Rey Exánime para mitigar daño de Escarcha constante en toda la banda.",
    providers: [
      { classKey: "paladin", specName: "Cualquier Paladín", spellName: "Aura de Resistencia a la Escarcha", talentNote: "Activable por cualquier paladín (+130 resistencia). No se acumula con el tótem." },
      { classKey: "shaman", specName: "Cualquier Chamán", spellName: "Tótem de Resistencia a la Escarcha", talentNote: "Tótem de agua (+130 resistencia para su grupo/banda)." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "shaman"
  },
  {
    id: "icc_tranq_enrage",
    name: "Quitar Enfurecer (Horrores / Putricidio)",
    desc: "Disparo tranquilizante o Puya (Anestésico)",
    icon: "💉",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "En Rey Exánime, los Horrores Desgarbados lanzan Enfurecer que puede matar al Off-Tank de un golpe en 25H/10H si no se disipa al instante.",
    providers: [
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Disparo tranquilizante", talentNote: "Disipa inmediatamente efectos de Enfurecer a distancia." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Puya + Veneno anestésico", talentNote: "Aplicación en melee para limpiar Enfurecer." }
    ],
    matchPlayer: (p) => p.class_key === "hunter" || p.class_key === "rogue"
  },
  {
    id: "icc_disease_cleanse",
    name: "Limpiar Enfermedades (Peste Necrótica)",
    desc: "Limpiar / Purificar / Suprimir enfermedad / Tótem limpieza",
    icon: "🧪",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "Esencial en Rey Exánime (Peste Necrótica sobre el tanque/adds para acumular cargas sin matar aliados) y en Panzachancro/Putricidio.",
    providers: [
      { classKey: "paladin", specName: "Paladín (Sagrado/Prot/Retri)", spellName: "Purificar / Limpiar", talentNote: "Instantáneo sobre el objetivo marcado; muy cómodo en Sagrado." },
      { classKey: "priest", specName: "Sacerdote (Cualquiera)", spellName: "Curar / Suprimir enfermedad", talentNote: "Muy útil como respaldo en fase 1 de LK." },
      { classKey: "shaman", specName: "Chamán (Resto / cualquiera)", spellName: "Limpiar espíritu / Tótem de limpieza", talentNote: "El tótem limpia pulsando automáticamente." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "priest" || p.class_key === "shaman"
  },
  {
    id: "icc_misdirect",
    name: "Redirección / Secretos del Oficio",
    desc: "Control de amenaza inicial en pulls y adds",
    icon: "🎯",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h", "rs25n", "rs25h", "rs10n", "rs10h"],
    category: "Utilidad de Banda (Amenaza)",
    detailedDesc: "Permite transferir agro al Tanque Principal en Libramorte, Horrores/Espíritus en LK, Adds de Lady Susurramuerte o Halion al cambiar de fase.",
    providers: [
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Redirección", talentNote: "Cada 30s transfiere la amenaza de los siguientes ataques al tanque." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Secretos del oficio", talentNote: "Transfiere amenaza y da +15% daño al objetivo." }
    ],
    matchPlayer: (p) => p.class_key === "hunter" || p.class_key === "rogue"
  },
  {
    id: "sr_fire_res",
    name: "Resistencia al Fuego (Halion / Dragones)",
    desc: "Aura o Tótem de Resistencia al Fuego",
    icon: "🔥",
    isEncounterUtility: true,
    instances: ["rs25n", "rs25h", "rs10n", "rs10h", "os25", "os10", "onyxia25", "onyxia10"],
    category: "Utilidad de Encuentro (Fuego)",
    detailedDesc: "Reduce el daño constante de Fuego en la fase física de Halion (Sagrario Rubí), Sartharion 3D y aliento de Onyxia.",
    providers: [
      { classKey: "paladin", specName: "Cualquier Paladín", spellName: "Aura de Resistencia al Fuego", talentNote: "+130 resistencia al fuego a toda la banda." },
      { classKey: "shaman", specName: "Cualquier Chamán", spellName: "Tótem de Resistencia al Fuego", talentNote: "+130 resistencia al fuego." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "shaman"
  },
  {
    id: "dispels_mass",
    name: "Disipación Mágica / Purgar",
    desc: "Disipar magia, Disipación en masa, Purgar o Robar hechizo",
    icon: "🫧",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10h", "rs25n", "rs25h", "rs10n", "rs10h", "toc25n", "toc25h", "toc10n", "toc10h", "naxx25", "naxx10"],
    category: "Utilidad de Encuentro (Dispel)",
    detailedDesc: "Necesario para disipar escudos/buffs enemigos o debuffs mágicos críticos en Campeones de Facción (TOC), Lady Susurramuerte (Control mental / Escudo), Halion y Kel'Thuzad.",
    providers: [
      { classKey: "priest", specName: "Sacerdote (Disci/Sagrado/Sombras)", spellName: "Disipar magia / Disipación en masa", talentNote: "Indispensable en Disipación en masa para áreas." },
      { classKey: "shaman", specName: "Chamán (Cualquiera)", spellName: "Purgar", talentNote: "Limpia bufos mágicos enemigos al instante." },
      { classKey: "mage", specName: "Mago (Cualquiera)", spellName: "Robar hechizo", talentNote: "Roba escudos/bufos en Campeones o Lady." },
      { classKey: "paladin", specName: "Paladín (Sagrado)", spellName: "Limpiar (Sagrado)", talentNote: "Disipa magia en aliados." }
    ],
    matchPlayer: (p) => p.class_key === "priest" || p.class_key === "shaman" || p.class_key === "mage" || p.spec.includes("Sagrado")
  },
  {
    id: "boss_interrupts",
    name: "Cortes de Casteo (Interrupciones)",
    desc: "Patada, Zurrar, Corte de viento o Helada mental",
    icon: "🔇",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h", "toc25n", "toc25h", "toc10n", "toc10h", "ulduar25", "ulduar10", "naxx25", "naxx10"],
    category: "Utilidad de Encuentro (Cortes)",
    detailedDesc: "Clave para cortar Descarga de Escarcha en Lady Susurramuerte, Quemadura de las Sombras en General Vezax (Ulduar), curas en Campeones (TOC) y Kel'Thuzad (Naxx).",
    providers: [
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Patada", talentNote: "CD corto de 10s, muy fiable." },
      { classKey: "shaman", specName: "Chamán (Cualquiera)", spellName: "Corte de viento", talentNote: "A distancia, CD de 6s (el mejor corte de WotLK)." },
      { classKey: "warrior", specName: "Guerrero (Furia/Armas/Prot)", spellName: "Zurrar / Azote de escudo", talentNote: "Requiere actitud rabiosa/defensiva." },
      { classKey: "deathknight", specName: "DK (Cualquiera)", spellName: "Helada mental", talentNote: "CD 10s (cuesta poder rúnico sin talento)." }
    ],
    matchPlayer: (p) =>
      p.class_key === "rogue" || p.class_key === "shaman" || p.class_key === "warrior" || p.class_key === "deathknight"
  }
];

function getSynergyPriorityForRaid(buff, raid) {
  const size = raid?.size || 25;
  const inst = raid?.instance_key || "icc25n";
  const highEnd25 = ["icc25h", "icc25n", "rs25h", "rs25n", "toc25h", "ulduar25", "custom"];
  const highEnd10 = ["icc10h", "rs10h", "toc10h", "ulduar10"];

  if (buff.isEncounterUtility) {
    if (size >= 25) {
      if (highEnd25.includes(inst)) return buff.id === "icc_misdirect" ? "recommended" : "required";
      return "recommended";
    }
    if (highEnd10.includes(inst) && ["icc_frost_res", "icc_tranq_enrage", "icc_disease_cleanse", "sr_fire_res", "dispels_mass", "boss_interrupts"].includes(buff.id)) {
      return "required";
    }
    return "recommended";
  }

  if (size <= 10) {
    if (["bloodlust", "replenishment", "armor_major", "sp_power"].includes(buff.id)) return "required";
    if (["spell_dmg", "spell_crit", "melee_crit", "spell_haste", "armor_minor"].includes(buff.id)) return "recommended";
    return "optional";
  }

  if (highEnd25.includes(inst)) {
    if (buff.id === "boss_miss" && !["icc25h", "rs25h"].includes(inst)) return "recommended";
    return "required";
  }

  if (["bloodlust", "replenishment", "armor_major", "sp_power", "spell_haste"].includes(buff.id)) {
    return "required";
  }
  return "recommended";
}

function evaluateRaidSynergies(raid, core) {
  const inst = raid?.instance_key || "icc25n";
  const applicable = RAID_BUFFS_CONFIG.filter(
    (b) => !b.instances || b.instances.includes(inst)
  );

  const items = applicable.map((buff) => {
    const providers = core.filter((p) => buff.matchPlayer(p));
    const covered = providers.length > 0;
    const priority = getSynergyPriorityForRaid(buff, raid);
    return { buff, providers, covered, priority };
  });

  const requiredItems = items.filter((i) => i.priority === "required");
  const requiredCovered = requiredItems.filter((i) => i.covered).length;
  const totalCovered = items.filter((i) => i.covered).length;

  return {
    items,
    requiredCount: requiredItems.length,
    requiredCovered,
    totalCount: items.length,
    totalCovered
  };
}

function parseGsInput(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().replace(",", ".").replace(/k$/i, "").replace(/\s+/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (Number.isNaN(num) || num <= 0) return null;
  if (num < 100) return Math.round(num * 1000);
  return Math.round(num);
}

function formatGsShort(gs) {
  if (!gs || Number.isNaN(Number(gs))) return "—";
  return (Number(gs) / 1000).toFixed(1);
}

function resolveCanonicalRole(spec, fallbackRole) {
  if (spec && SPEC_ROLES[spec]) return SPEC_ROLES[spec];
  return fallbackRole || "ranged";
}

// ============================================================================
// CENSO OFICIAL INICIAL DE WORLD OF WANOS (actualizado sin Padilla)
// ============================================================================
const SEED_CENSUS_RAW = [
  {
    playerName: "Morgorotth",
    isGuild: true,
    guildRank: "Guild Master",
    main: { id: "char_morgo_main", name: "Morgorotth", classKey: "warlock", spec: "Brujo Demo", gs: 5986, notes: "Tu amo" },
    alters: [
      { id: "alt_1792513862379", name: "Workingman", classKey: "paladin", spec: "Pala Reprensión", gs: 6800, notes: "El mas pitudo" },
      { id: "alt_1792513987763", name: "Gaaman", classKey: "deathknight", spec: "DK Escarcha", gs: 5900, notes: "El segundo mas pitudo" },
      { id: "alt_1792616782121", name: "Brakarelduro", classKey: "paladin", spec: "Pala Reprensión", gs: 5700, gsRaw: "5.7", notes: "" }
    ]
  },
  {
    playerName: "Franco",
    isGuild: true,
    guildRank: "Oficial / Coronel",
    main: { id: "char_franco_main", name: "FranFranco", classKey: "hunter", spec: "Cazador Puntería", gs: 5860, notes: "Caza pervertido · Organizador de raid" },
    alters: [
      { id: "alt_1792470292985", name: "Velicer", classKey: "mage", spec: "Mago Fuego", gs: 5880, notes: "Maga sexy" },
      { id: "alt_1792470330977", name: "Esvelan", classKey: "paladin", spec: "Pala Reprensión", gs: 6030, notes: "Paladina sexy" }
    ]
  },
  {
    playerName: "TheKing",
    isGuild: true,
    guildRank: "Coronel / SubGM",
    main: { id: "char_theking_main", name: "TheKingPene", classKey: "hunter", spec: "Cazador Puntería", gs: 5969, notes: "" },
    alters: [
      { id: "alt_1792635192228", name: "ElCaminon", classKey: "druid", spec: "Dudu Árbol", gs: 6046, notes: "Y pollo 6046" },
      { id: "alt_1792635283227", name: "ElNefrotkla", classKey: "mage", spec: "Mago Fuego", gs: 6051, notes: "" },
      { id: "alt_1792635364500", name: "Coloteton", classKey: "paladin", spec: "Pala Sagrado", gs: 5400, gsRaw: "5.4", notes: "Dual Retri 5050" },
      { id: "alt_1792635432904", name: "ElXokitas", classKey: "warrior", spec: "Guerrero Furia", gs: 5200, gsRaw: "5.2", notes: "Dual tank 5.0" },
      { id: "alt_1792635529476", name: "ElPeladodagger", classKey: "rogue", spec: "Pícaro Combate", gs: 5200, gsRaw: "5.2", notes: "" },
      { id: "alt_1792635843976", name: "Secrecion", classKey: "priest", spec: "Sacer Disci", gs: 5800, gsRaw: "5.8", notes: "Dual Sombra 5.8" },
      { id: "alt_1792635907856", name: "PegaCamion", classKey: "shaman", spec: "Chamán Resto", gs: 5921, notes: "" }
    ]
  },
  {
    playerName: "Sebas",
    isGuild: true,
    guildRank: "Oficial",
    main: { id: "char_sebas_main", name: "Evelynns", classKey: "warrior", spec: "Guerrero Furia", gs: 6100, gsRaw: "6.1", notes: "" },
    alters: [
      { id: "alt_1792616576296", name: "Sbash", classKey: "warrior", spec: "Guerrero Furia", gs: 5500, gsRaw: "5.5", notes: "" },
      { id: "alt_1792616624167", name: "Dachel", classKey: "rogue", spec: "Pícaro Asesinato", gs: 5600, gsRaw: "5.6", notes: "" }
    ]
  },
  {
    playerName: "Nunu",
    isGuild: true,
    guildRank: "Coronel / SubGM",
    main: { id: "char_nunu_main", name: "Nunurut", classKey: "priest", spec: "Sacer Disci", gs: 5700, notes: "Dual es sombra 5600" },
    alters: [
      { id: "alt_1792541699592", name: "Tuturut", classKey: "druid", spec: "Dudu Árbol", gs: 5900, notes: "Dual Pollo 5700", isGuild: false },
      { id: "alt_1792541766985", name: "Ekio", classKey: "deathknight", spec: "DK Profano", gs: 5500, notes: "Dual tank sangre 5200", isGuild: false },
      { id: "alt_1792541812317", name: "Pupurut", classKey: "paladin", spec: "Pala Protección", gs: 5800, notes: "Dual sagrado heal 5400", isGuild: false },
      { id: "alt_1792541973767", name: "Cucurut", classKey: "shaman", spec: "Chamán Resto", gs: 5800, notes: "Dual elemental dps 5400", isGuild: false },
      { id: "alt_1792542167254", name: "Gugurut", classKey: "warrior", spec: "Guerrero Furia", gs: 5500, notes: "Dual prot tank 5000", isGuild: false }
    ]
  },
  {
    playerName: "Turotial",
    isGuild: true,
    guildRank: "Core Raider",
    main: { id: "char_turotial_main", name: "Turotial", classKey: "deathknight", spec: "DK Sangre (Tank)", gs: 5700, notes: "Main Tank (con Garras)" },
    alters: []
  },
  {
    playerName: "Yatala",
    isGuild: true,
    guildRank: "Core Raider",
    main: { id: "char_yatala_main", name: "Yatala", classKey: "paladin", spec: "Pala Protección", gs: 5900, notes: "Off Tank / Sacrificio divino" },
    alters: []
  }
];

const SEED_OFFICER_NOTES = {
  char_turotial_main: "Muy fiable de Main Tank; avisarle 15 min antes para bufos y garras.",
  char_franco_main: "Organizador de banda y redirecciones en pulls de LK/Putricidio."
};

function buildInitialCharacters() {
  const rows = [];
  let idx = 0;
  for (const player of SEED_CENSUS_RAW) {
    const ownerId = player.playerName === "Franco" ? "demo-user" : null;
    rows.push({
      id: player.main.id,
      owner_profile_id: ownerId,
      player_name: player.playerName,
      char_name: player.main.name,
      is_main: true,
      is_guild: player.isGuild !== false,
      guild_rank: player.guildRank || "Miembro",
      class_key: player.main.classKey,
      spec: player.main.spec,
      dual_spec: "",
      role: resolveCanonicalRole(player.main.spec, player.main.role),
      gs: player.main.gs || null,
      gs_raw: player.main.gs ? formatGsShort(player.main.gs) : player.main.gsRaw || "",
      notes: player.main.notes || "",
      sort_order: idx++
    });
    for (const alt of player.alters) {
      rows.push({
        id: alt.id,
        owner_profile_id: ownerId,
        player_name: player.playerName,
        char_name: alt.name,
        is_main: false,
        is_guild: alt.isGuild !== undefined ? alt.isGuild : player.isGuild !== false,
        guild_rank: player.guildRank || "Miembro",
        class_key: alt.classKey,
        spec: alt.spec,
        dual_spec: "",
        role: resolveCanonicalRole(alt.spec, alt.role),
        gs: alt.gs || null,
        gs_raw: alt.gs ? formatGsShort(alt.gs) : alt.gsRaw || "",
        notes: alt.notes || "",
        sort_order: idx++
      });
    }
  }
  return rows;
}

const COMMON_TIMEZONES = [
  { id: "auto", label: "Automática del sistema (sin ubicación)" },
  { id: "Europe/Madrid", label: "España Peninsular (CET/CEST)" },
  { id: "Atlantic/Canary", label: "Canarias / Portugal (WET/WEST)" },
  { id: "America/Argentina/Buenos_Aires", label: "Argentina / Uruguay (ART)" },
  { id: "America/Santiago", label: "Chile (CLT/CLST)" },
  { id: "America/Bogota", label: "Colombia / Perú / Ecuador (COT)" },
  { id: "America/Mexico_City", label: "México Centro (CST)" },
  { id: "America/Caracas", label: "Venezuela / Bolivia (VET)" },
  { id: "UTC", label: "Hora Server / Zulú (UTC)" }
];

function buildFutureUtcIso(daysAhead, utcHour = 0, utcMinute = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead, utcHour, utcMinute, 0, 0)
  ).toISOString();
}

function buildFutureIso(daysAhead, hour, minute = 0) {
  return buildFutureUtcIso(daysAhead, hour, minute);
}

function buildInitialRaids() {
  return [
    {
      id: "raid_icc25n_viernes",
      title: "ICC 25N — Core Hermandad",
      instance_key: "icc25n",
      size: 25,
      raid_date: buildFutureUtcIso(2, 0, 0),
      min_gs: 5400,
      loot_rules: "SR (2 reservas) > MS > OS · Saros reservados banco hermandad",
      description: "Limpieza completa 12/12 + intentos a Rey Exánime. Estar en Discord 15 min antes con frascos y comidas.",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_icc25h_sabado",
      title: "ICC 25H — Progreso Heroico",
      instance_key: "icc25h",
      size: 25,
      raid_date: buildFutureUtcIso(3, 0, 0),
      min_gs: 5800,
      loot_rules: "Prioridad Core + SR > MS > OS · Marcas H por rendimiento y gemas/encantos",
      description: "Avance en modos heroicos (Tuétano, Lady, Barcos, Libramorte, Carapútrea, Panzachancro).",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_sr25n_domingo",
      title: "Sagrario Rubí 25N — Semanal",
      instance_key: "rs25n",
      size: 25,
      raid_date: buildFutureUtcIso(4, 0, 0),
      min_gs: 5500,
      loot_rules: "SR (1 reserva) > MS > OS · Escamas por dados entre top/requisitos",
      description: "Halion 25N rápido antes del reinicio semanal.",
      status: "open",
      allow_guests: true,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_icc10h_miercoles",
      title: "ICC 10H — Grupo 1",
      instance_key: "icc10h",
      size: 10,
      raid_date: buildFutureUtcIso(6, 0, 0),
      min_gs: 5600,
      loot_rules: "MS > OS · Sin reservas",
      description: "Run ágil de 10 jugadores para marcas y armas heroicas.",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 2, ranged: 3, melee: 3 }
    }
  ];
}

function buildInitialSignups() {
  return [
    {
      id: "sup_1",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_turotial_main",
      player_name: "Turotial",
      char_name: "Turotial",
      class_key: "deathknight",
      spec: "DK Sangre (Tank)",
      role: "tank",
      gs: 5700,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Main Tank (con Garras)"
    },
    {
      id: "sup_2",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_yatala_main",
      player_name: "Yatala",
      char_name: "Yatala",
      class_key: "paladin",
      spec: "Pala Protección",
      role: "tank",
      gs: 5900,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Off Tank / Sacrificio divino"
    },
    {
      id: "sup_3",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_nunu_main",
      player_name: "Nunu",
      char_name: "Nunurut",
      class_key: "priest",
      spec: "Sacer Disci",
      role: "healer",
      gs: 5700,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 2,
      notes: "Escudos / Dual sombra 5600"
    },
    {
      id: "sup_4",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792635192228",
      player_name: "TheKing",
      char_name: "ElCaminon",
      class_key: "druid",
      spec: "Dudu Árbol",
      role: "healer",
      gs: 6046,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 2,
      notes: "Dual Pollo 6046"
    },
    {
      id: "sup_5",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792635907856",
      player_name: "TheKing",
      char_name: "PegaCamion",
      class_key: "shaman",
      spec: "Chamán Resto",
      role: "healer",
      gs: 5921,
      status: "tentative",
      roster_bucket: "core",
      group_number: 2,
      notes: "Ansia de sangre"
    },
    {
      id: "sup_6",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_morgo_main",
      player_name: "Morgorotth",
      char_name: "Morgorotth",
      class_key: "warlock",
      spec: "Brujo Demo",
      role: "ranged",
      gs: 5986,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 3,
      notes: "Pacto Demoníaco (+SP)"
    },
    {
      id: "sup_7",
      raid_id: "raid_icc25n_viernes",
      profile_id: "demo-user",
      character_id: "char_franco_main",
      player_name: "Franco",
      char_name: "FranFranco",
      class_key: "hunter",
      spec: "Cazador Puntería",
      role: "ranged",
      gs: 5860,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Redirección"
    },
    {
      id: "sup_9",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_sebas_main",
      player_name: "Sebas",
      char_name: "Evelynns",
      class_key: "warrior",
      spec: "Guerrero Furia",
      role: "melee",
      gs: 6100,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 4,
      notes: "Hender armadura"
    },
    {
      id: "sup_10",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792470330977",
      player_name: "Franco",
      char_name: "Esvelan",
      class_key: "paladin",
      spec: "Pala Reprensión",
      role: "melee",
      gs: 6030,
      status: "confirmed",
      roster_bucket: "bench",
      group_number: 5,
      notes: "Alter listo si falta melee"
    }
  ];
}

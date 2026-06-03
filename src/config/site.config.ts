export interface NavItem {
  title: string;
  path: string;
}

export interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}

export interface SiteConfig {
  name: string;
  shortName: string;
  description: string;
  logo: {
    light: string; // URL or path
    dark: string;
  };
  socials: {
    discord?: string;
    facebook?: string;
    website?: string;
  };
  navigation: NavGroup[];
}

export const siteConfig: SiteConfig = {
  name: "GLOBAL MU ONLINE",
  shortName: "Global MU",
  description: "Wiki y Guías Oficiales para el servidor Global MU Online.",
  logo: {
    light: "/images/logo.png",
    dark: "/images/logo.png",
  },
  socials: {
    discord: "https://discord.gg/muonline",
    facebook: "https://facebook.com/muonline",
    website: "https://globalmu.com",
  },
  navigation: [
    {
      groupTitle: "📚 INFORMACIÓN DEL SERVIDOR",
      items: [
        { title: "📚 Inicio - Info Servidor", path: "/server-information" },
        { title: "Sistema de Etapas (Stages)", path: "/server-information/stage-system" },
        { title: "🔥 Guía de Combos", path: "/server-information/combo-skills-guide" },
        { title: "Sistema de Logros", path: "/server-information/achievement-system" },
        { title: "Información Principal", path: "/server-information/main-information" },
        { title: "Información de Resets", path: "/server-information/reset-information" },
        { title: "Info de Master Resets", path: "/server-information/master-reset-information" },
        { title: "Pase de Batalla", path: "/server-information/battle-pass" },
        { title: "Información VIP", path: "/server-information/vip-information" },
        { title: "• Balance de PVP", path: "/server-information/pvp-balance" },
        { title: "Guía de Publicidad del Servidor", path: "/server-information/server-advertising-guide" },
      ],
    },
    {
      groupTitle: "🎉 EVENTOS",
      items: [
        { title: "🎉 Inicio - Eventos", path: "/events" },
        { title: "Eventos de Halloween", path: "/events/halloween-event" },
        { title: "Evento Lucky Coins", path: "/events/lucky-coins-event" },
        { title: "Blood Castle (Castillo Sangriento)", path: "/events/blood-castle" },
        { title: "Devil Square (Plaza del Diablo)", path: "/events/devil-square" },
        { title: "Chaos Castle (Castillo del Caos)", path: "/events/chaos-castle" },
        { title: "Imperial Guardian", path: "/events/imperial-guardian" },
        { title: "Doppelganger", path: "/events/doppelganger" },
        { title: "4to Evento (Boss Cent)", path: "/events/4th-event" },
        { title: "5to Evento (Boss Eunice)", path: "/events/5th-event" },
        { title: "Guerra de Arka (Arka War)", path: "/events/arka-war" },
        { title: "Protector de Acheron", path: "/events/protector-of-acheron" },
        { title: "• Evento de Captura de Fotos", path: "/events/photo-event-capture-the-moment" },
        { title: "Sorteo en Vivo 2025", path: "/events/live-draw-event-2025" },
        { title: "Eventos de Pascua (Easter)", path: "/events/easter-events" },
        { title: "Concurso de Creadores de Video", path: "/events/video-creator-contest" },
        { title: "Evento Mine", path: "/events/mine-event" },
      ],
    },
    {
      groupTitle: "💁 GUÍA DE PRINCIPIANTES",
      items: [
        { title: "💁 Inicio - Guía Principiantes", path: "/newbie-guide" },
        { title: "Consejos Útiles de Inicio", path: "/newbie-guide/starter-useful-tips" },
        { title: "Fuentes de WC, HuntP y Ruud", path: "/newbie-guide/wc-huntp-ruud-sources" },
        { title: "🌾 Mapa Farm Land", path: "/newbie-guide/farm-land-map" },
        { title: "[Q] Flor de Cerezo (Cherry Blossom)", path: "/newbie-guide/q-cherry-blossom-play-box" },
        { title: "🛡️ Cómo obtener el mejor Equipo", path: "/newbie-guide/how-to-get-best-gear" },
      ],
    },
    {
      groupTitle: "📚 COMANDOS",
      items: [
        { title: "📚 Comandos del Servidor", path: "/commands" },
      ],
    },
    {
      groupTitle: "👾 INVASIONES",
      items: [
        { title: "👾 Inicio - Invasiones", path: "/invasions" },
        { title: "Invasión del Dragón Rojo", path: "/invasions/red-dragon-invasion" },
        { title: "Invasión Dorada (Golden)", path: "/invasions/golden-invasion" },
        { title: "Invasión del Conejo Lunar", path: "/invasions/lunar-rabbit-invasion" },
        { title: "Invasión Fire Flame Ghost", path: "/invasions/fire-flame-ghost-invasion" },
        { title: "Invasión Pouch of Blessing", path: "/invasions/pouch-of-blessing-invasion" },
        { title: "Invasión del Mago Blanco", path: "/invasions/white-wizard-invasion" },
        { title: "Invasión de Mini Bosses", path: "/invasions/mini-bosses-invasion" },
        { title: "Invasión Elemental de Acheron", path: "/invasions/acheron-elemental" },
      ],
    },
    {
      groupTitle: "📦 CAJAS Y BOLSAS DE EVENTO",
      items: [
        { title: "📦 Inicio - Bolsas de Evento", path: "/event-bags-box" },
        { title: "Corazón de Amor (Heart of Love)", path: "/event-bags-box/heart-of-love" },
        { title: "Medallas de Plata y Oro", path: "/event-bags-box/silver-and-gold-medal" },
        { title: "Cintas Roja/Verde/Azul", path: "/event-bags-box/red-green-blue-ribbon" },
        { title: "Caja de Flor de Cerezo", path: "/event-bags-box/cherry-blossom-box" },
        { title: "Intercambio Flor de Cerezo", path: "/event-bags-box/cherry-blossom-exchange" },
        { title: "Caja de Plata (Silver Box)", path: "/event-bags-box/silver-box" },
        { title: "Caja Dorada (Golden Box)", path: "/event-bags-box/golden-box" },
        { title: "Caja de Zen", path: "/event-bags-box/zen-box" },
      ],
    },
    {
      groupTitle: "💥 JEFES (BOSSES)",
      items: [
        { title: "💥 Inicio - Jefes", path: "/bosses" },
        { title: "Kundun", path: "/bosses/kundun" },
        { title: "Selupan", path: "/bosses/selupan" },
        { title: "Medusa", path: "/bosses/medusa" },
        { title: "Nightmare", path: "/bosses/nightmare" },
        { title: "Erohim", path: "/bosses/erohim" },
        { title: "Monstruos Elites", path: "/bosses/elites" },
        { title: "Batalla de Jefes en Grupo", path: "/bosses/boss-battle-together" },
        { title: "Jefe del Mundo (World Boss)", path: "/bosses/world-boss" },
        { title: "Gran Jefe del Mundo", path: "/bosses/grand-world-boss" },
        { title: "Core Magriffy", path: "/bosses/core-magriffy" },
        { title: "Lord Silvester", path: "/bosses/lord-silvester" },
        { title: "Lord of Ferea", path: "/bosses/lord-of-ferea" },
        { title: "Boss Nix", path: "/bosses/boss-nix" },
        { title: "God of Darkness", path: "/bosses/god-of-darkness" },
      ],
    },
    {
      groupTitle: "🧪 COMBINACIONES DEL CAOS",
      items: [
        { title: "🧪 Inicio - Máquina de Caos", path: "/chaos-mix" },
        { title: "🔥 Artefactos", path: "/chaos-mix/artifacts" },
        { title: "🔥 Sistema de Pentagramas", path: "/chaos-mix/pentagrams-system" },
        { title: "Creación de Mithril", path: "/chaos-mix/pentagrams-system/mithril-craft" },
        { title: "Creación de Errtels", path: "/chaos-mix/pentagrams-system/errtel-craft" },
        { title: "Subir Nivel de Errtels", path: "/chaos-mix/pentagrams-system/upgrade-errtel" },
        { title: "Configuración de Pentagrama", path: "/chaos-mix/pentagrams-system/pentagram-errtel-setup" },
        { title: "Mejorar Pentagramas", path: "/chaos-mix/pentagrams-system/pentagram-upgrade" },
        { title: "🔥 Misiones y Creación de Aros", path: "/chaos-mix/earrings-quests-and-crafting" },
        { title: "🛡️ Armaduras Mastery (Sets)", path: "/chaos-mix/mastery-set-armors" },
        { title: "• Ancient Hero's Soul", path: "/chaos-mix/mastery-set-armors/ancient-heros-soul" },
        { title: "• Set Bloodangel", path: "/chaos-mix/mastery-set-armors/bloodangel-set" },
        { title: "• Set Darkangel", path: "/chaos-mix/mastery-set-armors/darkangel-set" },
        { title: "• Set Holyangel", path: "/chaos-mix/mastery-set-armors/holyangel-set" },
        { title: "• Set Awakening", path: "/chaos-mix/mastery-set-armors/awakening-set" },
        { title: "• Set Blue Eye", path: "/chaos-mix/mastery-set-armors/blue-eye-set" },
        { title: "• Set Silver Heart", path: "/chaos-mix/mastery-set-armors/silver-heart-set" },
        { title: "• Set Manticore", path: "/chaos-mix/mastery-set-armors/manticore-set" },
        { title: "• Set Brilliant", path: "/chaos-mix/mastery-set-armors/brilliant-set" },
        { title: "• Set Apocalypse", path: "/chaos-mix/mastery-set-armors/apocalypse-set" },
        { title: "• Set Lightning", path: "/chaos-mix/mastery-set-armors/lightning-set" },
        { title: "🔥 Set Temple Guard", path: "/chaos-mix/mastery-set-armors/temple-guard-set" },
        { title: "🔥 Set Imperial", path: "/chaos-mix/mastery-set-armors/imperial-set" },
        { title: "⚔️ Armas Mastery", path: "/chaos-mix/mastery-weapons" },
        { title: "• Arma Darkangel", path: "/chaos-mix/mastery-weapons/darkangel-weapon" },
        { title: "• Arma Holyangel", path: "/chaos-mix/mastery-weapons/holyangel-weapon" },
        { title: "• Arma Awakening", path: "/chaos-mix/mastery-weapons/soul-awakening-weapon" },
        { title: "• Arma Blue Eye", path: "/chaos-mix/mastery-weapons/blue-eye-weapon" },
        { title: "• Arma Silver Heart", path: "/chaos-mix/mastery-weapons/silver-heart-weapon" },
        { title: "• Arma Manticore", path: "/chaos-mix/mastery-weapons/manticore-weapon" },
        { title: "• Arma Brilliant", path: "/chaos-mix/mastery-weapons/brilliant-weapon" },
        { title: "• Arma Apocalypse", path: "/chaos-mix/mastery-weapons/apocalypse-weapon" },
        { title: "• Arma Lightning", path: "/chaos-mix/mastery-weapons/lightning-weapon" },
        { title: "🔥 Arma Temple Guard", path: "/chaos-mix/mastery-weapons/temple-guard-weapon" },
        { title: "🔥 Arma Imperial", path: "/chaos-mix/mastery-weapons/imperial-weapon" },
        { title: "Alas (Wings)", path: "/chaos-mix/wings" },
        { title: "• Alas de 1er Grado (1st)", path: "/chaos-mix/wings/1st-wings" },
        { title: "• Alas de 2do Grado (2nd)", path: "/chaos-mix/wings/2nd-wings" },
        { title: "• Alas de Grado 2.5", path: "/chaos-mix/wings/2.5-wings" },
        { title: "• Alas de 3er Grado (3rd)", path: "/chaos-mix/wings/3rd-wing" },
        { title: "• Alas de 4to Grado (4th)", path: "/chaos-mix/wings/4th-wing" },
        { title: "Creación de Alas de 5to Grado", path: "/chaos-mix/wings/5th-wings-creation-guide" },
        { title: "Núcleo de Alas de 5to Grado (Core)", path: "/chaos-mix/wings/5th-wings-core" },
        { title: "Creación de Alas de 6to Grado", path: "/chaos-mix/wings/6th-wings-creation-guide" },
        { title: "🗡️ Armas Blessed Divine", path: "/chaos-mix/blessed-divine-weapons" },
        { title: "🐉 Mascotas y Monturas Guardian", path: "/chaos-mix/guardian-mount-pets" },
        { title: "🐺 Fenrir Dorado", path: "/chaos-mix/gold-fenrir" },
      ],
    },
    {
      groupTitle: "⚔️ EVENTOS PVP",
      items: [
        { title: "⚔️ Inicio - Eventos PvP", path: "/pvp-events" },
        { title: "🐼 Pandora", path: "/pvp-events/pandora" },
        { title: "⚔️ Todos contra Todos (All vs All)", path: "/pvp-events/all-vs-all" },
        { title: "Conquistar Mapas con Clan", path: "/pvp-events/conquer-maps-with-guild" },
      ],
    },
    {
      groupTitle: "🏰 SITIO DEL CASTILLO (CASTLE SIEGE)",
      items: [
        { title: "🏰 Inicio - Sitio de Castillo", path: "/castle-siege" },
        { title: "Tierra de Pruebas (Land of Trials)", path: "/castle-siege/land-of-trials" },
        { title: "Combinación del Senior", path: "/castle-siege/senior-mix" },
      ],
    },
    {
      groupTitle: "🗺️ VARIOS",
      items: [
        { title: "🗺️ Miscelánea", path: "/misc" },
      ],
    },
    {
      groupTitle: "🎄 EVENTOS NAVIDEÑOS",
      items: [
        { title: "🎄 Inicio - Navidad", path: "/christmas-events" },
        { title: "🎁 Evento Individual", path: "/christmas-events/solo-event" },
        { title: "🎆 Evento de Clan", path: "/christmas-events/guild-event" },
      ],
    },
    {
      groupTitle: "🐣 EVENTOS DE PASCUA",
      items: [
        { title: "🐣 Inicio - Pascua", path: "/easter-events" },
        { title: "🐇 Evento Individual de Pascua", path: "/easter-events/solo-easter-event" },
        { title: "🐣 Bono por Donación de wCoins", path: "/easter-events/donate-wcoin-bonus" },
      ],
    },
  ],
};

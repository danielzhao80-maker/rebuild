// arcade-shop.js — Daniel's Arcade shop: the catalog, the coin wallet and the shop window.
//
// The ORIGINAL lives in arcade/. Seven games each carry a COPY next to their index.html (like
// nullp-widget.js), so after editing this file run:
//   for d in monster-city shooting-game/public rebuild island-clash summon-battlers sketch-strike Pocket-Dice; do cp arcade/arcade-shop.js $d/; done
//
// Everything is kept in localStorage, so the arcade and the games share one wallet whenever
// they run from the same place (all opened as files, or all through Nullp at localhost:4173).
//
//   ArcadeShop.open({ categories })  show the shop (default: the three game-skin tabs)
//   ArcadeShop.load() / update(fn)   read, or read-change-write, the save
//   ArcadeShop.gameSkins(save)       { gun, ability, bg } as the games expect them
//
// Games get new skins live: after every buy/equip the shop calls window.applyArcadeSkins(skins)
// if the page defines it, and fires an "arcade-skins-changed" event on window.
(function () {
  "use strict";
  if (window.ArcadeShop) return;

  const KEY = "daniels-arcade-v1";
  const SKINS_KEY = "daniels-arcade-skins";
  const SECONDS_PER_COIN = 900; // 1 coin per 15 minutes of play

  // ---------------------------------------------------------------- catalog
  const SHOP = {
    Themes: [
      { id: "galaxy", name: "Galaxy", price: 0, vars: { bg: "#0d0b1a", bg2: "#171331", card: "#1d1840", glow1: "#3a1d6e", glow2: "#0f4d63", accent: "#ffd24a" } },
      { id: "sunrise", name: "Sunrise", price: 0, vars: { bg: "#1a0f14", bg2: "#2a1820", card: "#35202a", glow1: "#a3452a", glow2: "#c98a3a", accent: "#ffb86b" } },
      { id: "ocean",  name: "Deep Ocean", price: 2, vars: { bg: "#04121f", bg2: "#0a2236", card: "#0e2c45", glow1: "#0b4f7a", glow2: "#0f7a6e", accent: "#4ae3ff" } },
      { id: "forest", name: "Forest", price: 3, vars: { bg: "#08140c", bg2: "#10261a", card: "#143022", glow1: "#1f5a2f", glow2: "#4a5a12", accent: "#8cf07a" } },
      { id: "lava",   name: "Lava", price: 4, vars: { bg: "#170806", bg2: "#2a0f0a", card: "#34130d", glow1: "#8a1f0a", glow2: "#7a4a05", accent: "#ff7a3d" } },
      { id: "candy",  name: "Candy", price: 5, vars: { bg: "#1a0a1a", bg2: "#2d1230", card: "#3a1740", glow1: "#9a2a7a", glow2: "#2a5a9a", accent: "#ff8ad8" } },
      { id: "gold",   name: "Pure Gold", price: 15, vars: { bg: "#140f02", bg2: "#241b05", card: "#2e2308", glow1: "#8a6a0a", glow2: "#5a3a05", accent: "#ffe066" } },
      { id: "royal",  name: "👑 Owner Royal", price: 0, secret: true, lockText: "Owner only", vars: { bg: "#12061f", bg2: "#22103a", card: "#2c1450", glow1: "#6a1fd6", glow2: "#c98a00", accent: "#ffd24a" } },
    ],
    Avatars: [
      { id: "smile", name: "Smile", price: 0, emoji: "🙂" },
      { id: "dog",   name: "Dog", price: 0, emoji: "🐶" },
      { id: "frog",  name: "Frog", price: 0, emoji: "🐸" },
      { id: "cat",   name: "Cat", price: 1, emoji: "🐱" },
      { id: "robot", name: "Robot", price: 2, emoji: "🤖" },
      { id: "ninja", name: "Ninja", price: 3, emoji: "🥷" },
      { id: "alien", name: "Alien", price: 4, emoji: "👽" },
      { id: "dino",  name: "Dino", price: 5, emoji: "🦖" },
      { id: "dragon", name: "Dragon", price: 8, emoji: "🐉" },
      { id: "crown", name: "King", price: 20, emoji: "👑" },
      { id: "agent", name: "Mystery Secret Agent Merchant", price: 0, emoji: "🕵️", secret: true },
      { id: "royalcrown", name: "Owner Crown", price: 0, emoji: "🫅", secret: true, lockText: "Owner only" },
      { id: "oracle", name: "Astral Oracle", price: 0, emoji: "🔮", secret: true, lockText: "Medium Quest" },
      // 🎃 Halloween Pass rewards (Monster Attack!'s Halloween menu) — tiers 15, 32 and 50.
      { id: "hw-ghost", name: "Little Ghost", price: 0, emoji: "👻", secret: true, lockText: "Halloween Pass 15" },
      { id: "hw-vampire", name: "Vampire", price: 0, emoji: "🧛", secret: true, lockText: "Halloween Pass 32" },
      // Customisable: drawn from save.avatarCustom (see PUMPKIN_PARTS / avatarHTML) — click it in the arcade top bar.
      { id: "hw-pumpkinking", name: "Pumpkin King (make your own!)", price: 0, emoji: "🎃", custom: "pumpkin", secret: true, lockText: "Halloween Pass 50" },
      // 🎄 Christmas Pass rewards — tiers 15, 32 and 50.
      { id: "xm-penguin", name: "Penguin", price: 0, emoji: "🐧", secret: true, lockText: "Christmas Pass 15" },
      { id: "xm-snowman", name: "Snowman", price: 0, emoji: "⛄", secret: true, lockText: "Christmas Pass 32" },
      { id: "xm-santa", name: "Santa", price: 0, emoji: "🎅", secret: true, lockText: "Christmas Pass 50" },
      // 💘 Valentine's Pass rewards — tiers 15, 32 and 50.
      { id: "vl-lovebear", name: "Love Bear", price: 0, emoji: "🧸", secret: true, lockText: "Valentine's Pass 15" },
      { id: "vl-cupid", name: "Cupid", price: 0, emoji: "👼", secret: true, lockText: "Valentine's Pass 32" },
      { id: "vl-hearthero", name: "Heart Hero", price: 0, emoji: "💝", secret: true, lockText: "Valentine's Pass 50" },
      // 🌸 ☀️ 🍂 Spring Fling, Summer Solstice and Autumn Harvest Pass rewards — tiers 15, 32 and 50.
      { id: "sf-chick", name: "Little Chick", price: 0, emoji: "🐣", secret: true, lockText: "Spring Fling Pass 15" },
      { id: "sf-bunny", name: "Blossom Bunny", price: 0, emoji: "🐰", secret: true, lockText: "Spring Fling Pass 32" },
      { id: "sf-bloomhero", name: "Bloom Hero", price: 0, emoji: "🌷", secret: true, lockText: "Spring Fling Pass 50" },
      { id: "ss-crab", name: "Beach Crab", price: 0, emoji: "🦀", secret: true, lockText: "Summer Solstice Pass 15" },
      { id: "ss-dragon", name: "Sunbeam Dragon", price: 0, emoji: "🐲", secret: true, lockText: "Summer Solstice Pass 32" },
      { id: "ss-sunhero", name: "Sun Hero", price: 0, emoji: "🌞", secret: true, lockText: "Summer Solstice Pass 50" },
      { id: "ah-squirrel", name: "Acorn Squirrel", price: 0, emoji: "🐿️", secret: true, lockText: "Autumn Harvest Pass 15" },
      { id: "ah-witch", name: "Harvest Witch", price: 0, emoji: "🧙‍♀️", secret: true, lockText: "Autumn Harvest Pass 32" },
      { id: "ah-hero", name: "Harvest Hero", price: 0, emoji: "🌾", secret: true, lockText: "Autumn Harvest Pass 50" },
      // 🍪 Biscuit the Cerberus's loot (Monster Attack!'s candy castle) — a 40% drop.
      { id: "cookieking", name: "Cookie King", price: 0, emoji: "🤴", secret: true, lockText: "Biscuit / Ginger (castle boss)" },
      { id: "muscleman", name: "Muscle Man", price: 0, emoji: "💪", secret: true, lockText: "Monster Attack!: a drop from 💪 Muscle Man (50%)" },
    ],
    Titles: [
      { id: "rookie",  name: "Rookie", price: 0 },
      { id: "player",  name: "Player One", price: 0 },
      // Earned (free) by owning every FREE item in the shop.
      { id: "f2p", name: "👾 Free To Play Monster", price: 0, secret: true, lockText: "Get every FREE item" },
      // Play-time milestones (arcade home → 🏅 Milestones).
      { id: "dedicated", name: "🏅 Dedicated", price: 0, secret: true, lockText: "10 hours played" },
      { id: "veteran", name: "🏅 Arcade Veteran", price: 0, secret: true, lockText: "24 hours played" },
      { id: "gamer",   name: "Gamer", price: 2 },
      { id: "hunter",  name: "Monster Hunter", price: 4 },
      { id: "speller", name: "Spelling Master", price: 4 },
      { id: "boss",    name: "Final Boss", price: 10 },
      { id: "legend",  name: "Arcade Legend", price: 25 },
      { id: "admin",   name: "🛠️ Admin", price: 0, secret: true, lockText: "Admin Panel" },
      { id: "owner",   name: "👑 Owner", price: 0, secret: true, lockText: "Admin Panel" },
      { id: "vip",     name: "💎 VIP", price: 0, secret: true, lockText: "Admin Panel" },
      { id: "astral",  name: "🔮 Astral Seeker", price: 0, secret: true, lockText: "Medium Quest" },
      // Die to the ☠️ Reaper in Monster Attack!, then beat it in your very next match.
      { id: "revenge", name: "⚔️ Revenge", price: 0, secret: true, lockText: "Revenge" },
      // Win Buckshot Roulette 10 times in a row, then wear the Shadow gun skin.
      { id: "champion", name: "🏆 Champion", price: 0, secret: true, lockText: "Champion" },
      // REBUILD: win a battle after your base dropped to 1 HP.
      { id: "comeback", name: "⚡ Fast Comebacker", price: 0, secret: true, lockText: "Comeback" },
      // Buckshot (offline): shoot the snow globe on the shelf with a live shell — it also unlocks the
      // Backrooms in Monster Attack!'s ⭐ Special Maps.
      { id: "dimension", name: "🌀 Dimension Opener", price: 0, secret: true, lockText: "Break through" },
      // 🏆 Achievement: knocked out by ONE hit from full health in Monster Attack! (everyone has a weak spot).
      { id: "achilles", name: "🦶 Achilles Heel", price: 0, secret: true, lockText: "Achievement" },
      // 🐍 Beat Typhon, Monster Attack!'s OP Greek-mythology boss.
      { id: "typhonslayer", name: "🐍 Typhon Slayer", price: 0, secret: true, lockText: "Beat Typhon" },
      // 🍬 Mr Roll's loot (Monster Attack!'s candy castle) — a 50% drop. Owning it = +3% candy (every game).
      { id: "rollmaster", name: "🍥 Master of Rolls", price: 0, secret: true, lockText: "Mr Roll / Mr Candy Cane" },
      // 🍮 Mr Blob's loot — a 30% drop. Owning it = +10% candy (every game).
      { id: "candygrinder", name: "🏅 Master of Candy Grinding", price: 0, secret: true, lockText: "Mr Blob / Mr Figgy" },
      // 🎃 Halloween Pass rewards (Monster Attack!'s Halloween menu) — tiers 8, 20, 38 and 50.
      { id: "hw-sweettooth", name: "🍬 Sweet Tooth", price: 0, secret: true, lockText: "Halloween Pass 8" },
      { id: "hw-ghosthunter", name: "👻 Ghost Hunter", price: 0, secret: true, lockText: "Halloween Pass 20" },
      { id: "hw-night", name: "🦇 Creature of the Night", price: 0, secret: true, lockText: "Halloween Pass 38" },
      { id: "pumpkin", name: "🎃 Pumpkin King", price: 0, secret: true, lockText: "Halloween Pass 50" },
      // 🎄 Christmas Pass rewards — tiers 8, 20, 38 and 50.
      { id: "xm-helper", name: "🧝 Santa's Helper", price: 0, secret: true, lockText: "Christmas Pass 8" },
      { id: "xm-snowballer", name: "⛄ Snowball Champ", price: 0, secret: true, lockText: "Christmas Pass 20" },
      { id: "xm-reindeer", name: "🦌 Reindeer Rider", price: 0, secret: true, lockText: "Christmas Pass 38" },
      { id: "santa", name: "🎅 Santa Claus", price: 0, secret: true, lockText: "Christmas Pass 50" },
      // 💘 Valentine's Pass rewards — tiers 8, 20, 38 and 50.
      { id: "vl-sweetheart", name: "💕 Sweetheart", price: 0, secret: true, lockText: "Valentine's Pass 8" },
      { id: "vl-arrow", name: "🏹 Cupid's Arrow", price: 0, secret: true, lockText: "Valentine's Pass 20" },
      { id: "vl-heartbreaker", name: "💔 Heartbreaker", price: 0, secret: true, lockText: "Valentine's Pass 38" },
      { id: "valentine", name: "💘 King of Hearts", price: 0, secret: true, lockText: "Valentine's Pass 50" },
      // 🌸 ☀️ 🍂 Spring Fling, Summer Solstice and Autumn Harvest Pass rewards — tiers 8, 20, 38 and 50.
      { id: "sf-sprout", name: "🌱 Little Sprout", price: 0, secret: true, lockText: "Spring Fling Pass 8" },
      { id: "sf-egghunter", name: "🥚 Egg Hunter", price: 0, secret: true, lockText: "Spring Fling Pass 20" },
      { id: "sf-busybee", name: "🐝 Busy Bee", price: 0, secret: true, lockText: "Spring Fling Pass 38" },
      { id: "springking", name: "🌸 King of Spring", price: 0, secret: true, lockText: "Spring Fling Pass 50" },
      { id: "ss-beachbuddy", name: "🏖️ Beach Buddy", price: 0, secret: true, lockText: "Summer Solstice Pass 8" },
      { id: "ss-surfer", name: "🏄 Surf Champ", price: 0, secret: true, lockText: "Summer Solstice Pass 20" },
      { id: "ss-dragonrider", name: "🐲 Dragon Rider", price: 0, secret: true, lockText: "Summer Solstice Pass 38" },
      { id: "summerking", name: "☀️ King of Summer", price: 0, secret: true, lockText: "Summer Solstice Pass 50" },
      { id: "ah-leafjumper", name: "🍂 Leaf Jumper", price: 0, secret: true, lockText: "Autumn Harvest Pass 8" },
      { id: "ah-maizemaster", name: "🌽 Maize Master", price: 0, secret: true, lockText: "Autumn Harvest Pass 20" },
      { id: "ah-broombuster", name: "🧹 Broom Buster", price: 0, secret: true, lockText: "Autumn Harvest Pass 38" },
      { id: "harvestking", name: "🌾 King of the Harvest", price: 0, secret: true, lockText: "Autumn Harvest Pass 50" },
      // 🏅 Earned in the games (ArcadeShop.earnTitle) — the ones marked "🤫 Secret" have a secret way to get them.
      { id: "ma-centurion", name: "💯 Centurion", price: 0, secret: true, lockText: "Monster Attack!: 100 kills in one game" },
      { id: "ma-chicken", name: "🐔 Pause Chicken", price: 0, secret: true, lockText: "🤫 Secret (Monster Attack!)" },
      { id: "rb-rebuilder", name: "🏗️ Master Rebuilder", price: 0, secret: true, lockText: "REBUILD: win 10 levels" },
      { id: "rb-speedrun", name: "⏱️ Speedrunner", price: 0, secret: true, lockText: "🤫 Secret (REBUILD)" },
      { id: "bs-untouchable", name: "🛡️ Untouchable", price: 0, secret: true, lockText: "Buckshot Roulette: win without losing a life" },
      { id: "bs-gambler", name: "🎰 Gambler", price: 0, secret: true, lockText: "🤫 Secret (Buckshot Roulette)" },
      { id: "tr-champ", name: "🏁 Track Champion", price: 0, secret: true, lockText: "Track Run: win 10 races" },
      { id: "tr-sixes", name: "🎲 Lucky Sixes", price: 0, secret: true, lockText: "🤫 Secret (Track Run)" },
      { id: "le-bookworm", name: "📚 Bookworm", price: 0, secret: true, lockText: "Learn English: 50 right answers" },
      { id: "le-perfect", name: "🔤 Perfect Speller", price: 0, secret: true, lockText: "🤫 Secret (Learn English)" },
      { id: "ic-secrets", name: "🏝️ Island Secret Keeper", price: 0, secret: true, lockText: "🤫 Secret (Island Clash)" },
      { id: "sb-summoner", name: "🐣 Summoner", price: 0, secret: true, lockText: "Summoner Battles: hatch 10 eggs" },
      { id: "sb-mythic", name: "🌈 Mythic Finder", price: 0, secret: true, lockText: "🤫 Secret (Summoner Battles)" },
      { id: "sb-champion", name: "🏆 Summon Champion", price: 0, secret: true, lockText: "Summoner Battles: beat all 30 stages" },
      { id: "builder", name: "🏗️ Builder", price: 0, secret: true, lockText: "A secret on REBUILD's very last level… something big, next to a shop" },
      { id: "mystery-solver", name: "🔍 Mystery Solver", price: 0, secret: true, lockText: "Buckshot Roulette: there's a window right next to the dealer…" },
      { id: "mech-shooter", name: "🤖 Mechanical Shooter", price: 0, secret: true, lockText: "Buckshot Roulette: what is the dealer, really?" },
      { id: "bot-hunter", name: "🕵️ Bot Hunter", price: 0, secret: true, lockText: "Robert's mission: find every hidden bot in every game" },
      { id: "bot-king", name: "👑 King of the Bots", price: 0, secret: true, lockText: "After the bot hunt: beat the 🤖 Bot Invasion in all 4 games" },
      { id: "cannon-fodder", name: "💥 Cannon Fodder", price: 0, secret: true, lockText: "Lose a 🤖 Bot Invasion battle" },
      { id: "ma-hater", name: "💔 Hater", price: 0, secret: true, lockText: "Monster Attack!: a drop from 👼 Cupid (35%)" },
      { id: "ma-bunnyhopper", name: "🐇 Bunny Hopper", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🐰 Blossom the Bunny (35%)" },
      { id: "ma-sunkissed", name: "😎 Sun-Kissed", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🐲 Sunbeam the Dragon (35%)" },
      { id: "ma-bewitched", name: "🔮 Bewitched", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🧙‍♀️ Harvest the Witch (35%)" },
      { id: "ma-dimensional", name: "🌀 Dimensional Opener", price: 0, secret: true, lockText: "Monster Attack!: beat a 🌀 DOUBLE BOSS wave (10% of boss waves bring two bosses)" },
      { id: "ma-kingfans", name: "👑 King of Fans", price: 0, secret: true, lockText: "Monster Attack!: a drop from 😍 the Fan Club (60%)" },
      // 🌌 the Galactic update (Monster Attack!) and the Hero Skin badges
      { id: "ma-explorer", name: "🌌 Galactic Explorer", price: 0, secret: true, lockText: "Monster Attack!: beat the 🌌 Galactic Core" },
      { id: "ma-stormsurvivor", name: "🌩️ Galactic Survivor", price: 0, secret: true, lockText: "Monster Attack!: survive a 🌩️ Galactic Storm" },
      { id: "ma-commander", name: "🎖️ Galactic Commander", price: 0, secret: true, lockText: "Monster Attack!: win the 🚀 Galactic Commander challenge" },
      { id: "ic-cosmic", name: "🌠 Cosmic Warrior", price: 0, secret: true, lockText: "Island Clash: finish the 🌠 Cosmic Warrior challenges" },
      { id: "tr-quester", name: "📜 Road Master", price: 0, secret: true, lockText: "Track Run: finish all 5 steps of the 📜 quest line" },
      { id: "tr-friend", name: "🍬 Friend of the King", price: 0, secret: true, lockText: "🤫 Secret (Track Run): the Candy King doesn't have to be beaten" },
      { id: "sk-collector", name: "🖍️ Sketch Collector", price: 0, secret: true, lockText: "Sketch Strike: collect every sticker in the 📜 Sticker Quest" },
      { id: "ma-muscle", name: "💪 Master of Muscle", price: 0, secret: true, lockText: "Monster Attack!: a drop from 💪 Muscle Man (30%)" },
      { id: "never-give-up", name: "💪 Never Give Up", price: 0, secret: true, lockText: "🤫 Secret (Nullp)" },
    ],
  };

  // "rainbow" as a color means the game cycles through every color.
  const GUN_SKINS = [
    // name, price, bullet, glow, trail
    ["Gold Rush", 2, "#ffd24a", "#fff3b0", "#ffae00"],
    ["Ice Shard", 2, "#9ae6ff", "#e0f8ff", "#3fb8ff"],
    ["Toxic", 3, "#7dff4a", "#d4ffb8", "#2e9e1a"],
    ["Inferno", 3, "#ff5a1f", "#ffc36b", "#b31200"],
    ["Plasma", 4, "#b36bff", "#e6c8ff", "#6a1fd6"],
    ["Ruby", 4, "#ff2d55", "#ff9fb2", "#a3002a"],
    ["Emerald", 4, "#19e68c", "#a8ffd9", "#0a8a52"],
    ["Ocean Wave", 5, "#1fa2ff", "#9fd8ff", "#0a4f9e"],
    ["Bubblegum", 5, "#ff7ad9", "#ffd1f1", "#d63fae"],
    ["Shadow", 6, "#3a3a4a", "#8a8aa0", "#111118"],
    ["Lightning", 6, "#fff64a", "#ffffff", "#4ae3ff"],
    ["Lava Core", 7, "#ff3b00", "#ffd000", "#5a0a00"],
    ["Frostbite", 7, "#d9f6ff", "#ffffff", "#7ab8ff"],
    ["Venom", 8, "#b6ff00", "#eaff9e", "#4a0080"],
    ["Cyber", 9, "#00ffd5", "#b8fff4", "#ff00aa"],
    ["Midnight", 10, "#4a5aff", "#b8c0ff", "#0a0a3a"],
    ["Sunset", 12, "#ff8a3d", "#ffd1a8", "#c2344f"],
    ["Diamond", 15, "#e8fbff", "#ffffff", "#9ae6ff"],
    ["Galaxy", 20, "#8a5aff", "#ff8ad8", "#1a0a4a"],
    ["Rainbow", 30, "rainbow"],
  ];
  const ABILITY_SKINS = [
    // name, price, primary, secondary
    ["Holy Light", 2, "#fff3b0", "#ffd24a"],
    ["Frost Aura", 2, "#9ae6ff", "#ffffff"],
    ["Poison Cloud", 3, "#7dff4a", "#2e9e1a"],
    ["Hellfire", 3, "#ff5a1f", "#ffd000"],
    ["Arcane", 4, "#b36bff", "#4ae3ff"],
    ["Blood Moon", 4, "#c2002f", "#ff6b6b"],
    ["Nature", 4, "#3ecf5a", "#c9ff7a"],
    ["Tidal", 5, "#1fa2ff", "#7af0ff"],
    ["Fairy", 5, "#ff8ad8", "#fff3b0"],
    ["Void", 6, "#2a1a4a", "#b36bff"],
    ["Storm", 6, "#fff64a", "#4ae3ff"],
    ["Magma", 7, "#ff3b00", "#5a0a00"],
    ["Crystal", 7, "#d9f6ff", "#b8a0ff"],
    ["Toxic Neon", 8, "#b6ff00", "#ff00aa"],
    ["Hologram", 9, "#00ffd5", "#ff00aa"],
    ["Starlight", 10, "#ffffff", "#4a5aff"],
    ["Phoenix", 12, "#ff8a3d", "#ffe066"],
    ["Ghost", 15, "#e8e8ff", "#8a8aa0"],
    ["Cosmic", 20, "#8a5aff", "#ff8ad8"],
    ["Rainbow", 30, "rainbow"],
  ];
  const BG_SKINS = [
    // name, price, sky, fog, ground, light
    ["Sunny Day", 2, "#7ec8ff", "#bfe3ff", "#5a9e3a", "#fff6e0"],
    ["Sunset", 2, "#ff9a5a", "#ffb88a", "#6a4a2a", "#ffd0a0"],
    ["Night", 3, "#0a1030", "#10183a", "#1a2a1a", "#7a8aff"],
    ["Blood Moon", 3, "#3a0508", "#5a0a10", "#2a0a0a", "#ff4a4a"],
    ["Snowland", 4, "#dfefff", "#ffffff", "#f4f8ff", "#e0f0ff"],
    ["Desert Heat", 4, "#ffd89a", "#ffe8c0", "#d9a860", "#fff0c0"],
    ["Toxic Swamp", 5, "#3a5a1a", "#4a7a2a", "#2a3a10", "#b6ff00"],
    ["Deep Ocean", 5, "#0a3a6a", "#0f4d8a", "#0a2a4a", "#4ae3ff"],
    ["Candyland", 6, "#ffc8f0", "#ffe0f6", "#ff9ad8", "#fff0fa"],
    ["Volcano", 6, "#3a0a00", "#6a1a05", "#2a1a1a", "#ff6a1f"],
    ["Neon City", 7, "#0a0020", "#200a40", "#10101a", "#ff00aa"],
    ["Haunted", 7, "#1a1a2a", "#3a3a4a", "#1a1a14", "#9ae6ff"],
    ["Jungle", 8, "#2a6a3a", "#4a8a5a", "#1a4a1a", "#d9ffb0"],
    ["Frozen Cave", 8, "#1a3a5a", "#3a6a8a", "#bfe0ff", "#9ae6ff"],
    ["Golden Hour", 10, "#ffb84a", "#ffd08a", "#8a6a2a", "#ffe066"],
    ["Alien Planet", 12, "#3a0a5a", "#6a2a8a", "#1a4a3a", "#7dff4a"],
    ["Cyber Grid", 12, "#001a1a", "#003a3a", "#001010", "#00ffd5"],
    ["Storm", 15, "#2a2f3a", "#4a4f5a", "#2a3020", "#c8d0ff"],
    ["Outer Space", 20, "#000008", "#05051a", "#1a1a2a", "#b8a0ff"],
    ["Heaven", 30, "#fffaf0", "#ffffff", "#fff3d0", "#ffe066"],
  ];
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const RAINBOW = "linear-gradient(90deg,#ff2d55,#ffd24a,#7dff4a,#4ae3ff,#b36bff,#ff2d55)";

  SHOP["Gun Skins"] = [
    { id: "gun-none", name: "Normal", price: 0 },
    { id: "gun-classic-blue", name: "Classic Blue", price: 0, skin: { rainbow: false, bullet: "#5aa9ff", glow: "#d6e9ff", trail: "#2a6fd6" } },
    ...GUN_SKINS.map(([name, price, bullet, glow, trail]) => ({
      id: "gun-" + slug(name), name, price,
      skin: bullet === "rainbow" ? { rainbow: true, bullet: "#ff2d55", glow: "#ffffff", trail: "#4ae3ff" } : { rainbow: false, bullet, glow, trail },
    })),
    // 🎃 Halloween Pass tier 22: orange shots with a purple trail.
    { id: "gun-jack-o-lantern", name: "Jack-o'-Lantern", price: 0, secret: true, lockText: "Halloween Pass 22",
      skin: { rainbow: false, bullet: "#ff7f00", glow: "#ffd8a8", trail: "#7b2fbe" } },
    // 🎄 Christmas Pass tier 22: red-and-white shots with a green trail.
    { id: "gun-candy-cane", name: "Candy Cane", price: 0, secret: true, lockText: "Christmas Pass 22",
      skin: { rainbow: false, bullet: "#ff3b3b", glow: "#ffffff", trail: "#2ecc71" } },
    // 💘 Valentine's Pass tier 22: pink shots with a red trail.
    { id: "gun-love-arrow", name: "Love Arrow", price: 0, secret: true, lockText: "Valentine's Pass 22",
      skin: { rainbow: false, bullet: "#ff4d8d", glow: "#ffd6e7", trail: "#c2185b" } },
    // 🌸 ☀️ 🍂 The seasonal passes, tier 22 — and a gun skin dropped by each season's boss (40%).
    { id: "gun-petal-storm", name: "Petal Storm", price: 0, secret: true, lockText: "Spring Fling Pass 22",
      skin: { rainbow: false, bullet: "#ff9ecb", glow: "#fff0f7", trail: "#7bd66b" } },
    { id: "gun-sun-ray", name: "Sun Ray", price: 0, secret: true, lockText: "Summer Solstice Pass 22",
      skin: { rainbow: false, bullet: "#ffd23a", glow: "#fff6c8", trail: "#ff7a1a" } },
    { id: "gun-autumn-leaf", name: "Autumn Leaf", price: 0, secret: true, lockText: "Autumn Harvest Pass 22",
      skin: { rainbow: false, bullet: "#e67e22", glow: "#ffe0b0", trail: "#a93226" } },
    { id: "gun-carrot", name: "Carrot", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🐰 Blossom the Bunny (40%)",
      skin: { rainbow: false, bullet: "#ff8c1a", glow: "#ffe0b8", trail: "#3fae49" } },
    { id: "gun-dragonfire", name: "Dragonfire", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🐲 Sunbeam the Dragon (40%)",
      skin: { rainbow: false, bullet: "#ff5a1f", glow: "#ffe45e", trail: "#ffb300" } },
    { id: "gun-witch-brew", name: "Witch's Brew", price: 0, secret: true, lockText: "Monster Attack!: a drop from 🧙‍♀️ Harvest the Witch (40%)",
      skin: { rainbow: false, bullet: "#7dff4a", glow: "#e3ffd1", trail: "#8e44ad" } },
    // 👼 Monster Attack!: Cupid drops it (40%) — soft pink hearts with a lilac trail.
    { id: "gun-cute", name: "Cute", price: 0, secret: true, lockText: "Monster Attack!: a drop from 👼 Cupid (40%)",
      skin: { rainbow: false, bullet: "#ff9ad5", glow: "#fff0f8", trail: "#c56cf0" } },
    // Secret: its shots flick through 5 code colours (see the skin cycler below).
    { id: "gun-codebreaker", name: "Code Breaker", price: 0, secret: true, cycleMs: 900,
      skin: { rainbow: false, bullet: "#00ff88", glow: "#d4ffe8", trail: "#00a85a" },
      cycle: [
        { bullet: "#00ff88", glow: "#d4ffe8", trail: "#00a85a" },
        { bullet: "#ffd24a", glow: "#fff3b0", trail: "#c98a00" },
        { bullet: "#ff2d55", glow: "#ffc2cf", trail: "#a3002a" },
        { bullet: "#4ae3ff", glow: "#d6f8ff", trail: "#0a7fa8" },
        { bullet: "#b36bff", glow: "#ead6ff", trail: "#6a1fd6" },
      ] },
    // 👑 King of the Bots (win the 🤖 Bot Invasion in all 4 games): electric robot-laser shots.
    { id: "gun-bot-laser", name: "🤖 Bot Laser", price: 0, secret: true, lockText: "👑 King of the Bots",
      skin: { rainbow: false, bullet: "#ff2d2d", glow: "#9ae6ff", trail: "#0a84ff" } },
  ];
  SHOP["Ability Skins"] = [
    { id: "ab-none", name: "Normal", price: 0 },
    { id: "ab-spark", name: "Spark", price: 0, skin: { rainbow: false, primary: "#fff1a8", secondary: "#ff9f43" } },
    ...ABILITY_SKINS.map(([name, price, primary, secondary]) => ({
      id: "ab-" + slug(name), name, price,
      skin: primary === "rainbow" ? { rainbow: true, primary: "#ff2d55", secondary: "#4ae3ff" } : { rainbow: false, primary, secondary },
    })),
    { id: "ab-agent", name: "Secret Agent", price: 0, secret: true, skin: { rainbow: false, primary: "#ffd24a", secondary: "#7a3cff" } },
  ];
  SHOP["Backgrounds"] = [
    { id: "bg-none", name: "Normal", price: 0 },
    { id: "bg-clear-sky", name: "Clear Sky", price: 0, skin: { sky: "#8fd3ff", fog: "#cfeeff", ground: "#6b8f4e", light: "#fffbe8" } },
    ...BG_SKINS.map(([name, price, sky, fog, ground, light]) => ({
      id: "bg-" + slug(name), name, price, skin: { sky, fog, ground, light },
    })),
    // Secret: every background, one after another.
    // 🎃 Halloween Pass rewards — tiers 12, 28 and 50 (the best: a huge orange moon over a dark field).
    { id: "bg-haunted-night", name: "Haunted Night", price: 0, secret: true, lockText: "Halloween Pass 12",
      skin: { sky: "#2a0f4a", fog: "#3a1a5a", ground: "#1a1424", light: "#b38cff" } },
    { id: "bg-graveyard-fog", name: "Graveyard Fog", price: 0, secret: true, lockText: "Halloween Pass 28",
      skin: { sky: "#1e2a24", fog: "#4f6a58", ground: "#232b22", light: "#9effc2" } },
    { id: "bg-pumpkin-moon", name: "Pumpkin Moon", price: 0, secret: true, lockText: "Halloween Pass 50",
      skin: { sky: "#ff7a1a", fog: "#5a1a6a", ground: "#140a14", light: "#ffb347" } },
    // 🎄 Christmas Pass rewards — tiers 12, 28 and 50 (the best: a warm Christmas Eve with snow).
    { id: "bg-snowy-night", name: "Snowy Night", price: 0, secret: true, lockText: "Christmas Pass 12",
      skin: { sky: "#1b2a4a", fog: "#c9d8f0", ground: "#eef4ff", light: "#b8d4ff" } },
    { id: "bg-northern-lights", name: "Northern Lights", price: 0, secret: true, lockText: "Christmas Pass 28",
      skin: { sky: "#0b2a3a", fog: "#1f8a70", ground: "#dfeef5", light: "#7dffcf" } },
    { id: "bg-christmas-eve", name: "Christmas Eve", price: 0, secret: true, lockText: "Christmas Pass 50",
      skin: { sky: "#2a0f1e", fog: "#c0392b", ground: "#f5fbff", light: "#ffd27a" } },
    // 💘 Valentine's Pass rewards — tiers 12, 28 and 50 (the best: a starry pink night).
    { id: "bg-pink-sunset", name: "Pink Sunset", price: 0, secret: true, lockText: "Valentine's Pass 12",
      skin: { sky: "#ff8fb8", fog: "#ffc2d9", ground: "#5a2140", light: "#ffd1e3" } },
    { id: "bg-rose-garden", name: "Rose Garden", price: 0, secret: true, lockText: "Valentine's Pass 28",
      skin: { sky: "#3a1028", fog: "#d6336c", ground: "#1f3a1f", light: "#ff8fab" } },
    { id: "bg-valentine-night", name: "Valentine's Night", price: 0, secret: true, lockText: "Valentine's Pass 50",
      skin: { sky: "#2a0a24", fog: "#ff4d8d", ground: "#3a0f2e", light: "#ffb3d1" } },
    // 🌸 ☀️ 🍂 The seasonal passes — tiers 12, 28 and 50.
    { id: "bg-cherry-morning", name: "Cherry Morning", price: 0, secret: true, lockText: "Spring Fling Pass 12",
      skin: { sky: "#ffd6ea", fog: "#fff0f7", ground: "#7cc46a", light: "#fff3d6" } },
    { id: "bg-tulip-field", name: "Tulip Field", price: 0, secret: true, lockText: "Spring Fling Pass 28",
      skin: { sky: "#8fd3ff", fog: "#c9f2c7", ground: "#4caf50", light: "#ffe9f3" } },
    { id: "bg-spring-dream", name: "Spring Dream", price: 0, secret: true, lockText: "Spring Fling Pass 50",
      skin: { sky: "#b79cff", fog: "#ff9ecb", ground: "#3f8f4a", light: "#fff1b8" } },
    { id: "bg-beach-day", name: "Beach Day", price: 0, secret: true, lockText: "Summer Solstice Pass 12",
      skin: { sky: "#5cc8ff", fog: "#bfeeff", ground: "#f3dc9b", light: "#fff6d6" } },
    { id: "bg-ocean-sunset", name: "Ocean Sunset", price: 0, secret: true, lockText: "Summer Solstice Pass 28",
      skin: { sky: "#ff7e5f", fog: "#feb47b", ground: "#1f6f8b", light: "#ffd9a0" } },
    { id: "bg-midsummer-night", name: "Midsummer Night", price: 0, secret: true, lockText: "Summer Solstice Pass 50",
      skin: { sky: "#14234f", fog: "#ff9f43", ground: "#2b5d52", light: "#ffe45e" } },
    { id: "bg-golden-field", name: "Golden Field", price: 0, secret: true, lockText: "Autumn Harvest Pass 12",
      skin: { sky: "#ffcf7a", fog: "#ffe3b0", ground: "#b8862b", light: "#fff0cc" } },
    { id: "bg-maple-forest", name: "Maple Forest", price: 0, secret: true, lockText: "Autumn Harvest Pass 28",
      skin: { sky: "#d35400", fog: "#e59866", ground: "#6e3b16", light: "#ffc27a" } },
    { id: "bg-harvest-moon", name: "Harvest Moon", price: 0, secret: true, lockText: "Autumn Harvest Pass 50",
      skin: { sky: "#1c1430", fog: "#b9561d", ground: "#3a2412", light: "#ffb454" } },
    // 👑 King of the Bots: the robots' factory — steel sky, red warning lights.
    { id: "bg-bot-factory", name: "🤖 Bot Factory", price: 0, secret: true, lockText: "👑 King of the Bots",
      skin: { sky: "#1c232b", fog: "#3d4a57", ground: "#2b3036", light: "#ff4d4d" } },
    { id: "bg-everything", name: "Every Background", price: 0, secret: true, cycleMs: 8000,
      skin: { sky: BG_SKINS[0][2], fog: BG_SKINS[0][3], ground: BG_SKINS[0][4], light: BG_SKINS[0][5] },
      cycle: BG_SKINS.map(([, , sky, fog, ground, light]) => ({ sky, fog, ground, light })) },
  ];

  // 🦸 HERO SKINS: armour for YOU, made for one game each. The first three are never sold: each is won inside its own game
  // (earnHero). Ocean, Candy and Robot can be bought here OR dropped by that game's boss (bossDrop). Every game has its own
  // on/off (equipped["hero-<game>"]), so one skin per game can be worn, in all the games at once.
  const HERO_TAB = "Hero Skins";
  SHOP[HERO_TAB] = [
    { id: "hero-ocean", name: "Ocean Guardian", price: 15, game: "island", gameName: "Island Clash", emoji: "🔱",
      orWin: "a drop from the event boss island or 👑 the Star King", look: "linear-gradient(160deg,#b8fff0,#1fc7c1 35%,#0b6fa8 70%,#062a55)", edge: "#7df9e9" },
    { id: "hero-candy", name: "Candy Racer", price: 10, game: "track", gameName: "Track Run", emoji: "🍭",
      orWin: "a drop from 🤴 the Candy King (Boss Race)", look: "repeating-linear-gradient(45deg,#ff5fa8 0 10px,#fff0f7 10px 20px)", edge: "#ff9ad5" },
    { id: "hero-robot", name: "Robot Squad", price: 15, game: "rebuild", gameName: "REBUILD", emoji: "🤖",
      orWin: "a drop from 🦾 the Iron Giant (Boss Fight)", look: "linear-gradient(135deg,#eef3f8,#93a4b5 45%,#4a5866 75%,#27313b)", edge: "#4ae3ff" },
    { id: "hero-commander", name: "Galactic Commander", price: 0, secret: true, game: "monster-city", gameName: "Monster Attack!", emoji: "🧑‍🚀",
      look: "linear-gradient(135deg,#f4f8ff,#aebfd4 38%,#2f7df6 72%,#0b2f7a)", edge: "#ffd24a" },
    { id: "hero-retro", name: "Retro Revival", price: 0, secret: true, game: "sketch", gameName: "Sketch Strike", emoji: "👾",
      look: "repeating-linear-gradient(90deg,#39ff14 0 14px,#ff2bd6 14px 28px,#19b5ff 28px 42px)", edge: "#39ff14" },
    { id: "hero-cosmic", name: "Cosmic Warrior", price: 0, secret: true, game: "island", gameName: "Island Clash", emoji: "🌠",
      look: "radial-gradient(circle,#c9a6ff 0 10%,#5b2bbf 42%,#141a52 80%)", edge: "#b388ff" },
  ];
  const slotFor = (cat, id) => { const it = cat === HERO_TAB && SHOP[HERO_TAB].find((i) => i.id === id); return it ? "hero-" + it.game : SLOT[cat]; };
  const SLOT = { Themes: "theme", Avatars: "avatar", Titles: "title", "Gun Skins": "gun", "Ability Skins": "ability", Backgrounds: "bg" };
  const SKIN_TABS = ["Gun Skins", "Ability Skins", "Backgrounds"];

  // ---------------------------------------------------------------- abilities
  // Small passive boosts, levels 1-5, bought with play coins. Every game has its OWN set
  // (own names, own levels). A game reads one with ArcadeShop.abilityValue(key), where key is
  // the short name below ("tough", "power"...) and the game is the one passed to setGame().
  // value = level × step; "{v}" in the text is replaced by it.
  const ABILITY_TAB = "⚡ Abilities";
  const ABILITY_MAX = 5;
  // 2, 4, 6, 8, 10 coins per level — Monster Attack!'s abilities cost 3× (6, 12, 18, 24, 30).
  const PRICE_MULT = { "monster-city": 3 };
  const abilityCost = (level, game) => bump((level + 1) * 2 * (PRICE_MULT[game] || 1));
  const GAME_NAMES = { "monster-city": "👾 Monster Attack!", buckshot: "🔫 Buckshot Roulette", rebuild: "🧟 REBUILD", island: "🏝️ Island Clash", summon: "🐾 Summoner Battles", sketch: "✏️ Sketch Strike" };
  const ABILITIES = [
    // Monster Attack!
    { game: "monster-city", key: "tough",  emoji: "🛡️", name: "Monster Hide",   step: 10, text: "+{v}% max HP" },
    { game: "monster-city", key: "power",  emoji: "💥", name: "Heavy Hitter",   step: 8,  text: "+{v}% damage" },
    { game: "monster-city", key: "swift",  emoji: "👟", name: "Sprinter",       step: 5,  text: "+{v}% move speed" },
    { game: "monster-city", key: "reload", emoji: "🔫", name: "Fast Trigger",   step: 6,  text: "+{v}% fire rate" },
    { game: "monster-city", key: "greed",  emoji: "🍖", name: "Flesh Hunter",   step: 10, text: "+{v}% rotten flesh from kills" },
    { game: "monster-city", key: "regen",  emoji: "💚", name: "Mutant Healing", step: 1,  text: "heal {v}% of max HP every 2 seconds" },
    // 🔮 A one-level spell (single): once a run, HOLD K for 1 second — every monster on the map is wiped
    // out, bosses too… and so are you (no revive). Monster Attack! reads it as _AB.forbidden.
    { game: "monster-city", key: "forbidden", emoji: "🔮", name: "Forbidden Spell", single: true, cost: 30, step: 1,
      text: "Destroy" },   // its whole description, on purpose
    // Buckshot Roulette
    { game: "buckshot", key: "tough",   emoji: "🍀", name: "Lucky Charge", step: 15, text: "{v}% chance of a bonus charge each round" },
    { game: "buckshot", key: "power",   emoji: "🔥", name: "Hot Shell",    step: 10, text: "{v}% chance a live shot on the dealer does +1 damage" },
    { game: "buckshot", key: "regen",   emoji: "🩹", name: "Second Wind",  step: 10, text: "{v}% chance to heal 1 when you shoot yourself with a blank" },
    { game: "buckshot", key: "insight", emoji: "👁️", name: "Sharp Eyes",   step: 8,  text: "{v}% chance to see the shell at the start of your turn" },
    // REBUILD
    { game: "rebuild", key: "tough",  emoji: "🧱", name: "Reinforced Walls", step: 10, text: "+{v}% base HP" },
    { game: "rebuild", key: "power",  emoji: "⚔️", name: "Sharp Words",      step: 8,  text: "+{v}% unit damage" },
    { game: "rebuild", key: "swift",  emoji: "⚡", name: "Quick Hands",      step: 6,  text: "+{v}% unit attack speed" },
    { game: "rebuild", key: "energy", emoji: "💎", name: "Head Start",       step: 5,  text: "+{v} Energy at the start of each battle" },
    { game: "rebuild", key: "greed",  emoji: "🔷", name: "Shard Finder",     step: 10, text: "+{v}% Core Shards from levels" },
    { game: "rebuild", key: "regen",  emoji: "🔧", name: "Auto-Repair",      step: 1,  text: "base repairs {v} HP every 2 seconds" },
    // Island Clash: one for each battle mini ability. Learned (level 1+) and switched on in the ⚡ bar, it
    // unlocks that mini ability at any Town Hall level, and each level makes it 10% stronger.
    { game: "island", key: "lightning", emoji: "⚡", name: "Lightning",  step: 10, text: "unlocked at any Town Hall · +{v}% damage" },
    { game: "island", key: "heal",      emoji: "💚", name: "Heal",       step: 10, text: "unlocked at any Town Hall · heals +{v}%" },
    { game: "island", key: "rage",      emoji: "🔥", name: "Rage",       step: 10, text: "unlocked at any Town Hall · lasts +{v}%" },
    { game: "island", key: "freeze",    emoji: "❄️", name: "Freeze",     step: 10, text: "unlocked at any Town Hall · lasts +{v}%" },
    { game: "island", key: "barricade", emoji: "🧱", name: "Barricade",  step: 10, text: "unlocked at any Town Hall · blocks +{v}% more hits" },
    { game: "island", key: "agent",     emoji: "🕵️", name: "Agent",      step: 10, text: "unlocked at any Town Hall · sabotage and bomb +{v}%" },
    // Summoner Battles (campaign, boss, Survival and event fights — not PvP or online, to keep those fair)
    { game: "summon", key: "tough",  emoji: "🏰", name: "Strong Castle", step: 10, text: "+{v}% base HP" },
    { game: "summon", key: "power",  emoji: "💥", name: "Fierce Pets",   step: 8,  text: "+{v}% pet damage" },
    { game: "summon", key: "swift",  emoji: "⚡", name: "Quick Energy",  step: 6,  text: "⚡ fills +{v}% faster" },
    { game: "summon", key: "energy", emoji: "💎", name: "Head Start",    step: 1,  text: "+{v} ⚡ at the start of each battle" },
    { game: "summon", key: "greed",  emoji: "🪙", name: "Coin Finder",   step: 10, text: "+{v}% coins from battles" },
    { game: "summon", key: "spell",  emoji: "✨", name: "Spell Master",  step: 8,  text: "spells recharge +{v}% faster" },
    // ✏️ Sketch Strike: one for each battle mini ability (keys 1–4), like Island Clash, plus recharge and coins.
    // Sketch Strike reads them with abilityValue(key, "sketch") when a mini ability is used.
    { game: "sketch", key: "bomb",   emoji: "💣", name: "Bigger Bombs",   step: 10, text: "💣 Ink Bomb: +{v}% damage and blast size" },
    { game: "sketch", key: "shield", emoji: "🫧", name: "Strong Bubble",  step: 10, text: "🫧 Bubble Shield lasts +{v}%" },
    { game: "sketch", key: "freeze", emoji: "🧊", name: "Deep Freeze",    step: 10, text: "🧊 Freeze lasts +{v}%" },
    { game: "sketch", key: "heal",   emoji: "🩹", name: "Better Fix",     step: 10, text: "🩹 Quick Fix heals +{v}%" },
    { game: "sketch", key: "swift",  emoji: "⏱️", name: "Fast Recharge",  step: 6,  text: "mini abilities recharge +{v}% faster" },
    { game: "sketch", key: "greed",  emoji: "🪙", name: "Coin Finder",    step: 10, text: "+{v}% 🪙 coins from monsters" },
    // Secret agent abilities — one per game, from the all-codes reward. They add to several
    // of the game's normal effects at once (bonus), so no game needed new code for them.
    { game: "monster-city", key: "agent", emoji: "🕵️", name: "Agent Mode", secret: true, step: 0,
      bonus: { tough: 15, power: 15, swift: 10, reload: 10 }, text: "+15% max HP, +15% damage, +10% speed, +10% fire rate" },
    { game: "buckshot", key: "agent", emoji: "🕵️", name: "Agent's Luck", secret: true, step: 0,
      bonus: { insight: 25, tough: 25, power: 15 }, text: "25% see the shell, 25% bonus charge, 15% hot shell" },
    { game: "rebuild", key: "agent", emoji: "🕵️", name: "Agent Protocol", secret: true, step: 0,
      bonus: { energy: 20, power: 15, greed: 25 }, text: "+20 Energy, +15% unit damage, +25% Core Shards" },
    { game: "summon", key: "agent", emoji: "🕵️", name: "Agent Summoner", secret: true, step: 0,
      bonus: { power: 15, tough: 15, greed: 25 }, text: "+15% pet damage, +15% base HP, +25% coins" },
  ].map((a) => ({ ...a, id: `${a.game}:${a.key}` }));
  let currentGame = null; // set by setGame(); limits the Abilities tab to this game's set

  const abilityLevel = (id, save = load()) => Math.max(0, Math.min(ABILITY_MAX, (save.abilities || {})[id] | 0));
  const abilityMax = (a) => (a.secret || a.single ? 1 : ABILITY_MAX);
  // Only the abilities switched on in the ⚡ bar count — up to ACTIVE_SLOTS per game.
  const ACTIVE_SLOTS = 3;
  function activeIds(game, save = load()) {
    const list = (save.active || {})[game];
    if (Array.isArray(list)) return list.filter((id) => abilityLevel(id, save) > 0).slice(0, ACTIVE_SLOTS);
    // Never chosen yet: the first learned ones are on.
    return ABILITIES.filter((a) => a.game === game && abilityLevel(a.id, save) > 0).slice(0, ACTIVE_SLOTS).map((a) => a.id);
  }
  // Sum of every switched-on ability that gives `key` (its own level × step, plus secret bonuses).
  // Admin Panel → 🚀 Super Mode: a big boost to every effect, in every game.
  const SUPER_BONUS = { tough: 50, power: 50, swift: 20, reload: 30, greed: 50, regen: 3, insight: 50, energy: 50 };
  // Where a key means something else in one game. Buckshot's regen is a % chance, not HP healed.
  const SUPER_BONUS_GAME = { buckshot: { regen: 50 } };
  function abilityValue(key, game = currentGame, save = load()) {
    const on = activeIds(game, save);
    const superOn = save.admin && save.admin.super;
    let v = superOn ? ((SUPER_BONUS_GAME[game] || {})[key] ?? SUPER_BONUS[key] ?? 0) : 0;
    for (const a of ABILITIES) {
      if (a.game !== game || !on.includes(a.id)) continue;
      if (a.key === key) v += abilityLevel(a.id, save) * a.step;
      if (a.bonus && a.bonus[key]) v += a.bonus[key];
    }
    return v;
  }
  const effectText = (a, level) => (a.secret ? a.text : a.text.replace("{v}", level * a.step));
  const find = (cat, id) => SHOP[cat].find((i) => i.id === id) || SHOP[cat][0];

  // How to get each item you cannot buy — shown on its card in the shop, so a locked item never
  // leaves you guessing. Halloween Pass items are worked out from their lockText.
  const ALL_CODES = "Find all 30 codes (type them in 🛒 Shop → 🎁 Codes). Finding every one gives the whole 🕵️ Secret Agent pack.";
  const OWNER_ONLY = "Only the arcade's Owner has this.";
  const ADMIN = "Finish the Hard, Medium and Easy quests to open the 🛠️ Admin Panel, then turn it on there. (The quests hide in the bottom-left corner of 🛒 Shop → 🎁 Codes.)";
  const MEDIUM = "Finish the Medium Quest: find the invisible secret near where you start in Monster Attack!'s 🔮 Astral Temple world.";
  const HOW_TO_GET = {
    "hero-commander": "In Monster Attack!, press 🚀 Galactic Commander on the start screen. Beat all 10 levels with 500,000 points or more.",
    "hero-retro": "In Sketch Strike, press 🕹️ Retro Contest. Draw your favourite classic arcade character and win 1st place.",
    "hero-cosmic": "In Island Clash, open 🛒 Shop → 🌠 Cosmic Warrior and win all 5 cosmic challenges.",
    "ma-explorer": "In Monster Attack!, beat the 🌌 Galactic Core: the last level of 🚀 Galactic Commander, and a rare boss on boss waves.",
    "ma-stormsurvivor": "In Monster Attack!, stay alive until a 🌩️ Galactic Storm ends. One always hits on level 5 of 🚀 Galactic Commander.",
    "ma-commander": "In Monster Attack!, win the 🚀 Galactic Commander challenge: 10 levels and 500,000 points.",
    "ic-cosmic": "In Island Clash, win all 5 challenges in 🛒 Shop → 🌠 Cosmic Warrior.",
    royal: OWNER_ONLY, royalcrown: OWNER_ONLY, owner: OWNER_ONLY,
    "bot-king": "Find all 7 hidden bots (Robert's mission in REBUILD), then beat the 🤖 Bot Invasion in Monster Attack!, REBUILD, Buckshot Roulette and Summoner Battles.",
    "gun-bot-laser": "👑 King of the Bots: beat the 🤖 Bot Invasion in all 4 games.", "bg-bot-factory": "👑 King of the Bots: beat the 🤖 Bot Invasion in all 4 games.",
    "cannon-fodder": "Lose a 🤖 Bot Invasion battle (after Robert's bot hunt).",
    "never-give-up": "Click Nullp (the button in the top-right corner of a game) 10 times fast to hear his secret… then do it all over again.",
    agent: ALL_CODES, "gun-codebreaker": ALL_CODES, "ab-agent": ALL_CODES, "bg-everything": ALL_CODES,
    oracle: MEDIUM, astral: MEDIUM, admin: ADMIN, vip: ADMIN,
    f2p: "Own every 🆓 FREE item in the shop — it unlocks by itself.",
    dedicated: "Play for 10 hours in the arcade (see 🏅 Milestones on the home page).",
    veteran: "Play for 24 hours in the arcade (see 🏅 Milestones on the home page).",
    revenge: "Get killed by the ☠️ Reaper boss in Monster Attack!, then beat the Reaper in your very next match.",
    champion: "Win Buckshot Roulette 10 times in a row, then wear the Shadow gun skin.",
    comeback: "Win a REBUILD battle after your base has dropped to 1 HP.",
    dimension: "In Buckshot Roulette (offline), shoot the snow globe on the shelf with a live shell.",
    achilles: "In Monster Attack!, get knocked out by ONE single hit while you are at full health.",
    typhonslayer: "In Monster Attack!, beat 🐍 Typhon, the Father of Monsters — a rare boss (5% of boss waves from wave 20).",
    cookieking: "In Monster Attack!'s 🎃 candy castle beat Biscuit the Cerberus — or at Christmas, in the ❄️ ice castle, Ginger the Cerberus (40% chance it drops).",
    rollmaster: "In Monster Attack!'s 🎃 candy castle beat Mr Roll — or at Christmas, in the ❄️ ice castle, Mr Candy Cane (50% chance it drops). Gives +3% candy.",
    candygrinder: "In Monster Attack!'s 🎃 candy castle beat Mr Blob — or at Christmas, in the ❄️ ice castle, Mr Figgy (30% chance it drops). Gives +10% candy.",
  };
  function howToGet(item) {
    if (HOW_TO_GET[item.id]) return HOW_TO_GET[item.id];
    const ev = /^(Halloween|Christmas|Valentine's|Spring Fling|Summer Solstice|Autumn Harvest) Pass (\d+)$/.exec(item.lockText || "");
    const sea = ev && Object.values(SEASONS).find((x) => x.name === ev[1]);
    if (sea) return `${sea.emoji} ${sea.name} Pass tier ${ev[2]}: collect ${sea.cur} during ${sea.name} (${sea.dates}) and claim it in Monster Attack! → ${sea.emoji} ${sea.name}.`;
    if (ev) return ev[1] === "Halloween"
      ? `🎃 Halloween Pass tier ${ev[2]}: collect candy during the Halloween event and claim it in Monster Attack! → 🎃 Halloween.`
      : ev[1] === "Christmas"
      ? `🎄 Christmas Pass tier ${ev[2]}: collect snowflakes during the Christmas event and claim it in Monster Attack! → 🎄 Christmas.`
      : `💘 Valentine's Pass tier ${ev[2]}: collect hearts during the Valentine's event (1–21 February) and claim it in Monster Attack! → 💘 Valentine's.`;
    return item.lockText ? `Unlock: ${item.lockText}.` : "A secret — keep exploring!";
  }

  // ---------------------------------------------------------------- custom avatar
  // The Pumpkin King avatar is built from parts the player picks (save.avatarCustom). Each part is a
  // list of [id, label, value]; the first of each is the default.
  const PUMPKIN_PARTS = {
    color: [["orange", "🟠 Orange", "#ff7a1a"], ["white", "⚪ Ghost White", "#ece6d6"], ["green", "🟢 Green", "#5fae3e"],
            ["purple", "🟣 Purple", "#8e44ad"], ["black", "⚫ Black", "#2b2b30"], ["gold", "🟡 Gold", "#f1c40f"],
            ["blue", "🔵 Blue", "#3b7dd8"], ["pink", "🩷 Pink", "#ff6bcb"]],
    glow:  [["candle", "🕯️ Candle", "#ffd23a"], ["toxic", "☢️ Toxic", "#7dff4a"], ["spooky", "🔮 Spooky", "#c77dff"],
            ["blood", "🩸 Red", "#ff3b3b"], ["ice", "❄️ Ice", "#5ee7ff"]],
    face:  [["happy", "😀 Happy"], ["scary", "😈 Scary"], ["silly", "🤪 Silly"], ["sleepy", "😴 Sleepy"], ["cool", "😎 Cool"]],
    hat:   [["none", "No hat"], ["witch", "🧙 Witch hat"], ["crown", "👑 Crown"], ["tophat", "🎩 Top hat"],
            ["horns", "😈 Horns"], ["halo", "😇 Halo"]],
    extra: [["none", "Nothing"], ["bat", "🦇 Bat"], ["spider", "🕷️ Spider"], ["candy", "🍬 Candy"], ["moon", "🌙 Moon"], ["ghost", "👻 Ghost"]],
  };
  function pumpkinLook(save) {
    const c = (save && save.avatarCustom) || {};
    const out = {};
    for (const k of Object.keys(PUMPKIN_PARTS)) out[k] = PUMPKIN_PARTS[k].some((p) => p[0] === c[k]) ? c[k] : PUMPKIN_PARTS[k][0][0];
    return out;
  }
  const _part = (k, id) => PUMPKIN_PARTS[k].find((p) => p[0] === id) || PUMPKIN_PARTS[k][0];
  function shade(hex, f) {   // darker (f<1) or lighter (f>1) version of a #rrggbb colour
    const n = parseInt(hex.slice(1), 16), ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("");
  }
  /** An <svg> of the pumpkin with these parts. */
  function pumpkinSVG(look) {
    const L = Object.assign(pumpkinLook(null), look || {});
    const body = _part("color", L.color)[2], dark = shade(body, 0.72), g = _part("glow", L.glow)[2];
    const faces = {
      happy:  `<path d="M33 48 l7 -10 l7 10 z M53 48 l7 -10 l7 10 z" fill="${g}"/><path d="M30 60 q20 18 40 0 l-5 2 l-3 5 l-4 -4 l-4 5 l-4 -5 l-4 4 l-3 -5 z" fill="${g}"/>`,
      scary:  `<path d="M31 41 l16 6 l-13 5 z M69 41 l-16 6 l13 5 z" fill="${g}"/><path d="M28 60 l7 4 l5 -6 l5 7 l5 -7 l5 7 l5 -7 l5 6 l7 -4 l-8 13 l-26 0 z" fill="${g}"/>`,
      silly:  `<circle cx="38" cy="45" r="7" fill="${g}"/><circle cx="62" cy="44" r="4.5" fill="${g}"/><path d="M34 60 q16 14 32 0 z" fill="${g}"/><path d="M52 64 q4 9 9 2 z" fill="#ff5a8a"/>`,
      sleepy: `<path d="M31 46 q7 6 14 0 M55 46 q7 6 14 0" stroke="${g}" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="65" rx="5" ry="4" fill="${g}"/><text x="70" y="34" font-size="11" fill="${g}" font-weight="900">z</text>`,
      cool:   `<rect x="27" y="39" width="46" height="11" rx="5" fill="#111"/><rect x="31" y="41" width="15" height="7" rx="3" fill="${g}" opacity=".55"/><rect x="54" y="41" width="15" height="7" rx="3" fill="${g}" opacity=".55"/><path d="M38 64 q12 6 24 -3" stroke="${g}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    };
    const hats = {
      none: `<path d="M48 22 q2 -9 8 -12" stroke="#4e7a1e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      witch: `<ellipse cx="50" cy="25" rx="30" ry="5" fill="#2a1a3a"/><path d="M36 24 l18 -24 l8 24 z" fill="#2a1a3a"/><rect x="38" y="19" width="22" height="4" fill="#8e44ad"/>`,
      crown: `<path d="M32 26 l0 -14 l9 8 l9 -12 l9 12 l9 -8 l0 14 z" fill="#f1c40f" stroke="#b7950b" stroke-width="1.5"/><circle cx="50" cy="16" r="2.5" fill="#e74c3c"/>`,
      tophat: `<rect x="34" y="5" width="32" height="19" rx="2" fill="#1d1d22"/><ellipse cx="50" cy="25" rx="24" ry="4" fill="#1d1d22"/><rect x="34" y="18" width="32" height="4" fill="#c0392b"/>`,
      horns: `<path d="M30 26 q-8 -10 -4 -20 q6 10 12 16 z M70 26 q8 -10 4 -20 q-6 10 -12 16 z" fill="#c0392b"/><path d="M48 22 q2 -9 8 -12" stroke="#4e7a1e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      halo: `<ellipse cx="50" cy="9" rx="17" ry="5" fill="none" stroke="#ffe066" stroke-width="3.5"/><path d="M48 22 q2 -9 8 -12" stroke="#4e7a1e" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    };
    const extras = { none: "", bat: "🦇", spider: "🕷️", candy: "🍬", moon: "🌙", ghost: "👻" };
    const ex = extras[L.extra] ? `<text x="78" y="30" font-size="20" text-anchor="middle">${extras[L.extra]}</text>` : "";
    return `<svg class="pumpkin-av" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pumpkin King avatar">`
      + `<ellipse cx="34" cy="58" rx="20" ry="30" fill="${dark}"/><ellipse cx="66" cy="58" rx="20" ry="30" fill="${dark}"/>`
      + `<ellipse cx="50" cy="58" rx="26" ry="32" fill="${body}"/><ellipse cx="42" cy="44" rx="6" ry="12" fill="#fff" opacity=".18"/>`
      + (faces[L.face] || faces.happy) + (hats[L.hat] || hats.none) + ex + `</svg>`;   // "none", horns and halo keep the stem
  }
  // Every OTHER avatar can be dressed up too: a background, a frame, a hat and a buddy around its
  // own face. Each avatar keeps its own look (save.avatarCustoms[id]).
  const AVATAR_PARTS = {
    // colour: recolours the avatar itself (a hue shift on its face); pose: flips or tilts it.
    color: [["none", "Normal"], ["red", "🔴 Red", "hue-rotate(320deg) saturate(1.4)"], ["blue", "🔵 Blue", "hue-rotate(190deg)"],
            ["green", "🟢 Green", "hue-rotate(90deg)"], ["purple", "🟣 Purple", "hue-rotate(250deg)"], ["gold", "🟡 Gold", "sepia(1) saturate(3) hue-rotate(5deg)"],
            ["ghost", "👻 Ghostly", "grayscale(1) brightness(1.4) opacity(.8)"], ["shadow", "⚫ Shadow", "brightness(.25)"]],
    pose:  [["none", "Normal"], ["flip", "↔️ Flip", "translate(100 0) scale(-1 1)"], ["tiltl", "↖️ Tilt left", "rotate(-14 50 55)"],
            ["tiltr", "↗️ Tilt right", "rotate(14 50 55)"], ["upside", "🙃 Upside down", "rotate(180 50 55)"]],
    bg:    [["none", "None"], ["sunset", "🌅 Sunset", ["#ff9a5a", "#ff4a8a"]], ["ocean", "🌊 Ocean", ["#4ae3ff", "#2a6fd6"]],
            ["forest", "🌲 Forest", ["#7dff4a", "#2e7d32"]], ["galaxy", "🌌 Galaxy", ["#b36bff", "#14082e"]],
            ["candy", "🍭 Candy", ["#ffb3e6", "#a0e7ff"]], ["fire", "🔥 Fire", ["#ffd24a", "#d63031"]], ["gold", "🏆 Gold", ["#fff3b0", "#c98a00"]]],
    frame: [["none", "None"], ["white", "⚪ White", "#ffffff"], ["gold", "🟡 Gold", "#f1c40f"], ["neon", "💚 Neon", "#39ff14"],
            ["red", "🔴 Red", "#ff2d55"], ["rainbow", "🌈 Rainbow", "rainbow"]],
    hat:   [["none", "None"], ["crown", "👑 Crown", "👑"], ["tophat", "🎩 Top hat", "🎩"], ["cap", "🧢 Cap", "🧢"],
            ["grad", "🎓 Grad cap", "🎓"], ["party", "🥳 Party", "🎉"], ["helmet", "⛑️ Helmet", "⛑️"], ["bow", "🎀 Bow", "🎀"]],
    buddy: [["none", "None"], ["star", "⭐ Star", "⭐"], ["heart", "❤️ Heart", "❤️"], ["fire", "🔥 Fire", "🔥"], ["zap", "⚡ Zap", "⚡"],
            ["gem", "💎 Gem", "💎"], ["paw", "🐾 Paw", "🐾"], ["bat", "🦇 Bat", "🦇"]],
    effect: [["none", "None"], ["glow", "🌟 Glow"], ["sparkles", "✨ Sparkles"], ["shadow", "🌑 Shadow"], ["hearts", "💕 Hearts"]],
  };
  function avatarLook(save, id) {
    const c = (save && save.avatarCustoms && save.avatarCustoms[id]) || {};
    const out = {};
    for (const k of Object.keys(AVATAR_PARTS)) out[k] = AVATAR_PARTS[k].some((p) => p[0] === c[k]) ? c[k] : "none";
    return out;
  }
  const _apart = (k, id) => AVATAR_PARTS[k].find((p) => p[0] === id) || AVATAR_PARTS[k][0];
  /** An <svg> of an emoji avatar dressed in these parts. */
  function avatarSVG(emoji, look) {
    const L = Object.assign({ color: "none", pose: "none", bg: "none", frame: "none", hat: "none", buddy: "none", effect: "none" }, look || {});
    const hue = _apart("color", L.color)[2], pose = _apart("pose", L.pose)[2];
    const uid = "av" + Math.random().toString(36).slice(2, 8);
    const bg = _apart("bg", L.bg)[2], fr = _apart("frame", L.frame)[2], hat = _apart("hat", L.hat)[2], bud = _apart("buddy", L.buddy)[2];
    let defs = "";
    if (bg) defs += `<radialGradient id="${uid}b" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient>`;
    if (fr === "rainbow") defs += `<linearGradient id="${uid}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2d55"/><stop offset=".25" stop-color="#ffd24a"/><stop offset=".5" stop-color="#7dff4a"/><stop offset=".75" stop-color="#4ae3ff"/><stop offset="1" stop-color="#b36bff"/></linearGradient>`;
    return `<svg class="custom-av" viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar">`
      + (defs ? `<defs>${defs}</defs>` : "")
      + (bg ? `<rect x="4" y="4" width="92" height="92" rx="24" fill="url(#${uid}b)"/>` : "")
      + (fr ? `<rect x="5" y="5" width="90" height="90" rx="24" fill="none" stroke="${fr === "rainbow" ? `url(#${uid}f)` : fr}" stroke-width="7"/>` : "")
      + (L.effect === "glow" ? `<circle cx="50" cy="${hat ? 66 : 62}" r="30" fill="#fff6a8" opacity=".55" style="filter:blur(6px)"/>` : "")
      + (L.effect === "shadow" ? `<ellipse cx="50" cy="90" rx="26" ry="6" fill="#000" opacity=".45"/>` : "")
      + `<g${pose ? ` transform="${pose}"` : ""}${hue ? ` style="filter:${hue}"` : ""}><text x="50" y="${hat ? 70 : 66}" font-size="${hat ? 50 : 56}" text-anchor="middle" dominant-baseline="middle">${emoji}</text></g>`
      + (L.effect === "sparkles" ? `<text x="18" y="22" font-size="16">✨</text><text x="80" y="48" font-size="13">✨</text><text x="14" y="78" font-size="12">✨</text>` : "")
      + (L.effect === "hearts" ? `<text x="16" y="26" font-size="15">💕</text><text x="78" y="22" font-size="13">💗</text>` : "")
      + (hat ? `<text x="50" y="24" font-size="30" text-anchor="middle" dominant-baseline="middle">${hat}</text>` : "")
      + (bud ? `<text x="82" y="84" font-size="24" text-anchor="middle" dominant-baseline="middle">${bud}</text>` : "")
      + `</svg>`;
  }
  /** What to put inside an avatar box: the pumpkin picture, a dressed-up avatar, or (untouched) just its emoji. */
  function avatarHTML(id, save) {
    const it = find("Avatars", id);
    if (it.custom === "pumpkin") return pumpkinSVG(pumpkinLook(save));
    const look = avatarLook(save, it.id);
    return Object.values(look).every((v) => v === "none") ? it.emoji : avatarSVG(it.emoji, look);
  }
  function setAvatarPart(id, part, value) {
    if (!AVATAR_PARTS[part] || !AVATAR_PARTS[part].some((p) => p[0] === value)) return null;
    if (find("Avatars", id).id !== id || find("Avatars", id).custom) return null;
    return update((s) => {
      s.avatarCustoms = s.avatarCustoms || {};
      s.avatarCustoms[id] = Object.assign(avatarLook(s, id), { [part]: value });
    });
  }
  function setAvatarCustom(part, id) {
    if (!PUMPKIN_PARTS[part] || !PUMPKIN_PARTS[part].some((p) => p[0] === id)) return null;
    return update((s) => { s.avatarCustom = Object.assign(pumpkinLook(s), { [part]: id }); });
  }
  // Admin Panel → 🆓 Free Shop makes every price 0.
  const isFree = (save = load()) => !!(save.admin && save.admin.freeShop);
  // Every price is 5% higher than the number written in the catalog (rounded to whole coins).
  const PRICE_UP = 1.05;
  const bump = (n) => (n > 0 ? Math.max(1, Math.round(n * PRICE_UP)) : 0);
  const priceOf = (item, save) => (isFree(save) ? 0 : bump(item.price));
  const costOf = (lv, save, game) => (isFree(save) ? 0 : abilityCost(lv, game));
  const costFor = (a, lv, save) => (a.cost != null ? (isFree(save) ? 0 : a.cost) : costOf(lv, save, a.game));   // a single spell has one price

  // ---------------------------------------------------------------- codes
  // Each works once per save. Letters are matched without caring about case or spaces.
  const CODES = {
    // 🪙 1
    ARCADE1: 1, PLAYTIME: 1, DANIELROCKS: 1, MONSTER: 1, ZOMBIE: 1, BUCKSHOT: 1, REBUILD: 1,
    SPELLING: 1, NULLP: 1, COINRAIN: 1, GAMER: 1, LEVELUP: 1, POWERUP: 1, HEADSHOT: 1, SKINS: 1,
    SHOPPING: 1, FLESH: 1, SHARDS: 1, ROBERT: 1, BONUS: 1,
    // 🪙 2
    DOUBLE: 2, TWOCOINS: 2, SUPERFAN: 2, BOSSFIGHT: 2, JACKPOT: 2,
    // 🪙 3
    TRIPLE: 3, LEGEND: 3, MEGACOIN: 3, ARCADEKING: 3, DANIEL3000: 3,
  };
  const CODES_TAB = "🎁 Codes";
  const ACH_TAB = "🏆 Achievements";   // (in the arcade's shop: every achievement, ✓ done or 🔒 + how to get it)
  const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  // Returns { ok, coins, msg }.
  function redeem(code) {
    const c = normCode(code);
    if (!c) return { ok: false, msg: "Type a code first." };
    const botCode = redeemBotCode(c); if (botCode) return botCode;   // 🔑 (a bot's secret code)
    if (!(c in CODES)) return { ok: false, msg: `❌ "${c}" isn't a code.` };
    let fresh = false;
    update((s) => {
      s.redeemed = s.redeemed || [];
      if (s.redeemed.includes(c)) return;
      s.redeemed.push(c);
      s.coins += CODES[c];
      fresh = true;
    });
    if (!fresh) return { ok: false, msg: `You already used ${c}.` };
    const reward = grantSecretReward();
    return { ok: true, coins: CODES[c], reward,
      msg: `🎁 ${c}: +🪙 ${CODES[c]}!` + (reward ? ` 🕵️ ALL ${Object.keys(CODES).length} CODES FOUND! +🪙 ${SECRET_COINS} and the Secret Agent pack!` : "") };
  }

  // Finding every code unlocks the Secret Agent pack, once.
  const SECRET_COINS = 10;
  const SECRET_ITEMS = ["agent", "gun-codebreaker", "ab-agent", "bg-everything"];
  function grantSecretReward() {
    let granted = false;
    update((s) => {
      if (s.secretReward || codesFound(s) < Object.keys(CODES).length) return;
      s.secretReward = true;
      s.coins += SECRET_COINS;
      s.owned = [...new Set([...s.owned, ...SECRET_ITEMS])];
      s.abilities = s.abilities || {};
      for (const a of ABILITIES) if (a.secret) s.abilities[a.id] = 1;
      granted = true;
    });
    return granted;
  }
  const codesFound = (save = load()) => (save.redeemed || []).filter((c) => c in CODES).length;

  // ---------------------------------------------------------------- save
  const fresh = () => ({
    coins: 0, progress: 0, total: 0, perGame: {},
    owned: ["galaxy", "smile", "rookie", "gun-none", "ab-none", "bg-none"],
    equipped: { theme: "galaxy", avatar: "smile", title: "rookie", gun: "gun-none", ability: "ab-none", bg: "bg-none" },
    abilities: {},
    active: {},
    redeemed: [],
  });

  // 🏆 Achievements are PERMANENT: once a save has one, it is also written to its own record (one per
  // account on this computer, "guest" when logged out) that nothing clears — not the Admin Panel's
  // Take away, not a reset, not a wiped save — and load() always puts it back.
  const ACHIEVEMENT_IDS = ["achilles", "champion", "comeback", "revenge", "dimension",
    "ma-centurion", "ma-chicken", "rb-rebuilder", "rb-speedrun", "bs-untouchable", "bs-gambler", "tr-champ", "tr-sixes", "le-bookworm", "le-perfect", "ic-secrets", "sb-summoner", "sb-mythic", "sb-champion", "builder", "mystery-solver", "mech-shooter", "bot-hunter", "bot-king", "cannon-fodder", "never-give-up"];   // 🏅 (the game titles too)
  function achKey() {
    let n = "guest";
    try { n = (JSON.parse(localStorage.getItem("daniels-arcade-account") || "null") || {}).name || "guest"; } catch {}
    return "daniels-arcade-achievements:" + String(n).toLowerCase();
  }
  function readAchievements() {
    try { const a = JSON.parse(localStorage.getItem(achKey()) || "[]"); return Array.isArray(a) ? a.filter((id) => ACHIEVEMENT_IDS.includes(id)) : []; } catch { return []; }
  }
  function keepAchievements(save, kept = readAchievements()) {
    const earned = [...new Set([...kept, ...save.owned.filter((id) => ACHIEVEMENT_IDS.includes(id))])];
    if (earned.length > kept.length) try { localStorage.setItem(achKey(), JSON.stringify(earned)); } catch {}
  }
  function load() {
    const base = fresh();
    try {
      const stored = JSON.parse(localStorage.getItem(KEY) || "{}");
      const kept = readAchievements();
      const save = { ...base, ...stored,
        owned: [...new Set([...base.owned, ...(stored.owned || []), ...kept])],
        equipped: { ...base.equipped, ...(stored.equipped || {}) },
        abilities: { ...(stored.abilities || {}) },
        active: { ...(stored.active || {}) },
        redeemed: [...(stored.redeemed || [])] };
      keepAchievements(save, kept);
      return save;
    } catch {
      return base;
    }
  }

  // Always re-read before writing: the arcade page and a game inside it both change the save.
  const INF_COINS = 999999999;
  const CHAMPION_STREAK = 10;
  const DEFAULT_IDS = ["galaxy", "smile", "rookie", "gun-none", "ab-none", "bg-none"];
  const FREE_ITEMS = () => Object.values(SHOP).flat().filter((i) => i.price === 0 && !i.secret && !DEFAULT_IDS.includes(i.id)).map((i) => i.id);
  let justF2P = false;
  let justChampion = false;
  // Show the Champion news once, from whoever caused it (a win, or equipping the Shadow skin).
  function announceChampion() {
    if (!justChampion) return false;
    justChampion = false;
    toast("🏆 CHAMPION! 10 wins in a row with the Shadow gun — title unlocked!");
    return true;
  }
  const isInf = (save = load()) => !!(save.admin && save.admin.infCoins);
  const coinText = (save = load()) => (isInf(save) ? "∞" : String(save.coins));

  function update(fn) {
    const save = load();
    fn(save);
    keepAchievements(save);   // 🏆 earned just now: kept for good
    save.coins = Math.max(0, Math.min(CAPS.wallet, Math.floor(save.coins) || 0)); // never negative or fractional
    // Admin Panel → ♾️ Infinite Coins: a huge real number (Infinity can't be saved — it comes back
    // as 0), topped up after every change so spending never makes it go down. Shown as ∞.
    if (isInf(save)) save.coins = INF_COINS;
    // 👾 Free To Play Monster: own every FREE (price 0, not secret, not "Normal") shop item.
    if (!save.owned.includes("f2p") && FREE_ITEMS().every((id) => save.owned.includes(id))) {
      save.owned = [...save.owned, "f2p"];
      save.equipped.title = "f2p";
      justF2P = true;
    }
    // 🏆 Champion: 10 Buckshot wins in a row (ever) AND the Shadow gun skin on. Whichever comes
    // last grants it — the 10th win, or putting the skin on later.
    if (!save.owned.includes("champion") && ((save.buckshot && save.buckshot.best) || 0) >= CHAMPION_STREAK
        && save.equipped.gun === "gun-shadow") {
      save.owned = [...save.owned, "champion"];
      save.equipped.title = "champion";
      justChampion = true;
    }
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
    return save;
  }

  // ---------------------------------------------------------------- caps
  // Limits that keep the coin economy fair. Daily ones reset at local midnight.
  const CAPS = {
    wallet: Infinity,    // no limit on how many play coins you can hold
    playPerDay: 24,      // play-time coins per day (6 hours)
    tradePerDay: 20,     // coins traded into ONE game's currency per day
    bugsPerDay: 5,       // bug reports per day
  };
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  // The day's counters, reset when the date changes. Call inside update() to change them.
  function daily(save) {
    if (!save.daily || save.daily.day !== todayKey()) save.daily = { day: todayKey(), play: 0, bugs: 0, trade: {} };
    save.daily.trade = save.daily.trade || {};
    return save.daily;
  }
  const playLeft = (save = load()) => Math.max(0, CAPS.playPerDay - daily(save).play);
  const tradeLeft = (game, save = load()) => Math.max(0, CAPS.tradePerDay - (daily(save).trade[game] || 0));
  const bugsLeft = (save = load()) => Math.max(0, CAPS.bugsPerDay - daily(save).bugs);

  // What the games receive: { gun, ability, bg }, each null when "Normal" is equipped.
  function gameSkins(save = load()) {
    const pick = (cat) => {
      const item = find(cat, save.equipped[SLOT[cat]]);
      if (!item.skin) return null;
      const frame = item.cycle ? item.cycle[Math.floor(Date.now() / item.cycleMs) % item.cycle.length] : null;
      return { id: item.id, name: item.name, ...item.skin, ...(frame || {}) };
    };
    return { gun: pick("Gun Skins"), ability: pick("Ability Skins"), bg: pick("Backgrounds") };
  }

  /** 🦸 A game awards its Hero Skin: you own it and wear it. True only the first time. */
  function earnHero(id, msg) {
    const item = SHOP[HERO_TAB].find((i) => i.id === id); if (!item) return false;
    let fresh = false;
    update((s) => { if (s.owned.includes(id)) return; s.owned = [...s.owned, id]; s.equipped["hero-" + item.game] = id; fresh = true; });
    heroAt = 0;
    if (fresh) toast(msg || `🦸 NEW HERO SKIN: ${item.name}!`);
    return fresh;
  }
  /** 👹 A game's boss was beaten: 35% for its skin, and the 3rd win always drops it. → the words for the win screen. */
  const DROP_CHANCE = 0.35, DROP_SURE = 3;
  function bossDrop(id, rnd = Math.random, sure = false) {
    const item = SHOP[HERO_TAB].find((i) => i.id === id); if (!item || load().owned.includes(id)) return "";
    let n = 0;
    update((s) => { s.bossTries = { ...(s.bossTries || {}) }; n = s.bossTries[id] = (s.bossTries[id] || 0) + 1; });
    if (!sure && n < DROP_SURE && rnd() >= DROP_CHANCE) return `🎁 No skin this time. ${item.emoji} ${item.name} drops for sure on win ${DROP_SURE} (you have ${n}).`;
    earnHero(id, `${item.emoji} BOSS DROP! ${item.name} is yours, and it's on!`);
    return `🎉 BOSS DROP: the ${item.emoji} ${item.name} skin!`;
  }
  // Is this game's Hero Skin on? Returns its id or null. Games ask every frame, so it is re-read twice a second at most.
  let heroNow = {}, heroAt = 0;
  function heroSkin(game = currentGame) {
    const now = Date.now();
    if (now - heroAt > 500) {
      heroAt = now; heroNow = {};
      try { const s = load(); for (const i of SHOP[HERO_TAB]) if (s.owned.includes(i.id) && s.equipped["hero-" + i.game] === i.id) heroNow[i.game] = i.id; } catch {}
    }
    return heroNow[game] || null;
  }

  // The background equipped RIGHT NOW (or null), for games that paint it every frame. Re-read at
  // most twice a second, so buying/equipping (even in another tab) and Every Background's cycle
  // show up on their own without the game having to listen for anything.
  let bgNow = null, bgAt = 0;
  function bgSkin() {
    const now = Date.now();
    if (now - bgAt > 500) { bgAt = now; try { bgNow = gameSkins().bg; } catch { bgNow = null; } }
    return bgNow;
  }

  function shareSkins(save = load()) {
    const skins = gameSkins(save);
    try { localStorage.setItem(SKINS_KEY, JSON.stringify(skins)); } catch {}
    return skins;
  }

  // ---------------------------------------------------------------- shop window
  const CSS = `
  .as-veil{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;
    background:rgba(0,0,0,.65);backdrop-filter:blur(4px);font-family:"Nunito",system-ui,-apple-system,"Segoe UI",sans-serif;color:#f3efff;
    --as-bg:#0d0b1a;--as-bg2:#171331;--as-card:#1d1840;--as-muted:#a79fcf;--as-line:rgba(255,255,255,.1);--as-coin:#ffd24a}
  .as-veil *{box-sizing:border-box;margin:0;padding:0;font-family:inherit}
  .as-box{width:min(760px,100%);max-height:88vh;overflow:auto;background:var(--as-bg);border:1px solid var(--as-line);border-radius:22px;padding:22px;box-shadow:0 30px 80px rgba(0,0,0,.6)}
  .as-head{display:flex;align-items:center;gap:12px;margin-bottom:6px}
  .as-head h2{font-size:1.25rem;font-weight:900;letter-spacing:.04em;margin-right:auto}
  .as-coins{font-weight:900;font-size:1.05rem;color:var(--as-coin);white-space:nowrap}
  .as-x{border:1px solid var(--as-line);background:var(--as-bg2);color:#f3efff;border-radius:10px;padding:8px 12px;cursor:pointer;font-weight:900}
  .as-sub{color:var(--as-muted);font-size:.88rem;margin-bottom:16px;line-height:1.5}
  .as-tabs{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}
  .as-tabs button{font-weight:700;padding:8px 14px;border-radius:999px;background:var(--as-bg2);color:var(--as-muted);border:1px solid var(--as-line);cursor:pointer;font-size:.9rem}
  .as-tabs button.on{background:var(--as-coin);color:#0d0b1a;border-color:var(--as-coin)}
  .as-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px}
  .as-item{background:var(--as-card);border:1px solid var(--as-line);border-radius:16px;padding:12px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
  .as-item.on{border-color:var(--as-coin);box-shadow:0 0 0 1px var(--as-coin) inset}
  .as-item b{font-weight:900;font-size:.95rem}
  .as-how{font-size:.72rem;line-height:1.3;opacity:.85;color:var(--as-coin)}
  .as-how b{font-size:.72rem;font-weight:900}
  .as-sw{width:100%;height:54px;border-radius:10px;display:grid;place-items:center;font-size:2rem;background:var(--as-bg2);position:relative}
  .as-sw.gun{display:flex;align-items:center;justify-content:center;gap:6px;font-size:1.6rem}
  .as-sw.gun i{width:56px;height:6px;border-radius:999px;background:var(--b);box-shadow:0 0 10px var(--g)}
  .as-sw .sun{position:absolute;top:8px;right:14px;width:14px;height:14px;border-radius:50%}
  .as-item button{width:100%;font-weight:900;border-radius:10px;padding:8px;border:0;cursor:pointer;font-size:.9rem}
  .as-buy{background:var(--as-coin);color:#0d0b1a}
  .as-buy:disabled{background:rgba(255,255,255,.08);color:var(--as-muted);cursor:not-allowed}
  .as-use{background:var(--as-bg2);color:#f3efff;border:1px solid var(--as-line)!important}
  .as-now{background:transparent;color:var(--as-coin);cursor:default!important}
  .as-cur{background:var(--as-card);border:1px solid var(--as-line);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center}
  .as-cur .rate{color:var(--as-muted);font-size:.95rem}
  .as-cur .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}
  .as-cur input{width:110px;font:900 1.3rem system-ui,sans-serif;text-align:center;padding:8px;border-radius:12px;border:1px solid var(--as-line);background:var(--as-bg2);color:#f3efff}
  .as-cur .quick button{background:var(--as-bg2);color:#f3efff;border:1px solid var(--as-line);border-radius:999px;padding:6px 14px;font-weight:700;cursor:pointer}
  .as-cur .get{font-size:1.6rem;font-weight:900}
  .as-cur .go{background:var(--as-coin);color:#0d0b1a;border:0;border-radius:12px;padding:12px 26px;font-weight:900;font-size:1rem;cursor:pointer}
  .as-cur .go:disabled{background:rgba(255,255,255,.08);color:var(--as-muted);cursor:not-allowed}
  .as-abs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
  .as-ab{background:var(--as-card);border:1px solid var(--as-line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px}
  .as-ab .top{display:flex;align-items:center;gap:10px}
  .as-ab .ico{font-size:1.8rem}
  .as-ab b{font-weight:900;font-size:1.05rem}
  .as-ab .pips{display:flex;gap:4px;margin-left:auto}
  .as-ab .pips i{width:10px;height:10px;border-radius:3px;background:rgba(255,255,255,.12)}
  .as-ab .pips i.on{background:var(--as-coin);box-shadow:0 0 6px var(--as-coin)}
  .as-ab .fx{font-size:.85rem;color:var(--as-muted);line-height:1.45}
  .as-ab .fx em{color:#f3efff;font-style:normal;font-weight:700}
  .as-ab button{font-weight:900;border-radius:10px;padding:8px;border:0;cursor:pointer;background:var(--as-coin);color:#0d0b1a;font-size:.9rem}
  .as-ab button:disabled{background:rgba(255,255,255,.08);color:var(--as-muted);cursor:not-allowed}
  .as-code{position:relative;background:var(--as-card);border:1px solid var(--as-line);border-radius:16px;padding:22px;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center}
  .as-code .as-secret{position:absolute;left:0;bottom:0;width:44px;height:44px;padding:0;border:0;background:transparent;opacity:0;cursor:default}
  .as-code input{width:min(280px,100%);font:900 1.2rem system-ui,sans-serif;text-align:center;letter-spacing:.08em;text-transform:uppercase;padding:10px;border-radius:12px;border:1px solid var(--as-line);background:var(--as-bg2);color:#f3efff}
  .as-code button{background:var(--as-coin);color:#0d0b1a;border:0;border-radius:12px;padding:11px 26px;font-weight:900;font-size:1rem;cursor:pointer}
  .as-code .msg{min-height:1.3em;font-weight:900}
  .as-code .found{color:var(--as-muted);font-size:.85rem}
  .as-toast{position:fixed;left:50%;bottom:24px;z-index:2147483001;transform:translate(-50%,140px);transition:transform .35s cubic-bezier(.2,1.4,.4,1);
    background:#ffd24a;color:#0d0b1a;font:900 1rem system-ui,sans-serif;padding:12px 20px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.4)}
  .as-toast.show{transform:translate(-50%,0)}
  .as-achsum{grid-column:1/-1;font-weight:800;opacity:.85;margin:2px 0 6px}.as-item.ach-done .as-sw{box-shadow:0 0 14px #ffd24a88}
  .as-botcode{position:fixed;inset:0;z-index:2147483002;display:flex;align-items:center;justify-content:center;background:rgba(5,10,20,.55);font-family:system-ui,sans-serif}
  .as-bc-card{background:linear-gradient(160deg,#14233a,#0b1422);color:#e8f0fa;border:2px solid #4fd1ff;border-radius:18px;padding:18px 20px;width:min(360px,calc(100vw - 32px));text-align:center;box-shadow:0 0 30px #4fd1ff55}
  .as-bc-emo{font-size:52px;line-height:1.1}.as-bc-t{font-weight:800;font-size:18px;margin:4px 0}
  .as-bc-say{font-style:italic;color:#9fc3e6;font-size:14px;margin-bottom:10px}
  .as-bc-row{display:flex;gap:8px}.as-bc-code{flex:1;min-width:0;font:700 18px ui-monospace,monospace;letter-spacing:1px;text-align:center;padding:8px;border-radius:10px;border:1px dashed #ffd86a;background:#08101c;color:#ffd86a;user-select:all;-webkit-user-select:all}
  .as-bc-copy,.as-bc-ok{border:0;border-radius:10px;padding:8px 14px;font-weight:800;cursor:pointer;background:#4fd1ff;color:#06202e}
  .as-bc-ok{margin-top:12px;background:#2b3d57;color:#e8f0fa;width:100%}.as-bc-sub{font-size:12px;color:#8fa3bd;margin-top:8px}`;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let styled = false;
  function style() {
    if (styled) return;
    styled = true;
    const el = document.createElement("style");
    el.textContent = CSS;
    document.head.appendChild(el);
  }

  let toastEl, toastTimer;
  /** 🏅 A game awards a title: you own it (and wear it). True only the first time. */
  // 🏗️ THE BUILDER SECRET (found in REBUILD: a 🗿 Giant 🛡️ Guard in front of the MART on level 50). One call gives it
  // everywhere: the 🏗️ Builder title, Monster Attack!'s Builder's Yard map, and `builderSecret` — which Island Clash
  // (the 🏰 Builder's Castle) and Summoner Battles (the 👷 Master Builder summon) check. Returns true the first time.
  function unlockBuilder() {
    let fresh = false;
    update((s) => {
      if (!s.builderSecret) fresh = true;
      s.builderSecret = true;
      s.specialMaps = [...new Set([...(s.specialMaps || []), "builderyard"])];
    });
    earnTitle("builder", "🏗️ BUILDER! A secret title — and a map in Monster Attack!, a castle in Island Clash and a summon in Summoner Battles!");
    return fresh;
  }
  const builderSecret = () => { try { return !!load().builderSecret; } catch { return false; } };
  // 🔍 THE DEALER MYSTERY (Buckshot Roulette): shoot the window → he stares at you and the TV → shoot his hat → a cyborg!
  // unlockMystery: 🔍 Mystery Solver + `robotMinion` (Monster Attack!'s 🤖 Robot Minion pet). unlockMechShooter (shoot the
  // cyborg head): 🤖 Mechanical Shooter + `mechShooter` (Robert's story in REBUILD; Monster Attack!'s mech). True the first time.
  function unlockMystery() {
    let fresh = false;
    update((s) => { if (!s.robotMinion) fresh = true; s.robotMinion = true; });
    earnTitle("mystery-solver", "🔍 MYSTERY SOLVER! The dealer is a cyborg — and a 🤖 Robot Minion joins you in Monster Attack!");
    return fresh;
  }
  function unlockMechShooter() {
    let fresh = false;
    update((s) => { if (!s.mechShooter) fresh = true; s.mechShooter = true; });
    foundBot("dealer");   // 🔑 (the dealer tells you his code)
    earnTitle("mech-shooter", "🤖 MECHANICAL SHOOTER! A secret title — Robert in REBUILD wants to talk to you…");
    return fresh;
  }
  // 🤖 THE BOT HUNT: robots have infiltrated every game. Tell Robert in REBUILD about the Builder Bot (rename him "speak"
  // to get the 💬 bubble) and he shows you the gem and gives you the mission: find them all → 🕵️ Bot Hunter.
  const BOTS = [
    { id: "dealer", code: "TV-SIGNAL-404", emoji: "🎩", name: "The Dealer", game: "Buckshot Roulette", hint: "Shoot the window, the TV, his hat… and then his head." },
    { id: "builderbot", code: "BRICK-BOT-360", emoji: "🤖", name: "Builder Bot", game: "Summoner Battles", hint: "The 👷 Master Builder sometimes builds a robot. Click it right after it sparks." },
    { id: "roofbot", code: "ANTENNA-77", emoji: "📡", name: "Roof Bot", game: "Monster Attack!", hint: "Something is beeping on a rooftop. Jump onto a low roof (Field of Wheat, the Builder's Yard…) and stay up there." },
    { id: "palmbot", code: "COCONUT-CPU-10", emoji: "🌴", name: "Palm Bot", game: "Island Clash", hint: "One palm tree on your island isn't a palm tree. Tap it 10 times." },
    { id: "radiobot", code: "STATIC-FM-99", emoji: "📻", name: "Radio Bot", game: "REBUILD", hint: "Say \"beep boop\" to Robert in the 💬 bubble." },
    { id: "arcadebot", code: "INSERT-COIN-7", emoji: "🕹️", name: "Arcade Bot", game: "Daniel's Arcade", hint: "Click the big arcade title 7 times." },
    { id: "eggbot", code: "TICK-TOCK-555", emoji: "🥚", name: "Egg Bot", game: "Summoner Battles", hint: "One egg is ticking. Tap the egg picture (not Buy) 5 times." },
  ];
  const BOT_HUNTER_COINS = 5, BOT_CODE_COINS = 1;
  function botsFound(save = load()) {
    const got = new Set(save.bots || []);
    if (save.mechShooter) got.add("dealer");
    return BOTS.filter((b) => got.has(b.id)).map((b) => b.id);
  }
  const botMission = () => { try { return !!load().botMission; } catch { return false; } };
  function botHunterCheck() {
    let done = false;
    update((s) => { if (!s.botMission || s.botHunter || botsFound(s).length < BOTS.length) return; s.botHunter = true; s.coins += BOT_HUNTER_COINS; done = true; });
    if (done) earnTitle("bot-hunter", `🕵️ BOT HUNTER! You found all ${BOTS.length} hidden bots! +🪙 ${BOT_HUNTER_COINS}`);
    return done;
  }
  // 🤖 THE BOT INVASION: once every bot is found (and Robert gave you the mission), the bots and their 👾 BOT MASTER
  // attack in 4 games. You are weak on purpose — the bots have DOUBLE: Monster Attack! & REBUILD 50 HP (bots 100),
  // Buckshot Roulette 3 lives (bots 6), Summoner Battles 100 HP (bots 200). Lose one → 💥 Cannon Fodder.
  // Beat all 4 → 👑 King of the Bots (+🪙 10), the 🤖 Bot Laser gun skin, the 🤖 Bot Factory background and a BOT
  // ABILITY in 4 games (`botKing`): Monster Attack! 🤖 Call Bot Army · Buckshot 🤖 Bot Shot (3 damage) ·
  // Island Clash 🤖 Bot Barricade · Summoner Battles 👑 the Bot King (summon him for free — and he summons bots).
  const BOT_WARS = [
    { id: "ma", game: "Monster Attack!", you: "50 HP", bots: "100 HP" },
    { id: "rb", game: "REBUILD", you: "50 HP", bots: "100 HP" },
    { id: "bs", game: "Buckshot Roulette", you: "3 lives", bots: "6 lives" },
    { id: "sb", game: "Summoner Battles", you: "100 HP", bots: "200 HP" },
  ];
  const BOT_KING_COINS = 10, BOT_KING_ITEMS = ["bot-king", "gun-bot-laser", "bg-bot-factory"];
  const botWarReady = (save = load()) => { try { return !!save.botMission && botsFound(save).length >= BOTS.length; } catch { return false; } };
  // ONE TIME ONLY: once you WIN a game's Bot Invasion, it's gone from that game (losing doesn't count — try again).
  const botWarOpen = (id, save = load()) => botWarReady(save) && !((save.botWars || {})[id]);
  const botWarsWon = (save = load()) => BOT_WARS.filter((w) => (save.botWars || {})[w.id]).map((w) => w.id);
  /** A game's Bot Invasion was won. True the first time. */
  function winBotWar(id) {
    if (!BOT_WARS.some((w) => w.id === id)) return false;
    let fresh = false, all = false;
    update((s) => {
      s.botWars = s.botWars || {}; if (s.botWars[id]) return; s.botWars[id] = true; fresh = true;
      if (!s.botKing && BOT_WARS.every((w) => s.botWars[w.id])) {
        s.botKing = true; s.coins += BOT_KING_COINS; all = true;
        s.owned = [...new Set([...s.owned, ...BOT_KING_ITEMS])]; s.equipped.title = "bot-king";
      }
    });
    if (all) toast(`👑 KING OF THE BOTS! +🪙 ${BOT_KING_COINS}, the 🤖 Bot Laser gun, the 🤖 Bot Factory background — and a BOT ABILITY in 4 games!`);
    else if (fresh) toast(`🤖 BOT INVASION beaten in ${BOT_WARS.find((w) => w.id === id).game}! (${botWarsWon().length} / ${BOT_WARS.length})`);
    return fresh;
  }
  /** A game's Bot Invasion was lost → 💥 Cannon Fodder (once). */
  function loseBotWar() { return earnTitle("cannon-fodder", "💥 CANNON FODDER! The bots got you… a secret title. Try again!"); }
  const botKing = () => { try { return !!load().botKing; } catch { return false; } };
  function startBotMission() {
    update((s) => { s.botMission = true; });
    botHunterCheck();
  }
  /** A game found one of its hidden bots: it tells you its 🔑 secret code (every time). True the first time. */
  function foundBot(id) {
    const bot = BOTS.find((b) => b.id === id); if (!bot) return false;
    let fresh = false;
    update((s) => { const have = botsFound(s); if (have.includes(id)) return; s.bots = [...have, id]; fresh = true; });
    showBotCode(bot, fresh);
    if (fresh) botHunterCheck();
    return fresh;
  }
  // 🔑 Each bot's code works ONCE (+🪙 1) — in Robert's 💬 bubble in REBUILD or in the arcade's 🎁 Codes box. → result or null.
  function redeemBotCode(c) {
    const bot = BOTS.find((b) => normCode(b.code) === c); if (!bot) return null;
    let fresh = false;
    update((s) => { s.botCodes = s.botCodes || []; if (s.botCodes.includes(bot.id)) return; s.botCodes.push(bot.id); s.coins += BOT_CODE_COINS; fresh = true; });
    return fresh ? { ok: true, coins: BOT_CODE_COINS, bot: bot.id, msg: `${bot.emoji} ${bot.name}'s secret code: +🪙 ${BOT_CODE_COINS}!` }
      : { ok: false, bot: bot.id, msg: `You already used ${bot.name}'s code.` };
  }
  // The bot's message: its code in a box with a 📋 Copy button.
  let botBox;
  function showBotCode(bot, fresh) {
    if (typeof document === "undefined" || !document.body) return null;
    style();
    if (botBox) botBox.remove();
    botBox = document.createElement("div"); botBox.className = "as-botcode";
    const n = botsFound().length;
    botBox.innerHTML = `<div class="as-bc-card"><div class="as-bc-emo">${bot.emoji}</div>
      <div class="as-bc-t">${fresh ? "🤖 BOT FOUND!" : "🤖 You found him again!"} ${bot.name}</div>
      <div class="as-bc-say">"BZZT… you found me. Here is my secret code — don't tell the other bots."</div>
      <div class="as-bc-row"><input class="as-bc-code" readonly value="${bot.code}"><button class="as-bc-copy">📋 Copy</button></div>
      <div class="as-bc-sub">Paste it to Robert (💬 Speak in REBUILD) or in the arcade's 🎁 Codes · 🤖 ${n} / ${BOTS.length} bots${botMission() ? "" : " — tell Robert in REBUILD…"}</div>
      <button class="as-bc-ok">OK</button></div>`;
    document.body.appendChild(botBox);
    const box = botBox, inp = box.querySelector(".as-bc-code"), btn = box.querySelector(".as-bc-copy");
    btn.onclick = (e) => {
      e.stopPropagation();
      let done = false;
      try { inp.focus(); inp.select(); done = document.execCommand && document.execCommand("copy"); } catch {}
      try { if (navigator.clipboard) { navigator.clipboard.writeText(bot.code).catch(() => {}); done = true; } } catch {}
      btn.textContent = done ? "✓ Copied!" : "Select it & copy";
    };
    const close = (e) => { if (e) e.stopPropagation(); box.remove(); if (botBox === box) botBox = null; };
    box.querySelector(".as-bc-ok").onclick = close;
    for (const ev of ["pointerdown", "mousedown", "click", "touchstart"]) box.addEventListener(ev, (e) => e.stopPropagation());
    box.addEventListener("keydown", (e) => e.stopPropagation());
    return box;
  }
  const robotMinion = () => { try { return !!load().robotMinion; } catch { return false; } };
  const mechShooter = () => { try { return !!load().mechShooter; } catch { return false; } };
  function earnTitle(id, msg) {
    const item = SHOP.Titles.find((i) => i.id === id); if (!item) return false;
    let fresh = false;
    update((s) => { if (s.owned.includes(id)) return; s.owned = [...s.owned, id]; s.equipped.title = id; fresh = true; });
    if (fresh) toast(msg || `🏅 NEW TITLE: ${item.name}!`);
    return fresh;
  }
  function toast(msg) {
    style();
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "as-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    // Force a layout so the slide-in plays even when the toast was just created.
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function preview(cat, item) {
    const s = item.skin;
    if (cat === "Gun Skins") {
      return s
        ? `<div class="as-sw gun" style="--b:${s.rainbow ? RAINBOW : `linear-gradient(90deg, transparent, ${s.trail}, ${s.bullet})`};--g:${s.glow}">🔫<i></i></div>`
        : `<div class="as-sw gun">🔫</div>`;
    }
    if (cat === "Ability Skins") {
      return `<div class="as-sw" style="${s ? `background:${s.rainbow ? RAINBOW : `radial-gradient(circle, ${s.primary} 0 18%, ${s.secondary} 40%, var(--as-bg2) 72%)`}` : ""}">✨</div>`;
    }
    if (cat === "Backgrounds") {
      return s
        ? `<div class="as-sw" style="background:linear-gradient(${s.sky} 0 45%, ${s.fog} 45% 60%, ${s.ground} 60%)"><span class="sun" style="background:${s.light};box-shadow:0 0 12px ${s.light}"></span></div>`
        : `<div class="as-sw" style="font-size:.85rem;color:var(--as-muted)">game default</div>`;
    }
    if (cat === "Themes") {
      const v = item.vars;
      return `<div class="as-sw" style="background:linear-gradient(135deg, ${v.glow1}, ${v.bg} 60%, ${v.glow2});border:2px solid ${v.accent}"></div>`;
    }
    if (cat === HERO_TAB) return `<div class="as-sw" style="background:${item.look};border:2px solid ${item.edge}">${item.emoji}</div><small style="color:var(--as-muted);font-weight:700">${esc(item.gameName)}</small>`;
    if (cat === "Avatars") return `<div class="as-sw">${avatarHTML(item.id, load())}</div>`;
    return `<div class="as-sw" style="font-size:.85rem;font-weight:900;color:var(--as-coin)">${esc(item.name)}</div>`;
  }

  // A game can sell its own money for play coins:
  //   ArcadeShop.registerCurrency({ name: "Rotten Flesh", emoji: "🍖", rate: 500, grant(amount) {...} })
  // rate = how much of the game's money one play coin buys. grant() must add it and save it.
  // Call it more than once to sell several things; each gets its own tab.
  const currencies = [];
  const tabOf = (c) => `${c.emoji} ${c.name}`;
  const curFor = (tab) => currencies.find((c) => tabOf(c) === tab);
  function registerCurrency(c) { currencies.push(c); }

  // Most coins that can go into this currency right now: wallet, today's trade cap, and how
  // much more the game can hold (currency.room(), in its own units, if it has a limit).
  // A play coin buys 5% less of a game's money than the game's own rate says.
  const rateOf = (c) => Math.max(1, Math.round(c.rate / PRICE_UP));

  function tradeMax(currency, save) {
    let max = Math.min(save.coins, tradeLeft(currentGame || "arcade", save));
    if (typeof currency.room === "function") max = Math.min(max, Math.floor(Math.max(0, currency.room()) / rateOf(currency)));
    return Math.max(0, max);
  }
  function renderCurrency(box, save, amount, currency) {
    const max = tradeMax(currency, save);
    const n = Math.max(0, Math.min(max, Math.floor(amount) || 0));
    const traded = CAPS.tradePerDay - tradeLeft(currentGame || "arcade", save);
    const full = typeof currency.room === "function" && currency.room() < rateOf(currency);
    box.innerHTML = `<div class="as-cur">
      <div class="rate">🪙 1 play coin = ${esc(currency.emoji)} ${rateOf(currency).toLocaleString()} ${esc(currency.name)}</div>
      ${currency.note ? `<div class="rate">${esc(typeof currency.note === "function" ? currency.note() : currency.note)}</div>` : ""}
      <div class="row">How many coins? <input type="number" min="1" max="${max}" value="${n}" data-amount></div>
      <div class="row quick">${[1, 5, 10].map((q) => `<button data-q="${q}" ${max < q ? "disabled" : ""}>${q}</button>`).join("")}<button data-q="${max}">Max (${max})</button></div>
      <div class="get">= ${esc(currency.emoji)} ${(n * rateOf(currency)).toLocaleString()}</div>
      <button class="go" data-trade ${n < 1 ? "disabled" : ""}>Trade 🪙 ${n}</button>
      <div class="rate">Today: ${traded} / ${CAPS.tradePerDay} coins traded here</div>
      ${full ? `<div class="rate">You're holding the most ${esc(currency.name)} you can — use some first.</div>`
        : traded >= CAPS.tradePerDay ? `<div class="rate">Daily trade cap reached — come back tomorrow.</div>`
        : save.coins < 1 ? `<div class="rate">No play coins yet — play for 15 minutes from the arcade to earn one.</div>` : ""}
    </div>`;
  }

  function renderAbilities(box, save) {
    const games = currentGame ? [currentGame] : Object.keys(GAME_NAMES);
    box.innerHTML = games.map((g) => {
      const cards = ABILITIES.filter((a) => a.game === g).map((a) => {
        const lv = abilityLevel(a.id, save);
        if (a.secret) {
          const isOn = lv && activeIds(a.game, save).includes(a.id);
          return `<div class="as-ab" style="border-color:#7a3cff"><div class="top"><span class="ico">${a.emoji}</span><b>${esc(a.name)}</b>
            <span class="pips" style="font-size:.7rem;color:#b9a2ff;font-weight:900">SECRET</span></div>
            <div class="fx">${lv ? `<em>${esc(a.text)}</em>${isOn ? " · ⚡ ON" : " · off (switch on in the ⚡ bar)"}` : `🔒 Find all ${Object.keys(CODES).length} codes to unlock`}</div>
            <button disabled>${lv ? "Unlocked ✓" : "🔒 Secret"}</button></div>`;
        }
        const isOn = lv && activeIds(a.game, save).includes(a.id);
        const now = lv ? `<em>${esc(effectText(a, lv))}</em>${isOn ? " · ⚡ ON" : " · off (switch on in the ⚡ bar)"}` : "not learned yet";
        const max = abilityMax(a), price = costFor(a, lv, save);
        const next = lv < max ? `<br>next: ${esc(effectText(a, lv + 1))}` : "";
        const btn = lv >= max ? `<button disabled>${a.single ? "Learned ✓" : "MAX"}</button>`
          : `<button data-lvl="${esc(a.id)}" ${save.coins < price ? "disabled" : ""}>${lv ? "Upgrade" : "Learn"} 🪙 ${price}</button>`;
        return `<div class="as-ab"${a.single ? ' style="border-color:#8e44ad"' : ""}><div class="top"><span class="ico">${a.emoji}</span><b>${esc(a.name)}</b>
          <span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("")}</span></div>
          <div class="fx">${now}${next}</div>${btn}</div>`;
      }).join("");
      return `${currentGame ? "" : `<h3 style="margin:14px 0 10px;font-weight:900">${esc(GAME_NAMES[g])}</h3>`}<div class="as-abs">${cards}</div>`;
    }).join("");
  }

  function abilitiesChanged(save = load()) {
    const levels = { ...save.abilities };
    try { window.applyArcadeAbilities && window.applyArcadeAbilities(levels); } catch (err) { console.warn("applyArcadeAbilities failed", err); }
    window.dispatchEvent(new CustomEvent("arcade-abilities-changed", { detail: levels }));
    renderBar();
  }

  // ---------------------------------------------------------------- ⚡ ability bar
  // A small tab on the left edge of the game. Open it to switch learned abilities on/off.
  const BAR_CSS = `
  .as-bar{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147482000;display:flex;align-items:center;
    font-family:"Nunito",system-ui,-apple-system,"Segoe UI",sans-serif;color:#f3efff;user-select:none}
  .as-bar *{box-sizing:border-box;margin:0;padding:0;font-family:inherit}
  .as-bar .tab{background:rgba(13,11,26,.85);border:1px solid rgba(255,255,255,.15);border-left:0;border-radius:0 12px 12px 0;
    padding:10px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:900;font-size:.75rem;backdrop-filter:blur(6px)}
  .as-bar .tab span{font-size:1.3rem}
  .as-bar .panel{display:none;background:rgba(13,11,26,.92);border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:10px;margin-left:6px;
    width:220px;max-height:70vh;overflow:auto;backdrop-filter:blur(6px);box-shadow:0 10px 30px rgba(0,0,0,.5)}
  .as-bar.open .panel{display:block}
  .as-bar h4{font-size:.85rem;font-weight:900;margin-bottom:2px}
  .as-bar .hint{font-size:.72rem;color:#a79fcf;margin-bottom:8px;line-height:1.35}
  .as-bar .chip{width:100%;display:flex;align-items:center;gap:8px;padding:7px 8px;margin-bottom:6px;border-radius:10px;cursor:pointer;
    background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:#f3efff;text-align:left;font-size:.82rem}
  .as-bar .chip .ico{font-size:1.2rem}
  .as-bar .chip .lv{margin-left:auto;font-size:.7rem;color:#a79fcf;white-space:nowrap}
  .as-bar .chip.on{background:rgba(255,210,74,.16);border-color:#ffd24a;box-shadow:0 0 0 1px #ffd24a inset}
  .as-bar .chip.on .lv{color:#ffd24a}
  .as-bar .chip:disabled{opacity:.45;cursor:not-allowed}
  .as-bar .shop{width:100%;margin-top:2px;padding:7px;border:0;border-radius:10px;background:#ffd24a;color:#0d0b1a;font-weight:900;cursor:pointer;font-size:.8rem}`;

  // Cycling skins (Code Breaker, Every Background) move to their next frame here.
  let lastSkins = "";
  function tickSkins() {
    const skins = gameSkins();
    const json = JSON.stringify(skins);
    if (json === lastSkins) return;
    const first = !lastSkins;
    lastSkins = json;
    if (first) return; // the game already loaded these
    try { window.applyArcadeSkins && window.applyArcadeSkins(skins); } catch (err) { console.warn("applyArcadeSkins failed", err); }
  }

  let bar = null;
  function mountBar() {
    if (bar || !currentGame || !document.body) return;
    tickSkins();
    setInterval(tickSkins, 500);
    const st = document.createElement("style");
    st.textContent = BAR_CSS;
    document.head.appendChild(st);
    bar = document.createElement("div");
    bar.className = "as-bar";
    bar.innerHTML = `<div class="tab" title="Your abilities"><span>⚡</span><b data-count></b></div><div class="panel"></div>`;
    document.body.appendChild(bar);
    // The game must not see these clicks (no shooting through the bar, no stolen focus).
    for (const ev of ["mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchend", "wheel", "contextmenu"]) {
      bar.addEventListener(ev, (e) => e.stopPropagation());
    }
    bar.addEventListener("click", (e) => {
      e.stopPropagation();
      const t = e.target.closest("[data-toggle], .tab, .shop");
      if (!t) return;
      if (t.classList.contains("tab")) { bar.classList.toggle("open"); return renderBar(); }
      if (t.classList.contains("shop")) { bar.classList.remove("open"); return open({ tab: ABILITY_TAB }); }
      const id = t.dataset.toggle;
      let msg = "";
      const save = update((s) => {
        const on = activeIds(currentGame, s);
        const a = ABILITIES.find((x) => x.id === id);
        s.active = s.active || {};
        if (on.includes(id)) { s.active[currentGame] = on.filter((x) => x !== id); msg = `${a.emoji} ${a.name} off`; }
        else if (on.length < ACTIVE_SLOTS) { s.active[currentGame] = [...on, id]; msg = `${a.emoji} ${a.name} on!`; }
        else { s.active[currentGame] = on; msg = `Only ${ACTIVE_SLOTS} at once — switch one off first`; }
      });
      toast(msg);
      abilitiesChanged(save);
    });
    // Another tab or the arcade page changed something.
    window.addEventListener("storage", (e) => { if (e.key === KEY) renderBar(); });
    renderBar();
  }

  function renderBar() {
    if (!bar) return;
    const save = load();
    const mine = ABILITIES.filter((a) => a.game === currentGame);
    const learned = mine.filter((a) => abilityLevel(a.id, save) > 0);
    const on = activeIds(currentGame, save);
    bar.querySelector("[data-count]").textContent = `${on.length}/${ACTIVE_SLOTS}`;
    if (!bar.classList.contains("open")) return;
    bar.querySelector(".panel").innerHTML = `<h4>⚡ Abilities</h4>
      <div class="hint">Tap to switch on or off. Up to ${ACTIVE_SLOTS} at once.</div>
      ${learned.length ? learned.map((a) => {
        const lv = abilityLevel(a.id, save), isOn = on.includes(a.id);
        return `<button class="chip ${isOn ? "on" : ""}" data-toggle="${esc(a.id)}" ${!isOn && on.length >= ACTIVE_SLOTS ? "disabled" : ""}
          title="${esc(effectText(a, lv))}"><span class="ico">${a.emoji}</span><span>${esc(a.name)}</span><span class="lv">${isOn ? "ON · " : ""}Lv ${lv}</span></button>`;
      }).join("") : `<div class="hint">You haven't learned any yet.</div>`}
      <button class="shop">🛒 Learn & upgrade</button>`;
  }

  let veil = null;

  function close() {
    if (!veil) return;
    veil.remove();
    veil = null;
    document.removeEventListener("keydown", swallowKeys, true);
    document.removeEventListener("keyup", swallowKeys, true);
  }

  // While the shop is open the game must not see WASD, Escape, space...
  function swallowKeys(e) {
    e.stopPropagation();
    if (e.type === "keydown" && e.key === "Escape") { e.preventDefault(); close(); }
    // The code box's own listeners never see keys (stopped above), so Enter is handled here.
    if (e.type === "keydown" && e.key === "Enter" && e.target && e.target.dataset && e.target.dataset.code !== undefined) {
      e.preventDefault();
      const go = veil && veil.querySelector("[data-redeem]");
      if (go) go.click();
    }
  }

  function open(opts = {}) {
    // Codes (and the secret corner in them) only live in the arcade's own shop, never in a game's.
    const cats = opts.categories || [...currencies.map(tabOf), ABILITY_TAB, ...SKIN_TABS, HERO_TAB, ...(currentGame ? [] : [CODES_TAB])];
    let codeMsg = "";
    let amount = 1;
    let tab = opts.tab && cats.includes(opts.tab) ? opts.tab : cats[0];
    style();
    close();
    try { document.exitPointerLock && document.pointerLockElement && document.exitPointerLock(); } catch {}

    veil = document.createElement("div");
    veil.className = "as-veil";
    veil.innerHTML = `<div class="as-box" role="dialog" aria-label="Shop">
      <div class="as-head"><h2>🛒 ${esc(opts.title || (currencies.length ? "SHOP" : "SKIN SHOP"))}</h2><span class="as-coins"></span><button class="as-x" data-close>✕</button></div>
      <p class="as-sub">${esc(opts.subtitle || "Spend the arcade coins you earn by playing (1 every 15 minutes). Buy it once, keep it forever. Gun and ability skins work in Monster Attack!, Buckshot Roulette and REBUILD. Backgrounds work there AND in Island Clash, Summoner Battles and Sketch Strike.")}</p>
      <div class="as-tabs"></div><div class="as-items"></div></div>`;
    document.body.appendChild(veil);
    document.addEventListener("keydown", swallowKeys, true);
    document.addEventListener("keyup", swallowKeys, true);

    const render = () => {
      const save = load();
      veil.querySelector(".as-coins").textContent = "🪙 " + coinText(save);
      veil.querySelector(".as-tabs").innerHTML = cats
        .map((c) => `<button data-tab="${esc(c)}" class="${c === tab ? "on" : ""}">${esc(c)}</button>`).join("");
      const box = veil.querySelector(".as-items");
      const cur = curFor(tab);
      box.style.display = cur ? "block" : "";
      if (cur) return renderCurrency(box, save, amount, cur);
      box.style.display = tab === ABILITY_TAB ? "block" : box.style.display;
      if (tab === ABILITY_TAB) return renderAbilities(box, save);
      if (tab === ACH_TAB) {   // 🏆 the achievements: done ones can be worn as your title
        const list = ACHIEVEMENT_IDS.map((id) => SHOP.Titles.find((t) => t.id === id)).filter(Boolean);
        const done = list.filter((t) => save.owned.includes(t.id)).length;
        box.innerHTML = `<div class="as-achsum">🏆 ${done} / ${list.length} achievements — yours forever once you have them</div>` + list.map((item) => {
          const owned = save.owned.includes(item.id), on = save.equipped.title === item.id;
          const action = on ? `<button class="as-now" disabled>✓ Using</button>`
            : owned ? `<button class="as-use" data-use="${item.id}">Use</button>`
            : `<small class="as-how"><b>How to get it:</b> ${esc(howToGet(item))}</small><button class="as-buy" disabled>🔒 Locked</button>`;
          return `<div class="as-item ${on ? "on" : ""} ${owned ? "ach-done" : ""}"><div class="as-sw">${owned ? "🏆" : "🔒"}</div><b>${esc(item.name)}</b>${action}</div>`;
        }).join("");
        return;
      }
      box.style.display = tab === CODES_TAB ? "block" : box.style.display;
      if (tab === CODES_TAB) {
        box.innerHTML = `<div class="as-code"><b>Got a code? Type it here.</b>
          <input data-code maxlength="24" placeholder="TYPE CODE..." autocomplete="off" spellcheck="false">
          <button data-redeem>Redeem</button><div class="msg">${esc(codeMsg)}</div>
          <div class="found">${codesFound(save)} / ${Object.keys(CODES).length} codes found</div>
          ${currentGame ? "" : `<button class="as-secret" data-secret tabindex="-1" aria-hidden="true"></button>`}</div>`;
        const inp = box.querySelector("[data-code]");
        setTimeout(() => inp.focus(), 0);
        return;
      }
      box.innerHTML = SHOP[tab].map((item) => {
        const slot = slotFor(tab, item.id);
        const owned = save.owned.includes(item.id);
        const on = save.equipped[slot] === item.id;
        const action = on && item.game ? `<button class="as-use" data-off="${item.id}">✓ Wearing · take off</button>`
          : on ? `<button class="as-now" disabled>✓ Using</button>`
          : owned ? `<button class="as-use" data-use="${item.id}">Use</button>`
          : item.secret ? `<small class="as-how"><b>How to get it:</b> ${esc(howToGet(item))}</small><button class="as-buy" disabled>🔒 Locked</button>`
          : `${item.orWin ? `<small class="as-how"><b>Or win it:</b> ${esc(item.orWin)}</small>` : ""}<button class="as-buy" data-buy="${item.id}" ${save.coins < priceOf(item, save) ? "disabled" : ""}>${priceOf(item, save) === 0 ? "🆓 FREE" : "🪙 " + priceOf(item, save)}</button>`;
        return `<div class="as-item ${on ? "on" : ""}">${preview(tab, item)}<b>${esc(item.name)}</b>${action}</div>`;
      }).join("");
    };

    veil.addEventListener("click", (e) => {
      const t = e.target.closest("button") || e.target;
      if (t === veil || t.dataset.close !== undefined) return close();
      if (t.dataset.tab) { tab = t.dataset.tab; amount = 1; return render(); }
      const currency = curFor(tab);
      if (t.dataset.q) { amount = +t.dataset.q; return render(); }
      if (t.dataset.trade !== undefined && currency) {
        let spent = 0;
        update((s) => {
          const n = Math.max(0, Math.min(tradeMax(currency, s), Math.floor(amount) || 0));
          if (n >= 1) {
            s.coins -= n; spent = n;
            const d = daily(s); d.trade[currentGame || "arcade"] = (d.trade[currentGame || "arcade"] || 0) + n;
            s.stats = s.stats || {}; s.stats.trades = (s.stats.trades || 0) + 1; // for the Medium Quests
          }
        });
        if (!spent) return render();
        try {
          currency.grant(spent * rateOf(currency));
          toast(`${currency.emoji} +${(spent * rateOf(currency)).toLocaleString()} ${currency.name}!`);
        } catch (err) {
          console.warn("currency grant failed, refunding", err);
          update((s) => { s.coins += spent; const d = daily(s); d.trade[currentGame || "arcade"] -= spent; });
          toast("Something went wrong — your coins were given back.");
        }
        amount = 1;
        try { opts.onChange && opts.onChange(load()); } catch (err) { console.warn(err); }
        return render();
      }
      // Invisible bottom-left corner of the Codes tab — only in the arcade's own shop (never in
      // a game's): opens the arcade's Hard Quest / Admin Panel.
      if (t.dataset.secret !== undefined) {
        if (!currentGame && typeof window.arcadeSecret === "function") { close(); window.arcadeSecret(); }
        return;
      }
      if (t.dataset.redeem !== undefined) {
        const r = redeem(veil.querySelector("[data-code]").value);
        codeMsg = r.msg;
        if (r.ok) toast(r.msg);
        try { opts.onChange && opts.onChange(load()); } catch (err) { console.warn(err); }
        return render();
      }
      if (t.dataset.lvl) {
        const a = ABILITIES.find((x) => x.id === t.dataset.lvl);
        let to = 0;
        const save = update((s) => {
          s.abilities = s.abilities || {};
          const lv = abilityLevel(a.id, s);
          if (a.secret || lv >= abilityMax(a) || s.coins < costFor(a, lv, s)) return;
          s.coins -= costFor(a, lv, s);
          // Read what's switched on BEFORE learning, and save it as the explicit list: otherwise
          // the "first 3 learned" default could let a newly learned ability push one out.
          const on = activeIds(a.game, s);
          s.abilities[a.id] = to = lv + 1;
          s.active = s.active || {};
          s.active[a.game] = !on.includes(a.id) && on.length < ACTIVE_SLOTS ? [...on, a.id] : on;
        });
        if (to) toast(`${a.emoji} ${a.name} is now level ${to}!`);
        abilitiesChanged(save);
        try { opts.onChange && opts.onChange(save); } catch (err) { console.warn(err); }
        return render();
      }
      if (t.dataset.off) {   // 🦸 take a Hero Skin off
        const save = update((s) => { delete s.equipped[slotFor(tab, t.dataset.off)]; });
        heroAt = 0;
        try { opts.onChange && opts.onChange(save); } catch (err) { console.warn(err); }
        return render();
      }
      const buyId = t.dataset.buy, useId = t.dataset.use;
      if (!buyId && !useId) return;
      const slot = tab === ACH_TAB ? "title" : slotFor(tab, buyId || useId);
      heroAt = 0;
      let bought = null;
      const save = update((s) => {
        if (buyId) {
          const item = find(tab, buyId);
          if (item.secret || s.coins < priceOf(item, s) || s.owned.includes(item.id)) return;
          s.coins -= priceOf(item, s);
          s.owned.push(item.id);
          s.equipped[slot] = item.id;
          bought = item;
        } else {
          s.equipped[slot] = useId;
        }
      });
      if (justF2P) { justF2P = false; toast("👾 FREE TO PLAY MONSTER! You collected every free item — title unlocked!"); }
      else if (!announceChampion() && bought) toast(`🎉 You got ${bought.name}!`);
      const skins = shareSkins(save);
      bgAt = 0;   // games painting bgSkin() pick the new background on the very next frame
      try { window.applyArcadeSkins && window.applyArcadeSkins(skins); } catch (err) { console.warn("applyArcadeSkins failed", err); }
      window.dispatchEvent(new CustomEvent("arcade-skins-changed", { detail: skins }));
      try { opts.onChange && opts.onChange(save); } catch (err) { console.warn(err); }
      render();
    });

    veil.addEventListener("input", (e) => {
      const currency = curFor(tab);
      if (e.target.dataset.amount === undefined || !currency) return;
      amount = +e.target.value;
      const save = load();
      const n = Math.max(0, Math.min(tradeMax(currency, save), Math.floor(amount) || 0));
      veil.querySelector(".as-cur .get").textContent = `= ${currency.emoji} ${(n * rateOf(currency)).toLocaleString()}`;
      const go = veil.querySelector("[data-trade]");
      go.textContent = `Trade 🪙 ${n}`;
      go.disabled = n < 1;
    });

    render();
  }

  // ---------------------------------------------------------------- 🎃 Halloween candy (other games)
  // Monster Attack! runs the Halloween event; REBUILD, Track Run and Buckshot only add (or, against
  // the Grim Reaper, take) candy. Same keys, same dates and same force switch as its EVENTS.
  const halloween = {
    on(d = new Date()) {
      try {
        const f = localStorage.getItem("monster_attack_event_force");
        if (f === "off") return false;
        if (f) return f === "halloween";
        if (localStorage.getItem("monster_attack_event_pick") === "harvest") return false;   // 🍂 Autumn Harvest is on too in October — and it's the one picked
      } catch {}
      return d.getMonth() === 9 || (d.getMonth() === 10 && d.getDate() <= 7);
    },
    year: () => new Date().getFullYear(),
    num(k) { try { return Math.max(0, parseInt(localStorage.getItem(k)) || 0); } catch { return 0; } },
    candy() { return this.num("monster_attack_candy"); },
    /** Add n candy (or take it away, if n < 0 — never below 0). Taking does not lower pass progress. Returns the change. */
    addCandy(n) {
      if (!this.on() || !n) return 0;
      const have = this.candy(), next = Math.max(0, have + Math.round(n));
      try {
        localStorage.setItem("monster_attack_candy", String(next));
        if (n > 0) { const k = "monster_attack_hw_earned_" + this.year(); localStorage.setItem(k, String(this.num(k) + Math.round(n))); }
      } catch { return 0; }
      return next - have;
    },
    /** 🍥 Owning the Master of Rolls title (Mr Roll's drop): +3% candy. */
    rollMaster() { return this.ownsTitle("rollmaster"); },
    /** 🏅 Owning the Master of Candy Grinding title (Mr Blob's drop): +10% candy. */
    candyGrinder() { return this.ownsTitle("candygrinder"); },
    ownsTitle(id) { try { return (JSON.parse(localStorage.getItem(KEY) || "{}").owned || []).indexOf(id) > -1; } catch { return false; } },
    /** Candy for a win: `base`, +3% with the Master of Rolls, +10% with Candy Grinding. Returns what was given (0 outside Halloween). */
    winCandy(base) { return this.addCandy(Math.round(base * (1 + (this.rollMaster() ? 0.03 : 0) + (this.candyGrinder() ? 0.1 : 0)))); },
    // Each other game's Halloween reward can be won ONCE per year's event (REBUILD's first win, Track
    // Run's first win, beating Buckshot's Grim Reaper).
    onceKey: (game) => "monster_attack_hw_once_" + game + "_" + new Date().getFullYear(),
    claimed(game) { try { return localStorage.getItem(this.onceKey(game)) === "1"; } catch { return true; } },
    /** winCandy, but only the first time for `game` this Halloween. Returns what was given. */
    winCandyOnce(game, base) {
      if (!this.on() || this.claimed(game)) return 0;
      const n = this.winCandy(base);
      if (n > 0) try { localStorage.setItem(this.onceKey(game), "1"); } catch {}
      return n;
    },
  };

  // ---------------------------------------------------------------- 💘 Valentine's hearts (other games)
  // Monster Attack! runs the Valentine's event (1 – 21 Feb); REBUILD, Summoner Battles, Sketch Strike and
  // Buckshot add (or, when 💘 Cupid deals in Buckshot and wins, take) 💖 hearts. Same keys, dates and force switch.
  const valentine = {
    on(d = new Date()) {
      try {
        const f = localStorage.getItem("monster_attack_event_force");
        if (f === "off") return false;
        if (f) return f === "valentine";
      } catch {}
      return d.getMonth() === 1 && d.getDate() <= 21;
    },
    year: () => new Date().getFullYear(),
    num(k) { try { return Math.max(0, parseInt(localStorage.getItem(k)) || 0); } catch { return 0; } },
    hearts() { return this.num("monster_attack_hearts"); },
    /** Add n hearts (or take them, if n < 0 — never below 0). Taking does not lower pass progress. Returns the change. */
    addHearts(n) {
      if (!this.on() || !n) return 0;
      const have = this.hearts(), next = Math.max(0, have + Math.round(n));
      try {
        localStorage.setItem("monster_attack_hearts", String(next));
        if (n > 0) { const k = "monster_attack_vl_earned_" + this.year(); localStorage.setItem(k, String(this.num(k) + Math.round(n))); }
      } catch { return 0; }
      return next - have;
    },
    onceKey: (game) => "monster_attack_vl_once_" + game + "_" + new Date().getFullYear(),
    claimed(game) { try { return localStorage.getItem(this.onceKey(game)) === "1"; } catch { return true; } },
    /** n hearts, but only the first time for `game` this Valentine's. Returns what was given. */
    winHeartsOnce(game, n) {
      if (!this.on() || this.claimed(game)) return 0;
      const got = this.addHearts(n);
      if (got > 0) try { localStorage.setItem(this.onceKey(game), "1"); } catch {}
      return got;
    },
  };

  // ---------------------------------------------------------------- 🌸 ☀️ 🍂 the three seasons (other games)
  // Spring Fling (20 Mar – 30 Apr), Summer Solstice (20 Jun – 31 Jul) and Autumn Harvest (22 Sep – 7 Nov) run in
  // Monster Attack!; the other games give their 🌸 petals / 🐚 shells / 🌰 acorns through these helpers. Same keys,
  // dates and switches as Monster Attack!: monster_attack_event_force (one event, or "off"), and in October, when
  // 🎃 Halloween and 🍂 Autumn Harvest are both on, monster_attack_event_pick = "harvest" plays the harvest.
  const SEASONS = {
    spring:  { id: "spring", key: "sf", name: "Spring Fling", emoji: "🌸", cur: "petals", curEmoji: "🌸", dates: "20 March – 30 April",
               boss: "Blossom the Bunny", bossEmoji: "🐰", bossId: "blossom",
               coins: 1000, pct: 10, days: 7, door: "Garden Gate", doorEmoji: "🌷", token: { emoji: "🥕", name: "Golden Carrot", many: "Golden Carrots" },
               by: (d) => (d.getMonth() === 2 && d.getDate() >= 20) || d.getMonth() === 3 },
    summer:  { id: "summer", key: "ss", name: "Summer Solstice", emoji: "☀️", cur: "shells", curEmoji: "🐚", dates: "20 June – 31 July",
               boss: "Sunbeam the Dragon", bossEmoji: "🐲", bossId: "sunbeam",
               coins: 1500, pct: 20, days: 14, door: "Beach Ball", doorEmoji: "🏐", token: { emoji: "🍍", name: "Golden Pineapple", many: "Golden Pineapples" },
               by: (d) => (d.getMonth() === 5 && d.getDate() >= 20) || d.getMonth() === 6 },
    harvest: { id: "harvest", key: "ah", name: "Autumn Harvest", emoji: "🍂", cur: "acorns", curEmoji: "🌰", dates: "22 September – 7 November",
               boss: "Harvest the Witch", bossEmoji: "🧙‍♀️", bossId: "witch",
               coins: 1200, pct: 15, days: 7, door: "Harvest Hoedown", doorEmoji: "🤠", token: { emoji: "🌽", name: "Golden Corn", many: "Golden Corn" },
               by: (d) => (d.getMonth() === 8 && d.getDate() >= 22) || d.getMonth() === 9 || (d.getMonth() === 10 && d.getDate() <= 7) },
  };
  for (const sea of Object.values(SEASONS)) Object.assign(sea, {
    on(d = new Date()) {
      try {
        const f = localStorage.getItem("monster_attack_event_force");
        if (f === "off") return false;
        if (f) return f === sea.id;
      } catch {}
      return sea.by(d) && !(sea.id === "harvest" && halloween.on(d));
    },
    year: () => new Date().getFullYear(),
    num(k) { try { return Math.max(0, parseInt(localStorage.getItem(k)) || 0); } catch { return 0; } },
    have() { return this.num("monster_attack_" + sea.cur); },
    /** Add n (or take, if n < 0 — never below 0). Taking does not lower pass progress. Returns the change. */
    add(n) {
      if (!this.on() || !n) return 0;
      const have = this.have(), next = Math.max(0, have + Math.round(n));
      try {
        localStorage.setItem("monster_attack_" + sea.cur, String(next));
        if (n > 0) { const k = `monster_attack_${sea.key}_earned_` + this.year(); localStorage.setItem(k, String(this.num(k) + Math.round(n))); }
      } catch { return 0; }
      return next - have;
    },
    onceKey: (game) => `monster_attack_${sea.key}_once_${game}_` + new Date().getFullYear(),
    claimed(game) { try { return localStorage.getItem(this.onceKey(game)) === "1"; } catch { return true; } },
    /** n, but only the first time for `game` this season. Returns what was given. */
    winOnce(game, n) {
      if (!this.on() || this.claimed(game)) return 0;
      const got = this.add(n);
      if (got > 0) try { localStorage.setItem(this.onceKey(game), "1"); } catch {}
      return got;
    },
  });
  // The special items (🥕 🍍 🌽), the doors and the coin boost are shared by every game in the arcade.
  for (const sea of Object.values(SEASONS)) Object.assign(sea, {
    tokenKey: `monster_attack_${sea.key}_token`,
    tokens() { return this.num(this.tokenKey); },
    addTokens(n) { try { localStorage.setItem(this.tokenKey, String(Math.max(0, this.tokens() + Math.round(n)))); } catch {} return this.tokens(); },
    spend(n) { if (!(n > 0) || this.tokens() < n) return false; this.addTokens(-n); return true; },
    /** The door in `game`: open once a day (your own date). true = you just walked through it. */
    doorKey: (game) => `monster_attack_${sea.key}_door_${game}`,
    doorOpen(game, d = new Date()) { try { return localStorage.getItem(this.doorKey(game)) !== d.toDateString(); } catch { return false; } },
    useDoor(game, d = new Date()) {
      if (!this.doorOpen(game, d)) return false;
      try { localStorage.setItem(this.doorKey(game), d.toDateString()); } catch { return false; }
      this.addTokens(1); return true;
    },
    /** Beat the boss: more coins from everything for a week or two (a smaller boost never replaces a bigger one). */
    startBoost(now = Date.now()) {
      const b = seasonBoost(now); if (b && b.pct > sea.pct) return false;
      try { localStorage.setItem("monster_attack_season_boost", JSON.stringify({ pct: sea.pct, until: now + sea.days * 86400000, ev: sea.id })); } catch { return false; }
      return true;
    },
  });
  /** { pct, until, ev } while a season's coin boost is running, else null. */
  function seasonBoost(now = Date.now()) {
    try { const b = JSON.parse(localStorage.getItem("monster_attack_season_boost") || "null"); return b && b.pct > 0 && b.until > now ? b : null; } catch { return null; }
  }
  /** n coins, with the boost on top. */
  const seasonCoins = (n) => { const b = seasonBoost(); return b && n > 0 ? n + Math.round(n * b.pct / 100) : n; };
  function seasonBoostText(what = "🪙 coins") {
    const b = seasonBoost(); if (!b) return "";
    const h = Math.ceil((b.until - Date.now()) / 3600000);
    return `📈 +${b.pct}% ${what} — ${h >= 48 ? Math.ceil(h / 24) + " days" : h + (h === 1 ? " hour" : " hours")} left`;
  }
  /** The season that is on now, or null. */
  const seasonNow = (d) => Object.values(SEASONS).find((x) => x.on(d)) || null;
  /** A game's once-a-season win: n of the season's currency → the words to show ("" when there is nothing to give). */
  function seasonWin(game, n) {
    const x = seasonNow(), got = x ? x.winOnce(game, n) : 0;
    return got > 0 ? `${x.emoji} +${got} ${x.curEmoji} ${x.cur} for your ${x.name} win! (one time only)` : "";
  }

  window.ArcadeShop = {
    halloween, valentine, SEASONS, seasonNow, seasonWin, seasonBoost, seasonCoins, seasonBoostText, unlockBuilder, builderSecret, unlockMystery, unlockMechShooter, robotMinion, mechShooter, BOTS, foundBot, botsFound, botMission, startBotMission, BOT_WARS, botWarReady, botWarOpen, botWarsWon, winBotWar, loseBotWar, botKing,
    SHOP, SLOT, SKIN_TABS, SECONDS_PER_COIN, RAINBOW,
    find, load, update, gameSkins, bgSkin, shareSkins, HERO_TAB, earnHero, heroSkin, bossDrop, open, close, toast, registerCurrency, earnTitle,
    howToGet, ACHIEVEMENT_IDS, PUMPKIN_PARTS, pumpkinLook, pumpkinSVG, avatarHTML, setAvatarCustom,
    AVATAR_PARTS, avatarLook, avatarSVG, setAvatarPart,
    ABILITIES, ABILITY_TAB, ABILITY_MAX, abilityMax, abilityLevel, abilityValue,
    setGame: (g) => {
      currentGame = g;
      if (document.body) mountBar();
      else document.addEventListener("DOMContentLoaded", mountBar, { once: true });
    },
    CAPS, daily, playLeft, tradeLeft, bugsLeft, isInf, coinText, CHAMPION_STREAK, announceChampion, FREE_ITEMS,
    ACTIVE_SLOTS, activeIds, CODES_TAB, ACH_TAB, grantSecretReward, CODES, SECRET_ITEMS, abilitiesChanged, redeem, codesFound, codeCount: () => Object.keys(CODES).length,
    abilityLevels: () => ({ ...(load().abilities || {}) }),
    isOpen: () => !!veil,
  };
})();

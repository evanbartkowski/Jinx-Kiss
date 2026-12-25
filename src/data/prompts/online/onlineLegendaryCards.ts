import { PromptItem } from '../../../types/game';
import { ONLINE_UNHINGED_LEGENDARY_CARDS } from '../unhinged';

/**
 * ONLINE RARE LEGENDARY CARDS
 * Super rare, unforgettable high-voltage Legendary prompts designed for remote video & voice sessions.
 * Each card features `isLegendary: true`, `rarity: 'legendary'`, and an epic `legendaryTitle`.
 */
export const ONLINE_LEGENDARY_CARDS: PromptItem[] = [
  ...ONLINE_UNHINGED_LEGENDARY_CARDS,
  // ==========================================
  // 1. KIDS CATEGORY
  // ==========================================
  {
    id: 'on-leg-kids-1',
    gameId: 'truth-or-dare',
    category: 'easy',
    type: 'dare',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY ROBOT OVERLORD ★',
    text: "The Cyber Emperor: For the next 3 rounds on call, you are a defective robot from the year 3000! You must only speak in beep-boop robot sounds and robotic head turns, and everyone must salute your camera before addressing you!"
  },
  {
    id: 'on-leg-kids-2',
    gameId: 'would-you-rather',
    category: 'easy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY SHOWDOWN ★',
    text: "Would you rather have a real-life Pikachu follow you on webcam everywhere you go OR have your entire room turn into a zero-gravity bounce house every Saturday?",
    optionA: "Webcam Pikachu companion",
    optionB: "Zero-gravity bounce house room"
  },

  // ==========================================
  // 2. EASY CATEGORY
  // ==========================================
  {
    id: 'on-leg-easy-1',
    gameId: 'dare-roulette',
    category: 'easy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY LIVESTREAM PITCH ★',
    text: "The 60-Second Shark Tank: Grab the nearest completely ordinary object on your desk (a pen, a cable, a mug). Deliver an impassioned, high-octane 60-second venture capital sales pitch to the call explaining why this item is worth $10,000,000!",
    forfeit: "Drink 2 sips of your beverage on camera"
  },
  {
    id: 'on-leg-easy-2',
    gameId: 'truth-or-dare',
    category: 'easy',
    type: 'truth',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY CONFESSION ★',
    text: "The Phantom Search: What is the single weirdest late-night Google query you typed while completely sleep-deprived in bed that you immediately erased in embarrassment the next morning?"
  },

  // ==========================================
  // 3. MEDIUM CATEGORY
  // ==========================================
  {
    id: 'on-leg-med-1',
    gameId: 'truth-or-dare',
    category: 'medium',
    type: 'dare',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY DESKTOP ROULETTE ★',
    text: "The Screen-Share Showcase: Screen-share your full computer screen for 30 seconds straight! Open your Spotify 'On Repeat' and your most recent 3 YouTube search queries with zero explanations allowed!"
  },
  {
    id: 'on-leg-med-2',
    gameId: 'hot-takes',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY DIGITAL TRIAL ★',
    text: "Your habits in voice chat reveal more about your personality than your social media profile does.",
    discussionPrompt: "Which call habit tells you the most about someone?"
  },

  // ==========================================
  // 4. EXTREME CATEGORY
  // ==========================================
  {
    id: 'on-leg-ext-1',
    gameId: 'truth-or-dare',
    category: 'extreme',
    type: 'dare',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY REMOTE HIGH-STAKES ★',
    text: "The Group Chat Hostage: Unmute your mic. The group has 45 seconds to collaboratively draft a 1-sentence completely unhinged text message. You must copy-paste it directly to your most recent contact on Instagram or WhatsApp and show proof on webcam!"
  },
  {
    id: 'on-leg-ext-2',
    gameId: 'truth-or-sip',
    category: 'extreme',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY REVELATION ★',
    text: "The Vault of Secrets: Reveal the single deepest secret you have ever kept from someone currently in this call. If you refuse to answer, you must chug your entire beverage live on webcam!",
    forfeit: "Down your entire drink"
  },

  // ==========================================
  // 6. COUPLES CATEGORY
  // ==========================================
  {
    id: 'on-leg-cpl-1',
    gameId: 'truth-or-dare',
    category: 'couples',
    type: 'dare',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY ETERNAL PROMISE ★',
    text: "The Candlelit Confession: Move your webcam close, lower your room lighting, look deeply into my eyes on screen, and speak from your soul: What is the exact promise you make to my heart, no matter how much distance or time separates us?"
  },
  {
    id: 'on-leg-cpl-2',
    gameId: 'truth-or-sip',
    category: 'couples',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY SOULMATE TRUTH ★',
    text: "The Electric Spark: Describe the exact moment during our late-night calls or messages when you realized that I was not just another person in your life, but the only person you wanted forever.",
    forfeit: "Send an audio love letter before going to sleep"
  },

  // ==========================================
  // 7. 18+ CATEGORY
  // ==========================================
  {
    id: 'on-leg-18-1',
    gameId: 'truth-or-dare',
    category: 'spicy',
    type: 'truth',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY ADULT SANCTUM ★',
    text: "The Forbidden Fantasy: Confess the most intense, taboo, or unconventional sexual scenario you have ever dreamed of, including exactly what environment, dialogue, and roles would make it unforgettable."
  },
  {
    id: 'on-leg-18-2',
    gameId: 'dare-roulette',
    category: 'spicy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY MIDNIGHT DARE ★',
    text: "The Audio Siren: Mute all other participants. Lean directly into your microphone and deliver a 45-second uncensored erotic monologue describing exactly what you crave late at night when nobody is watching.",
    forfeit: "Take 3 heavy penalty drinks"
  },
  {
    id: 'on-leg-spicy-2',
    gameId: 'truth-or-sip',
    category: "spicy",
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: '★ LEGENDARY CARNAL TRUTH ★',
    text: "The Ultimate Arousal: Name the single person in this call who turns you on the most, and describe in explicit, heart-pounding detail what you would do to them if they unlocked your door right now.",
    forfeit: "Take 3 massive penalty drinks"
  },
  {
    id: 'on-leg-editorial-spicy-truth', gameId: 'truth-or-dare', category: 'spicy', type: 'truth', playMode: 'online',
    isLegendary: true, rarity: 'legendary', legendaryTitle: 'LEGENDARY FLIRTING GLITCH',
    text: 'Tell the call about a typo or misheard word that sent a flirty conversation in a completely different direction. What did you mean, and did the accident help?'
  },
  {
    id: 'on-leg-editorial-spicy-dare', gameId: 'truth-or-dare', category: 'spicy', type: 'dare', playMode: 'online',
    isLegendary: true, rarity: 'legendary', legendaryTitle: 'LEGENDARY SPACE TRANSMISSION',
    text: 'With a willing player, play two space captains trying to invite each other on a date through a terrible connection. The call supplies one absurd misunderstanding you must make romantic.'
  },
  // ==========================================
  // 8. COVERAGE FOR ALL REMAINING ONLINE GAMES
  // ==========================================
  {
    id: 'on-leg-nhie-1',
    gameId: 'never-have-i-ever',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY CALL CONFESSION',
    text: 'Never have I ever dramatically typed out an entire essay in Discord chat, panicked halfway through, and replaced it with a single thumbs-up emoji.'
  },
  {
    id: 'on-leg-nhie-2',
    gameId: 'never-have-i-ever',
    category: 'easy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY MIC MOMENT',
    text: 'Never have I ever kept speaking passionately for a full minute before realizing my headset was physically muted the whole time.'
  },
  {
    id: 'on-leg-rf-1',
    gameId: 'red-flag-green-flag',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY JUDGMENT CALL',
    text: 'They keep 97 browser tabs open while screen-sharing and confidently claim every single tab is "load-bearing research."'
  },
  {
    id: 'on-leg-rf-2',
    gameId: 'red-flag-green-flag',
    category: 'spicy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY CHEMISTRY CHECK',
    text: 'They remember an offhand meme you laughed at two weeks ago and drop the sequel right before your workday ends.'
  },
  {
    id: 'on-leg-pad-1',
    gameId: 'point-and-drink',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY LOBBY CALLOUT',
    text: 'Who on this call is most likely to swear they are leaving in five minutes and still be arguing about pizza toppings two hours later?'
  },
  {
    id: 'on-leg-mlt-1',
    gameId: 'most-likely-to',
    category: 'easy',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY GROUP CONSENSUS',
    text: 'Who on this call is most likely to accidentally share their entire Spotify wrapped playlist mid-presentation?'
  },
  {
    id: 'on-leg-cf-1',
    gameId: 'confessions',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY VAULT DROP',
    text: 'Confess the most hilarious text message autocorrect disaster you sent online that completely reversed what you meant to say.'
  },
  {
    id: 'on-leg-hs-1',
    gameId: 'hot-seat',
    category: 'medium',
    playMode: 'online',
    isLegendary: true,
    rarity: 'legendary',
    legendaryTitle: 'LEGENDARY INTERROGATION',
    text: 'Defend the single most questionable bookmark or pinned chat message sitting in your browser right now in under 30 seconds!'
  }
];


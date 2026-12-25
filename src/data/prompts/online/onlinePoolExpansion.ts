import { PromptItem } from '../../../types/game';

/**
 * Curated expansion cards topping up the thinnest online pools
 * (especially truth-or-dare/kids dares and spicy across all games).
 */
export const ONLINE_POOL_EXPANSION: PromptItem[] = [
  // TRUTH OR DARE - KIDS (had only 1 dare!)
  { id: 'exp-on-tod-kids-d1', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'dare', text: 'Hold the nearest colorful pen up to your webcam and pitch it as a magic wizard wand for 15 seconds.' },
  { id: 'exp-on-tod-kids-d2', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'dare', text: 'Switch your camera pose into a dramatic superhero statue every time someone says your first name for one round.' },
  { id: 'exp-on-tod-kids-d3', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'dare', text: 'Type a goofy animal riddle in the call chat using only emojis for the group to decode.' },
  { id: 'exp-on-tod-kids-d4', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'dare', text: 'Make up a triumphant sports-announcer call describing someone sipping water on camera.' },
  { id: 'exp-on-tod-kids-d5', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'dare', text: 'Show the coolest mug, notebook, or plushie within reach of your desk and give it a fancy museum name.' },
  { id: 'exp-on-tod-kids-t1', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'truth', text: 'What is the funniest accidental background photobomb that ever happened during a video call?' },
  { id: 'exp-on-tod-kids-t2', gameId: 'truth-or-dare', category: 'easy', playMode: 'online', type: 'truth', text: 'If you could install one giant arcade button on your desk to trigger any silly sound effect, what plays?' },

  // NEVER HAVE I EVER - SPICY (was 4)
  { id: 'exp-on-nhie-spicy-1', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever turned on a desk lamp and adjusted my webcam angle twice for one specific call.' },
  { id: 'exp-on-nhie-spicy-2', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever re-read a playful DM thread with a huge grin ten minutes after logging off.' },
  { id: 'exp-on-nhie-spicy-3', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever carefully timed a song post on my story hoping one exact person clicked it.' },
  { id: 'exp-on-nhie-spicy-4', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever hovered over a typing indicator and deleted my boldest sentence three times.' },
  { id: 'exp-on-nhie-spicy-5', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever pretended to grab headphones just to check how I looked in the camera preview.' },
  { id: 'exp-on-nhie-spicy-6', gameId: 'never-have-i-ever', category: 'spicy', playMode: 'online', text: 'Never have I ever kept a late-night voice call going two hours past bedtime because the banter hit right.' },

  // WOULD YOU RATHER - SPICY (was 5)
  { id: 'exp-on-wyr-spicy-1', gameId: 'would-you-rather', category: 'spicy', playMode: 'online', text: 'Would you rather receive a surprise midnight voice memo compliment or a custom neon playlist link?', optionA: 'Surprise midnight voice memo compliment', optionB: 'Custom neon playlist link' },
  { id: 'exp-on-wyr-spicy-2', gameId: 'would-you-rather', category: 'spicy', playMode: 'online', text: 'Would you rather spend an evening swapping bold hot takes on webcam or playing late-night co-op trivia?', optionA: 'Bold hot takes on webcam', optionB: 'Late-night co-op trivia banter' },
  { id: 'exp-on-wyr-spicy-3', gameId: 'would-you-rather', category: 'spicy', playMode: 'online', text: 'Would you rather accidentally double-tap a three-year-old story highlight or send an emoji to the wrong chat?', optionA: 'Double-tap a three-year-old highlight', optionB: 'Send an emoji to the wrong chat' },
  { id: 'exp-on-wyr-spicy-4', gameId: 'would-you-rather', category: 'spicy', playMode: 'online', text: 'Would you rather always deliver the funniest caption in chat or always read the room vibe perfectly on mic?', optionA: 'Funniest caption in chat', optionB: 'Read the room vibe perfectly on mic' },
  { id: 'exp-on-wyr-spicy-5', gameId: 'would-you-rather', category: 'spicy', playMode: 'online', text: 'Would you rather go on a spontaneous virtual coffee chat with zero small talk or plan a movie watch party?', optionA: 'Zero-small-talk virtual coffee chat', optionB: 'Planned movie watch party' },

  // DARE ROULETTE - SPICY (was 5)
  { id: 'exp-on-dr-spicy-1', gameId: 'dare-roulette', category: 'spicy', playMode: 'online', text: 'Turn your voice into a dramatic movie trailer narrator introducing the last person who spoke in chat.' },
  { id: 'exp-on-dr-spicy-2', gameId: 'dare-roulette', category: 'spicy', playMode: 'online', text: 'Drop your smoothest completely original two-line compliment directly into the call chat box.' },
  { id: 'exp-on-dr-spicy-3', gameId: 'dare-roulette', category: 'spicy', playMode: 'online', text: 'Angle your camera slightly cooler, smile like a Bond villain, and share your signature Friday motto.' },
  { id: 'exp-on-dr-spicy-4', gameId: 'dare-roulette', category: 'spicy', playMode: 'online', text: 'Queue a ten-second clip of the ultimate confidence-boost track into your mic and vibe unapologetically.' },
  { id: 'exp-on-dr-spicy-5', gameId: 'dare-roulette', category: 'spicy', playMode: 'online', text: 'Read your own chat bio aloud as if announcing the headline act at a sold-out festival.' },

  // MOST LIKELY TO - SPICY (was 4)
  { id: 'exp-on-mlt-spicy-1', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to turn a simple study check-in into a four-hour banter marathon?' },
  { id: 'exp-on-mlt-spicy-2', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to post one mysterious sunset photo and keep twenty people guessing?' },
  { id: 'exp-on-mlt-spicy-3', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to win over a whole Discord lobby using strictly well-timed GIFs?' },
  { id: 'exp-on-mlt-spicy-4', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to casually drop a bold compliment and immediately pretend to go AFK?' },
  { id: 'exp-on-mlt-spicy-5', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to start a trend of matching server icons purely for the drama?' },
  { id: 'exp-on-mlt-spicy-6', gameId: 'most-likely-to', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to have the most electric voice-chat storytelling rhythm?' },

  // HOT SEAT - SPICY (was 4)
  { id: 'exp-on-hs-spicy-1', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'What texting habit makes you instantly grin before you even finish reading the notification preview?' },
  { id: 'exp-on-hs-spicy-2', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'What is the boldest reply you ever typed out on a watch party thread and actually hit enter on?' },
  { id: 'exp-on-hs-spicy-3', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'Which webcam lighting setup or song makes you feel instantly unstoppable on a Friday stream?' },
  { id: 'exp-on-hs-spicy-4', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'If you had to rate your own playful banter skills out of ten, which chat moment backs up your score?' },
  { id: 'exp-on-hs-spicy-5', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'What tiny voice-call quirk catches your ear right away in a good way?' },
  { id: 'exp-on-hs-spicy-6', gameId: 'hot-seat', category: 'spicy', playMode: 'online', text: 'Which playlist mood instantly turns a sleepy Discord night into peak chaos?' },

  // POINT AND DRINK - SPICY (was 5)
  { id: 'exp-on-pad-spicy-1', gameId: 'point-and-drink', category: 'spicy', playMode: 'online', text: 'Who on this call always joins five minutes late looking suspiciously camera-ready?' },
  { id: 'exp-on-pad-spicy-2', gameId: 'point-and-drink', category: 'spicy', playMode: 'online', text: 'Who on this call sends the smoothest sarcastic one-liners in text chat while muted?' },
  { id: 'exp-on-pad-spicy-3', gameId: 'point-and-drink', category: 'spicy', playMode: 'online', text: 'Who on this call drops the most intriguing cryptic story captions with zero follow-up?' },
  { id: 'exp-on-pad-spicy-4', gameId: 'point-and-drink', category: 'spicy', playMode: 'online', text: 'Who on this call is most likely to blush immediately when everyone turns cameras on?' },
  { id: 'exp-on-pad-spicy-5', gameId: 'point-and-drink', category: 'spicy', playMode: 'online', text: 'Who on this call would crush a late-night radio advice show without breaking a sweat?' },

  // TRUTH OR SIP - SPICY (was 6)
  { id: 'exp-on-tos-spicy-1', gameId: 'truth-or-sip', category: 'spicy', playMode: 'online', text: 'What is the boldest story reply you sent this year that turned out way better than expected?', forfeit: 'Take a sip on camera.' },
  { id: 'exp-on-tos-spicy-2', gameId: 'truth-or-sip', category: 'spicy', playMode: 'online', text: 'Have you ever stayed online with your status set to idle waiting for one specific notification?', forfeit: 'Take a sip on camera.' },
  { id: 'exp-on-tos-spicy-3', gameId: 'truth-or-sip', category: 'spicy', playMode: 'online', text: 'What emoji combination do you treat as your secret weapon when banter heats up?', forfeit: 'Take a sip on camera.' },
  { id: 'exp-on-tos-spicy-4', gameId: 'truth-or-sip', category: 'spicy', playMode: 'online', text: 'What is your fastest green-flag detector on someone’s music or watch-party taste?', forfeit: 'Take a sip on camera.' },

  // HOT TAKES - SPICY (was 6)
  { id: 'exp-on-ht-spicy-1', gameId: 'hot-takes', category: 'spicy', playMode: 'online', text: 'Sending a curated song link speaks louder than a three-paragraph late-night text.', discussionPrompt: 'What song is your ultimate opener?' },
  { id: 'exp-on-ht-spicy-2', gameId: 'hot-takes', category: 'spicy', playMode: 'online', text: 'Turning on a camera unprompted with chaotic confidence is peak Discord charm.', discussionPrompt: 'Cameras always on or audio-only mystique?' },
  { id: 'exp-on-ht-spicy-3', gameId: 'hot-takes', category: 'spicy', playMode: 'online', text: 'Banter over a chaotic co-op match reveals chemistry faster than ten coffee chats.', discussionPrompt: 'Which co-op game tests patience best?' },
  { id: 'exp-on-ht-spicy-4', gameId: 'hot-takes', category: 'spicy', playMode: 'online', text: 'Double-texting with zero apology radiates way stronger confidence than playing cool.', discussionPrompt: 'Agree or stay mysterious?' },

  // CONFESSIONS - SPICY (was 6)
  { id: 'exp-on-cf-spicy-1', gameId: 'confessions', category: 'spicy', playMode: 'online', text: 'Share the smoothest meme or reaction GIF you ever deployed to rescue an awkward chat.' },
  { id: 'exp-on-cf-spicy-2', gameId: 'confessions', category: 'spicy', playMode: 'online', text: 'Confess the longest you kept a tab open trying to decode what one playful text really meant.' },
  { id: 'exp-on-cf-spicy-3', gameId: 'confessions', category: 'spicy', playMode: 'online', text: 'Admit the exact voice-call compliment that lived rent-free in your head all week.' },
  { id: 'exp-on-cf-spicy-4', gameId: 'confessions', category: 'spicy', playMode: 'online', text: 'Share a time you laughed on mute so hard your webcam gave the entire secret away.' },

  // RED FLAG / GREEN FLAG - SPICY (was 7)
  { id: 'exp-on-rf-spicy-1', gameId: 'red-flag-green-flag', category: 'spicy', playMode: 'online', text: 'They reply to your watch-party link with a timestamped list of their favorite funny moments.' },
  { id: 'exp-on-rf-spicy-2', gameId: 'red-flag-green-flag', category: 'spicy', playMode: 'online', text: 'They keep read receipts turned off yet somehow reply within thirty seconds to every joke.' },
  { id: 'exp-on-rf-spicy-3', gameId: 'red-flag-green-flag', category: 'spicy', playMode: 'online', text: 'They drop a confident "hop on voice for ten minutes" invite right before your night wraps up.' },
];

// Occasion templates. Each one is a full starting design the user can edit.

export const OCCASIONS = {
  birthday: {
    label: 'Birthday',
    coverTitle: 'Happy Birthday!',
    coverSubtitle: 'Make a wish',
    message: 'Wishing you a day full of laughter, cake and everything you love.',
    signoff: 'With love,',
    colors: { paper: '#fff6e9', accent: '#ff6b6b', ink: '#3b2a4a' },
    popIcon: '🎂', scene: 'balloons', pattern: 'confetti', font: 'Georgia',
  },
  partytime: {
    label: 'Party time',
    coverTitle: 'Let’s Party!',
    coverSubtitle: 'Another year of awesome',
    message: 'Hope your birthday is packed with cake, music and your favourite people.',
    signoff: 'Cheers,',
    colors: { paper: '#fff9e6', accent: '#7c4dff', ink: '#2d1b69' },
    popIcon: '🎉', scene: 'balloons', pattern: 'confetti', font: 'Trebuchet MS',
  },
  christmas: {
    label: 'Christmas',
    coverTitle: 'Merry Christmas',
    coverSubtitle: 'and a happy new year',
    message: 'May your holidays sparkle with joy, warmth and good company.',
    signoff: 'Season’s greetings,',
    colors: { paper: '#f4fbf6', accent: '#c0392b', ink: '#14532d' },
    popIcon: '🎄', scene: 'snowHills', pattern: 'snow', font: 'Georgia',
  },
  santa: {
    label: 'Ho ho ho',
    coverTitle: 'Ho Ho Ho!',
    coverSubtitle: 'Santa says you’ve been good',
    message: 'Wishing you a night full of twinkling lights and a stocking full of surprises.',
    signoff: 'Merry everything,',
    colors: { paper: '#fff5f5', accent: '#d62839', ink: '#1b2a49' },
    popIcon: '🎅', scene: 'nightSky', pattern: 'stars', font: 'Palatino',
  },
  getwell: {
    label: 'Get well soon',
    coverTitle: 'Get Well Soon',
    coverSubtitle: 'Brighter days ahead',
    message: 'Sending healing thoughts and a big hug. Rest up and feel better soon!',
    signoff: 'Take care,',
    colors: { paper: '#f2f8ff', accent: '#f5a524', ink: '#1e3a5f' },
    popIcon: '🌈', scene: 'clouds', pattern: 'rays', font: 'Trebuchet MS',
  },
  greeting: {
    label: 'Hello',
    coverTitle: 'Hello there',
    coverSubtitle: 'Just because',
    message: 'Thinking of you and sending a little something to brighten your day.',
    signoff: 'Warmly,',
    colors: { paper: '#fdf4f8', accent: '#d9468f', ink: '#4a2340' },
    popIcon: '💐', scene: 'garden', pattern: 'petals', font: 'Trebuchet MS',
  },
  thankyou: {
    label: 'Thank you',
    coverTitle: 'Thank You',
    coverSubtitle: 'So much',
    message: 'Your kindness meant the world to me. I’m so grateful for you.',
    signoff: 'With thanks,',
    colors: { paper: '#fffbea', accent: '#e8a317', ink: '#4a3410' },
    popIcon: '🌻', scene: 'garden', pattern: 'petals', font: 'Palatino',
  },
  anniversary: {
    label: 'Love & anniversary',
    coverTitle: 'Happy Anniversary',
    coverSubtitle: 'Still choosing you',
    message: 'Every day with you is my favourite. Here’s to many more together.',
    signoff: 'Forever yours,',
    colors: { paper: '#fff1f3', accent: '#e63965', ink: '#4a1328' },
    popIcon: '💖', scene: 'hearts', pattern: 'hearts', font: 'Brush Script MT',
  },
  congrats: {
    label: 'Congratulations',
    coverTitle: 'Congratulations!',
    coverSubtitle: 'You did it',
    message: 'So proud of you and everything you’ve achieved. Time to celebrate!',
    signoff: 'Cheering for you,',
    colors: { paper: '#f3f1ff', accent: '#f2a007', ink: '#241b5c' },
    popIcon: '🎉', scene: 'nightSky', pattern: 'stars', font: 'Verdana',
  },
  newbaby: {
    label: 'New baby',
    coverTitle: 'Welcome, Little One',
    coverSubtitle: 'Congratulations',
    message: 'Warmest congratulations on your new arrival. Wishing you all the joy in the world.',
    signoff: 'With love,',
    colors: { paper: '#f4faf8', accent: '#5bb5a2', ink: '#25455c' },
    popIcon: '🧸', scene: 'clouds', pattern: 'rays', font: 'Trebuchet MS',
  },
  mothersday: {
    label: 'Mother’s Day',
    coverTitle: 'Happy Mother’s Day',
    coverSubtitle: 'Thank you for everything',
    message: 'You make every day brighter. I love you more than words can say.',
    signoff: 'Love,',
    colors: { paper: '#fff4f6', accent: '#ec6a9a', ink: '#4a2340' },
    popIcon: '🌸', scene: 'garden', pattern: 'petals', font: 'Georgia',
  },
  summer: {
    label: 'Summer holiday',
    coverTitle: 'Wish You Were Here',
    coverSubtitle: 'Greetings from the beach',
    message: 'Sun, sand and sea, and I’m thinking of you. See you when I’m back!',
    signoff: 'Miss you,',
    colors: { paper: '#fffaf0', accent: '#ff7043', ink: '#0f4c75' },
    popIcon: '☀️', scene: 'beach', pattern: 'rays', font: 'Verdana',
  },
};

export const POP_ICONS = ['🎂', '🎈', '🎁', '🎉', '🎄', '⛄', '🎅', '🦌', '💐', '🌸', '🌻', '💖', '🌈', '☀️', '🧸', '🐶'];

export const SCENES = {
  balloons: 'Balloons',
  snowHills: 'Snowy hills',
  garden: 'Garden',
  clouds: 'Sky & clouds',
  hearts: 'Hearts',
  nightSky: 'Night sky',
  beach: 'Beach',
};

export const PATTERNS = {
  confetti: 'Confetti',
  snow: 'Snowflakes',
  petals: 'Petals',
  rays: 'Sun rays',
  hearts: 'Hearts',
  stars: 'Stars',
  none: 'Plain',
};

export const FONTS = ['Georgia', 'Trebuchet MS', 'Palatino', 'Verdana', 'Courier New', 'Brush Script MT'];

export function designFromOccasion(key) {
  const t = OCCASIONS[key];
  return {
    occasion: key,
    coverTitle: t.coverTitle,
    coverSubtitle: t.coverSubtitle,
    message: t.message,
    signoff: t.signoff,
    signature: 'Your name',
    colors: { ...t.colors },
    popIcon: t.popIcon,
    scene: t.scene,
    pattern: t.pattern,
    font: t.font,
    coverPhoto: null, // HTMLImageElement when the user uploads one
  };
}

import { isInternetAvailable } from './networkUtils';

const LOCAL_QUOTES = [
  'Learning is a journey, and you just leveled up.',
  'Every answer makes you smarter! So keep moving forward!',
  'Knowledge is your superpower. Keep unlocking it.',
  "Win or learn — either way, you're growing.",
  "You've got quiz skills — and it's showing.",
];

export const fetchZenQuote = async () => {
  try {
    const online = await isInternetAvailable();
    if (!online) throw new Error('Offline');

    const response = await fetch('https://zenquotes.io/api/random');
    if (!response.ok) throw new Error(`Status ${response.status}`);

    const data = await response.json();
    if (!data || !data[0]?.q) throw new Error('Invalid API response');

    return `${data[0].q} — ${data[0].a}`;
  } catch (error) {
    console.warn('❌ ZenQuote fetch failed, using fallback. Reason:', error.message);

    // Random fallback quote
    const fallback = LOCAL_QUOTES[Math.floor(Math.random() * LOCAL_QUOTES.length)];
    return fallback;
  }
};

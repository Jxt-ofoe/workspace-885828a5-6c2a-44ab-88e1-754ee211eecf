import type { DailyQuote } from './types';

const quotes: DailyQuote[] = [
  { content: "The roots of education are bitter, but the fruit is sweet.", author: "Aristotle", category: "education" },
  { content: "Education is not the filling of a pail, but the lighting of a fire.", author: "W.B. Yeats", category: "education" },
  { content: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi", category: "learning" },
  { content: "The beautiful thing about learning is that nobody can take it away from you.", author: "B.B. King", category: "learning" },
  { content: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela", category: "education" },
  { content: "The mind is not a vessel to be filled, but a fire to be kindled.", author: "Plutarch", category: "education" },
  { content: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin", category: "learning" },
  { content: "The only person who is educated is the one who has learned how to learn and change.", author: "Carl Rogers", category: "education" },
  { content: "Tell me and I forget, teach me and I may remember, involve me and I learn.", author: "Benjamin Franklin", category: "learning" },
  { content: "Education is not preparation for life; education is life itself.", author: "John Dewey", category: "education" },
  { content: "The more that you read, the more things you will know. The more that you learn, the more places you'll go.", author: "Dr. Seuss", category: "learning" },
  { content: "Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.", author: "Richard Feynman", category: "learning" },
  { content: "Intellectual growth should commence at birth and cease only at death.", author: "Albert Einstein", category: "learning" },
  { content: "I have no special talents. I am only passionately curious.", author: "Albert Einstein", category: "motivational" },
  { content: "It is the mark of an educated mind to be able to entertain a thought without accepting it.", author: "Aristotle", category: "education" },
  { content: "The secret of getting ahead is getting started.", author: "Mark Twain", category: "motivational" },
  { content: "Success is not final, failure is not fatal: it is the courage to continue that counts.", author: "Winston Churchill", category: "motivational" },
  { content: "The only way to do great work is to love what you do.", author: "Steve Jobs", category: "motivational" },
  { content: "Believe you can and you're halfway there.", author: "Theodore Roosevelt", category: "motivational" },
  { content: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt", category: "motivational" },
  { content: "In the middle of every difficulty lies opportunity.", author: "Albert Einstein", category: "motivational" },
  { content: "What we learn with pleasure we never forget.", author: "Alfred Mercier", category: "learning" },
  { content: "A person who never made a mistake never tried anything new.", author: "Albert Einstein", category: "motivational" },
  { content: "Learning is a treasure that will follow its owner everywhere.", author: "Chinese Proverb", category: "learning" },
  { content: "The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.", author: "Brian Herbert", category: "learning" },
  { content: "Develop a passion for learning. If you do, you will never cease to grow.", author: "Anthony J. D'Angelo", category: "learning" },
  { content: "The only limit to our realization of tomorrow will be our doubts of today.", author: "Franklin D. Roosevelt", category: "motivational" },
  { content: "Knowledge is power. Information is liberating. Education is the premise of progress.", author: "Kofi Annan", category: "education" },
  { content: "Education is the passport to the future, for tomorrow belongs to those who prepare for it today.", author: "Malcolm X", category: "education" },
  { content: "Don't let what you cannot do interfere with what you can do.", author: "John Wooden", category: "motivational" },
  { content: "The expert in anything was once a beginner.", author: "Helen Hayes", category: "learning" },
  { content: "Strive for progress, not perfection.", author: "Unknown", category: "motivational" },
  { content: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar", category: "motivational" },
  { content: "The beautiful thing about learning is that no one can take it away from you.", author: "B.B. King", category: "learning" },
  { content: "Failure is the opportunity to begin again more intelligently.", author: "Henry Ford", category: "motivational" },
  { content: "Education breeds confidence. Confidence breeds hope. Hope breeds peace.", author: "Confucius", category: "education" },
  { content: "Small daily improvements are the key to staggering long-term results.", author: "Unknown", category: "motivational" },
  { content: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb", category: "motivational" },
  { content: "It always seems impossible until it's done.", author: "Nelson Mandela", category: "motivational" },
  { content: "Every accomplishment starts with the decision to try.", author: "John F. Kennedy", category: "motivational" },
];

export function getDailyQuote(): DailyQuote {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return quotes[dayOfYear % quotes.length];
}

export function getRandomQuote(): DailyQuote {
  return quotes[Math.floor(Math.random() * quotes.length)];
}

export function getQuotesByCategory(category: string): DailyQuote[] {
  return quotes.filter((q) => q.category === category);
}

export function getAllQuotes(): DailyQuote[] {
  return [...quotes];
}

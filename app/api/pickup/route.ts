import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, incrementResponseUsage } from '@/lib/usage';

const POOL_UNIVERSAL = [
  'excuse me, you the type of girl they make love songs about',
  'do you have a map? because i keep getting lost in your eyes',
  'my mama told me to follow my dreams, so you gonna have me chasing you or you gonna follow me back',
  'you know miracles dont happen for no reason, i know a queen when i see one',
  'before you walk out of that, let me walk into your life',
  'i originally came here for a midnight snack, i think i just found it',
  'i was bout to plan a holiday, you the only break i need rn',
  'you must be the reason the sun came out today',
  'an apple a day keeps the doctor away but all i need is you',
  'i typed pretty girls into my phone and it brought me straight to you',
  'i was gonna use a pickup line but you made me forget it, what we gonna do now',
  'i really would have been disappointed if i scrolled past you',
  'you the type of girl a man cleans his whole life up for',
  'if i had a dollar for every time you crossed my mind id be rich by lunch',
  'i wasnt looking for anything today then you showed up and changed that',
  'you must be a dream because i dont wanna wake up from this one',
  'i could get used to starting my day with a face like yours',
  'you the reason i forgot what i came here to do',
  'they say patience pays off so i will happily wait on your reply',
  'you got a smile that could end a man\'s bad day in one second',
  'i think the stars took the night off and handed you the job',
  'you the kind of beautiful a man writes a song he cant finish about',
  'i was doing fine until you decided to look like that',
  'if being this lovely is a crime then lock me up as a witness',
  'you the best thing my screen has shown me all year',
  'i dont believe in luck but finding you is making me reconsider',
  'you must be made of sunshine cause my whole mood just lifted',
  'i had a plan for tonight, you just became the better one',
  'you the type of girl my grandma would tell me not to let go',
  'i keep coming back to your profile like it owes me something',
  'they say good things come to those who wait, you worth every second',
  'you the kind of pretty that makes a man rethink his whole week',
  'i came online for no reason and left with every reason',
  'you look like the best decision i havent made yet',
  'i was saving my best line for someone special, guess it is you',
  'you make ordinary look like it never stood a chance',
  'i swear the room got brighter the second you showed up',
  'you the plot twist my boring week needed',
  'i dont chase but for a queen like you i would learn to run',
  'you the reason poets never run out of things to write about',
  'if smiles were currency you would own half the city',
  'i think the universe slid you in front of me on purpose',
  'you the kind of trouble a man writes home about',
  'i had my guard up until about ten seconds ago',
  'you make a man want to be better just to keep up',
  'i could search my whole life and not find one flaw on you',
  'you the type of beautiful that makes a man forget he had plans',
  'i was minding my business then you walked in and took it over',
  'you must be music because my whole mood just changed',
  'i dont message many people like this, you the exception',
];

const POOL_DETAIL: { keywords: string[]; line: string }[] = [
  { keywords: ['coffee', 'latte', 'cafe', 'espresso', 'starbucks'], line: 'you must really hate coffee, cause that body tea' },
  { keywords: ['coffee', 'latte', 'cafe'], line: 'i could skip my morning coffee if you the one waking me up instead' },
  { keywords: ['tattoo', 'tattoos', 'ink', 'inked'], line: 'i love a girl with ink, every one a little piece of her story i wanna read' },
  { keywords: ['tattoo', 'tattoos'], line: 'those tattoos look good on you, but i think i look better next to you' },
  { keywords: ['dog', 'puppy', 'doggo'], line: 'your dog is lucky, gets to spend all day with my favourite view' },
  { keywords: ['dog', 'puppy', 'pet'], line: 'i always wanted a dog, but i think i found something better to take for walks' },
  { keywords: ['cat', 'kitten', 'cats'], line: 'your cat got the best seat in the house, can i apply for the second' },
  { keywords: ['gym', 'workout', 'lifting', 'fitness', 'training'], line: 'you clearly work hard at the gym, the least i can do is take you to dinner after' },
  { keywords: ['gym', 'workout', 'fitness'], line: 'i was looking for motivation to hit the gym, then i found a better reason in you' },
  { keywords: ['travel', 'travelling', 'trip', 'vacation', 'holiday', 'abroad'], line: 'you been all over the world but i promise the best trip is the one to my heart' },
  { keywords: ['travel', 'trip', 'passport', 'flight'], line: 'i was planning my next trip then realised you the only destination i need' },
  { keywords: ['beach', 'ocean', 'sea', 'sand'], line: 'the ocean is beautiful but it didnt stand a chance next to you in that photo' },
  { keywords: ['beach', 'ocean', 'sunset'], line: 'you and the sea in one picture, i dont know which one i wanna dive into more' },
  { keywords: ['outfit', 'dress', 'style', 'fit', 'fashion', 'clothes'], line: 'that outfit is doing a lot of work but you the one making it look that good' },
  { keywords: ['outfit', 'dress', 'style'], line: 'i love the dress, but it is the woman in it that caught me' },
  { keywords: ['hair', 'curls', 'curly', 'blonde', 'brunette'], line: 'your hair looks like it took effort, and trust me it was worth every minute' },
  { keywords: ['hair', 'curls'], line: 'i could run my whole day around that hair and call it a good day' },
  { keywords: ['car', 'driving', 'drive', 'bmw', 'audi'], line: 'nice car, but i would happily be your passenger anywhere you going' },
  { keywords: ['book', 'books', 'reading', 'read', 'novel'], line: 'a girl who reads, so you know a good story when you see one, lets start ours' },
  { keywords: ['book', 'reading'], line: 'i would read every book you love just to know what makes you smile' },
  { keywords: ['cooking', 'cook', 'baking', 'food', 'chef', 'kitchen'], line: 'you cook? a beautiful woman who can feed me too, my mama would love you' },
  { keywords: ['food', 'eating', 'foodie', 'restaurant'], line: 'you love good food, lucky for you i know all the best places to take you' },
  { keywords: ['music', 'singer', 'concert', 'festival', 'guitar', 'piano'], line: 'you into music, so you already know how it feels when something just hits right, thats you' },
  { keywords: ['music', 'concert', 'festival'], line: 'i bet your playlist is good, but i think we could make a better soundtrack together' },
  { keywords: ['art', 'painting', 'artist', 'drawing', 'paint'], line: 'you make art but you the prettiest thing youve ever created' },
  { keywords: ['dance', 'dancing', 'dancer'], line: 'a dancer, so you already know how to sweep someone off their feet, my turn to try' },
  { keywords: ['nurse', 'doctor', 'medic', 'hospital'], line: 'you save lives for a living, the least you could do is save me a spot in yours' },
  { keywords: ['teacher', 'teaching', 'student', 'university', 'studying'], line: 'you in education, so be patient with me, i learn slow but i mean well' },
  { keywords: ['business', 'entrepreneur', 'founder', 'ceo', 'hustle'], line: 'you out here building empires, i just wanna build something with you' },
  { keywords: ['wine', 'prosecco', 'cocktail', 'drinks'], line: 'a glass of wine and a smile like that, you could ruin a man\'s evening in the best way' },
  { keywords: ['nature', 'hiking', 'mountains', 'outdoors', 'camping'], line: 'you love the outdoors, id climb a mountain just to keep up with you' },
  { keywords: ['yoga', 'pilates'], line: 'yoga keeps you calm and centred, you keep me anything but' },
  { keywords: ['smile', 'smiling'], line: 'that smile should be illegal, you out here stopping hearts for free' },
  { keywords: ['eyes'], line: 'do you have a map? because i keep getting lost in your eyes' },
  { keywords: ['selfie', 'mirror', 'photo', 'picture'], line: 'you took a great photo but no camera could really do you justice' },
  { keywords: ['work', 'working', 'busy', 'career'], line: 'i know you busy, but i promise im worth making a little time for' },
  { keywords: ['night', 'party', 'clubbing', 'out'], line: 'you look like the best part of a night out, the part everyone remembers' },
  { keywords: ['flowers', 'garden', 'plants'], line: 'surrounded by flowers and you still the prettiest thing in the picture' },
  { keywords: ['glasses', 'specs'], line: 'the glasses are cute but its that whole look that got my attention' },
  { keywords: ['sunset', 'sky', 'clouds'], line: 'you out here competing with the sunset and winning, thats not fair on the sky' },
];

function pickRandom(pool: string[], exclude: string[] = []): string {
  const available = pool.filter((l) => !exclude.includes(l));
  const source = available.length > 0 ? available : pool;
  return source[Math.floor(Math.random() * source.length)]!;
}

function pickPickupLines(userDetailText: string): { option_a: string; option_b: string; option_c: string } {
  const optionA = pickRandom(POOL_UNIVERSAL);
  const optionB = pickRandom(POOL_UNIVERSAL, [optionA]);

  let optionC: string | undefined;
  const typed = userDetailText.toLowerCase().trim();
  if (typed.length > 0) {
    const matches = POOL_DETAIL.filter((entry) =>
      entry.keywords.some((kw) => typed.includes(kw)),
    );
    if (matches.length > 0) {
      optionC = matches[Math.floor(Math.random() * matches.length)]!.line;
    }
  }
  if (!optionC) {
    optionC = pickRandom(POOL_UNIVERSAL, [optionA, optionB]);
  }

  return {
    option_a: optionA,
    option_b: optionB,
    option_c: optionC,
  };
}

/* ─── Route handler ───────────────────────────────────────────────── */
export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      images?: { base64: string; mediaType: string }[];
      contentType?: string;
      detailOverride?: string;
      userDetailText?: string;
      variationSeed?: number;
    };

    const images = body.images ?? [];
    if (images.length === 0) {
      return NextResponse.json({ error: 'At least one image is required' }, { status: 400 });
    }

    const usage = await checkDailyResponseUsage(user.id, user.email);
    if (!usage.allowed) {
      trackAiPaywall(user.id, 'pickup');
      return NextResponse.json(
        { error: 'No credits remaining. Subscribe to keep generating.', code: 'PAYWALL', usage },
        { status: 402 },
      );
    }

    const userDetailText = (body.detailOverride ?? body.userDetailText ?? '').trim();
    const { option_a, option_b, option_c } = pickPickupLines(userDetailText);

    try {
      await incrementResponseUsage(user.id, user.email);
      trackAiSuccess(user.id, 'pickup');
    } catch (usageErr) {
      console.error('[pickup] Failed to increment usage:', usageErr);
    }

    return NextResponse.json({
      option_a,
      option_b,
      option_c,
      lines: [option_a, option_b, option_c],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Something went wrong';
    console.error('[pickup] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { trackAiPaywall, trackAiSuccess } from '@/lib/analytics';
import { checkDailyResponseUsage, incrementResponseUsage } from '@/lib/usage';

// POOL 1 — the originals (the standard) + smooth charmers in the same voice
const POOL_CHARM = [
  // ORIGINALS — the keepers, the standard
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
  // NEW — same warm charmer voice and wordplay
  'they say save the best for last but you just made me forget everyone before you',
  'if kisses were snowflakes i would send you a blizzard, but lets start with hello',
  'i was reading the menu but you the only thing i want now',
  'you must be tired because you been running through my feed all evening',
  'i was gonna ask for your sign but my heart already called dibs',
  'they say nothing lasts forever, so will you be my nothing',
  'i must be a snowflake because i just fell for you',
  'you must be wifi because i am feeling a real connection here',
  'if you were a fruit you would be a fine apple, and i never miss my apple a day',
  'i was saving my good morning text but you deserve a good everything text',
  'you the type of beautiful that makes a man forget he had plans',
  'they should make a holiday just for the day i found your profile',
  'i dont gamble but i would bet my whole week on a reply from you',
  'you must be a magician because everyone else just disappeared',
  'i was having an ordinary day until your smile clocked in',
  'if good looks were a crime you would be doing life, and i would visit daily',
  'i keep getting lost and somehow every road leads back to you',
  'you must be the sunrise because my whole morning just got better',
  'they say dream big, so naturally i ended up here talking to you',
  'i was gonna play hard to get but you make a man want to play fair',
  'you the reason my phone battery dies, i cant stop looking',
  'if i had a star for every reason you caught my eye the sky would run out',
  'i came online with no plan and left with all of them being you',
  'you must be dessert because i saved the best room for you',
  'they warned me about pretty distractions, here i am happily distracted',
  'i was fine on my own then you showed up and raised the whole standard',
  'you the kind of trouble a man writes home about',
  'if charm was the rent you would own the building',
  'i dont chase but for a queen like you i would learn to run',
  'you must be music because my whole mood just changed',
  'i was scrolling for nothing and found everything',
  'they say good things take time so i will happily wait on your reply',
];

// POOL 2 — playful and teasing, same character, just cheekier
const POOL_PLAYFUL = [
  // ORIGINALS in the playful lane
  'i was gonna use a pickup line but you made me forget it, what we gonna do now',
  'i really would have been disappointed if i scrolled past you',
  'excuse me you must really hate coffee, cause that body tea',
  // NEW — playful, teasing, same warm grin
  'tell me you single before i embarrass myself completely',
  'careful smiling like that, a man could trip and not even mind the fall',
  'you got main character energy and the rest of us are just lucky extras',
  'bet you take forever to reply then act surprised i waited, go on then',
  'i already know you trouble, im just deciding how happily i get into it',
  'you look like you cancel plans with zero guilt and somehow i respect it',
  'let me guess everyone tells you you are out of their league, they are right but here i am',
  'you the type to leave a man on read then wonder why he is grinning, i can tell',
  'i give it two messages before you admit you like talking to me',
  'you seem like a handful and suspiciously i am okay with that',
  'bet you cant take a compliment without changing the subject, watch this, you are lovely',
  'you look like you would tease me relentlessly and i would say thank you',
  'something about you says chaos but really well dressed chaos',
  'i can already tell you stubborn, good, we will get along terribly well',
  'you the type to act shy then say something that ends a man, i see you',
  'let me guess your replies are short and your effect is permanent',
  'bet your friends warn people about you, now i need to know what they say',
  'you give very i do what i want and look good doing it, noted and respected',
  'i can tell you would make me work for it, lucky for you i dont mind the effort',
  'you look like the reason group chats keep screenshots',
  'let me guess you picky, perfect, so am i, this is gonna be fun',
  'you seem like the favourite and you know it, dangerous combination',
  'bet you cant go a day without someone fumbling in your dms, allow me to not',
  'you the type that is all sweet until a man catches feelings, im risking it',
  'i can tell you would correct me and be right, annoyingly charming of you',
  'you give off i will ruin your sleep schedule energy and honestly fair enough',
  'bet you think you can ignore this one, go on, try your best',
  'you look like you keep men guessing on purpose, respect the whole strategy',
  'something tells me you funnier than you let on, prove me right',
  'i already know you gonna make this difficult, good thing im patient',
  'you the kind of pretty that makes a man delete every other chat, early days but still',
];

function pickRandom(pool: string[]): string {
  return pool[Math.floor(Math.random() * pool.length)]!;
}

function pickTwoDistinct(pool: string[]): [string, string] {
  const i = Math.floor(Math.random() * pool.length);
  let j = Math.floor(Math.random() * pool.length);
  while (j === i) {
    j = Math.floor(Math.random() * pool.length);
  }
  return [pool[i]!, pool[j]!];
}

function pickPickupLines(): { option_a: string; option_b: string; option_c: string } {
  const [charmA, charmB] = pickTwoDistinct(POOL_CHARM);
  return {
    option_a: charmA,
    option_b: charmB,
    option_c: pickRandom(POOL_PLAYFUL),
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

    const { option_a, option_b, option_c } = pickPickupLines();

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

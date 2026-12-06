import type { PrivacySection } from '../types/app';
import { APP_NAME, EFFECTIVE_DATE, SUPPORT_EMAIL } from './privacyContent';

export const TERMS_URL = 'https://sites.google.com/view/advancedrawing-termsofservice/home';

export function getTermsSections(lang: string): PrivacySection[] {
  if (lang === 'bn') {
    return [
      {
        title: '১. শর্তাবলীর গ্রহণ',
        body: `${APP_NAME} অ্যাপটি ডাউনলোড বা ব্যবহার করার মাধ্যমে আপনি এই শর্তাবলীতে সম্মত হচ্ছেন। আপনি যদি এই শর্তাবলীর সাথে একমত না হন, তবে দয়া করে অ্যাপটি ব্যবহার করা থেকে বিরত থাকুন।`,
      },
      {
        title: '২. অ্যাপের ব্যবহার ও ট্রেসিং স্টুডিও',
        body: 'এই অ্যাপটি ব্যক্তিগত ও সৃজনশীল উদ্দেশ্যে (যেমন এআর ক্যামেরা ট্রেসিং, স্ক্রিন লাইটবক্স ট্রেসিং এবং ছবি স্কেচ রূপান্তর) ব্যবহারের জন্য ডিজাইন করা হয়েছে। আপনি অ্যাপের মাধ্যমে কোনো কপিরাইট আইন লঙ্ঘন বা অননুমোদিত বাণিজ্যিক উদ্দেশ্যে ছবি ব্যবহার করতে পারবেন না।',
      },
      {
        title: '৩. ক্যামেরা ও ব্যক্তিগত ডেটা',
        body: 'এআর ড্রয়িং মোডের জন্য ব্যবহৃত ক্যামেরা ফিড সম্পূর্ণরূপে আপনার ডিভাইসে রিয়েল-টাইমে প্রসেস হয়। আমরা আপনার কোনো ছবি, ভিডিও বা ব্যক্তিগত ডেটা সংগ্রহ বা সংরক্ষণ করি না।',
      },
      {
        title: '৪. কয়েন, স্টোর ও বিজ্ঞাপনমুক্ত পাস',
        body: 'অ্যাপে প্রদত্ত কয়েন প্যাক, বিজ্ঞাপনমুক্ত পাস এবং ভিআইপি আপগ্রেডগুলো ইন-অ্যাপ স্টোরের নিয়ম অনুযায়ী পরিচালিত হয়। ওয়েব প্রিভিউ ও ডেমো মোডে কয়েন রিওয়ার্ড এবং পাস সিমুলেটেড থাকে।',
      },
      {
        title: '৫. মেধা সম্পত্তি (Intellectual Property)',
        body: 'অ্যাপের সমস্ত ডিজাইন, লোগো, সোর্স কোড এবং অ্যানিমে টেমপ্লেট সংগ্রহ সংশ্লিষ্ট স্বত্বাধিকারী ও ডেভেলপারদের সুরক্ষাধীন। অননুমোদিত অনুলিপি বা পুনর্ভিন্নতা নিষিদ্ধ।',
      },
      {
        title: '৬. দায়মুক্তি (Disclaimer)',
        body: 'অ্যাপটি যেমন আছে (As Is) ভিত্তিতে প্রদান করা হয়। ডিভাইস ক্যামেরা বা স্ক্রিন লাইটবক্স ব্যবহারের সময় ব্যবহারকারীর নিজস্ব নিরাপত্তা ও ডিভাইসের সুরক্ষার দায়িত্ব ব্যবহারকারীর নিজের।',
      },
      {
        title: '৭. যোগাযোগ',
        body: `শর্তাবলী সম্পর্কিত যেকোনো প্রশ্নের জন্য যোগাযোগ করুন:\nইমেইল: ${SUPPORT_EMAIL}\nকার্যকর তারিখ: ${EFFECTIVE_DATE}`,
      },
    ];
  }

  return [
    {
      title: '1. Acceptance of Terms',
      body: `By downloading or using ${APP_NAME}, you agree to be bound by these Terms & Conditions. If you do not agree to all of these terms, please do not use the application.`,
    },
    {
      title: '2. Use of Tracing Studio',
      body: 'This app is provided for personal, creative, and educational tracing purposes (AR camera overlay, lightbox tracer, and image sketch conversion). You agree not to use the app for any unlawful purposes or copyright infringement.',
    },
    {
      title: '3. Camera & User Privacy',
      body: 'Camera access in AR Drawing mode operates strictly on your device in real time. We do not record, store, or transmit your camera video or personal photos to external servers.',
    },
    {
      title: '4. Coins, Store & Ad-Free Passes',
      body: 'In-app coin packs, timed ad-free passes, and VIP upgrades are managed within the studio. In web preview demo mode, coin redemptions and ad rewards are simulated locally.',
    },
    {
      title: '5. Intellectual Property',
      body: 'All studio branding, UI design, logos, and bundled sample templates are protected by applicable intellectual property laws. Unauthorized reproduction is strictly prohibited.',
    },
    {
      title: '6. Disclaimer of Warranties',
      body: 'The app is provided "as is" without warranties of any kind. Users are responsible for their device handling and safety while using AR camera tracing or lightbox modes.',
    },
    {
      title: '7. Contact Information',
      body: `For any questions regarding these Terms & Conditions, please contact us:\nEmail: ${SUPPORT_EMAIL}\nEffective Date: ${EFFECTIVE_DATE}`,
    },
  ];
}

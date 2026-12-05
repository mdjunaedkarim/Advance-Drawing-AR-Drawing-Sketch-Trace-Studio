import type { PrivacySection } from '../types/app';

export const APP_NAME = 'Advance Drawing : AR Sketch & Trace Studio';
export const EFFECTIVE_DATE = 'November 23, 2026';
export const SUPPORT_EMAIL = 'md.junaed.karim@gmail.com';
export const PRIVACY_URL = 'https://mdjunaedkarim.github.io/Advance-Drawing-AR-Drawing-Sketch-Trace-Studio/privacy-policy.html';

export function getPrivacySections(lang: string): PrivacySection[] {
  if (lang === 'bn') {
    return [
      {
        title: '১. আমরা যে তথ্য সংগ্রহ ও প্রক্রিয়াকরণ করি',
        body: `${APP_NAME} ব্যবহার করার জন্য কোনো অ্যাকাউন্ট তৈরি বা লগইন করার প্রয়োজন হয় না। আপনি যখন আপনার ডিভাইস থেকে কোনো ছবি নির্বাচন করেন বা কাস্টম ছবি আমদানি করেন, সেই ছবি ও আপনার তৈরি স্কেচ সম্পূর্ণভাবে আপনার নিজের ডিভাইসেই প্রসেস ও সংরক্ষণ করা হয়। আপনার আঁকার সুবিধার জন্য অ্যাপের পছন্দসমূহ (যেমন নির্বাচিত ভাষা, লাইট/ডার্ক থিম, কয়েন ব্যালেন্স এবং বিজ্ঞাপনমুক্ত থাকার সময়) আপনার ডিভাইসেই সংরক্ষিত থাকে।`,
      },
      {
        title: '২. ক্যামেরা ব্যবহারের অনুমতি (AR মোড)',
        body: 'আমরা শুধুমাত্র ক্যামেরা এআর মোডে কাগজের উপর আপনার স্কেচ দেখানো এবং পৃষ্ঠের অবস্থান নির্ণয়ের জন্য ডিভাইসের ক্যামেরা ব্যবহার করি। ক্যামেরার ভিডিও সম্পূর্ণ লাইভ এবং শুধুমাত্র ডিভাইসে প্রসেস হয়—কোনো ভিডিও, স্ক্রিনশট বা ক্যামেরার তথ্য কখনোই কোনো সার্ভারে আপলোড বা শেয়ার করা হয় না।',
      },
      {
        title: '৩. ব্রাউজার ফাইল, গ্যালারি ও স্টোরেজ',
        body: 'আপনার নির্বাচিত ছবি, সংরক্ষিত আর্টওয়ার্ক, স্কেচের স্বচ্ছতা/রং এডিট এবং রপ্তানি করা ZIP ব্যাকআপ কেবল আপনার নিজস্ব ব্রাউজার স্টোরেজে থাকে এবং আপনি গ্যালারি থেকে সরাসরি সেগুলো শেয়ার বা ডাউনলোড করতে পারেন।',
      },
      {
        title: '৪. বিজ্ঞাপন ও অ্যাপ-মধ্যস্থ কেনাকাটা',
        body: 'অ্যাপটি বিনামূল্যে সেবা দেওয়ার জন্য ব্যানার, ইন্টারস্টিশিয়াল এবং রিওয়ার্ডেড বিজ্ঞাপন দেখাতে পারে। রিওয়ার্ডেড বিজ্ঞাপন দেখে কয়েন অর্জন করলে আপনি তা দিয়ে অস্থায়ীভাবে বিজ্ঞাপনমুক্ত থাকার পাস সক্রিয় করতে পারবেন অথবা স্টোর থেকে কয়েন প্যাক বা স্থায়ীভাবে বিজ্ঞাপন সরানোর সুবিধা নিতে পারবেন।',
      },
      {
        title: '৫. অনলাইন স্কেচ ব্রাউজার ও ইন্টারনেট ব্যবহার',
        body: 'আপনি যখন অ্যাপের ভেতরে অনলাইন স্কেচ ব্রাউজার দিয়ে অ্যানিমে বা অন্য ছবির স্কেচ খোঁজেন, তখন আপনার দেওয়া সার্চ শব্দটি সরাসরি ছবি সার্চে ব্যবহৃত হয়। আপনি কোনো ছবি নির্বাচন করলে সেটি এডিটরে নিয়ে এসে স্বচ্ছ স্কেচ হিসেবে কাগজে আঁকার উপযোগী করা হয়।',
      },
      {
        title: '৬. শিশুদের গোপনীয়তা ও ডেটা সুরক্ষা',
        body: 'আমরা সচেতনভাবে ১৩ বছরের কম বয়সী শিশুদের কাছ থেকে কোনো ব্যক্তিগত তথ্য সংগ্রহ করি না। অ্যাপের ছবির কাজ ও গ্যালারি সম্পূর্ণ অফলাইনে আপনার ডিভাইসে সম্পন্ন হয়।',
      },
      {
        title: '৭. যোগাযোগ',
        body: `এই গোপনীয়তা নীতি সম্পর্কে আপনার কোনো প্রশ্ন বা পরামর্শ থাকলে যোগাযোগ করুন:\nইমেইল: ${SUPPORT_EMAIL}\nকার্যকর তারিখ: ${EFFECTIVE_DATE}`,
      },
    ];
  }

  return [
    {
      title: '1. Information We Collect & Process',
      body: `${APP_NAME} does not require account registration or sign-in. Images you select, capture, or import are processed locally on your device to remove backgrounds and prepare tracing sketches. App preferences (selected language, Light/Dark theme, coin balance, and ad-free pass timer) are stored locally in your browser/device.`,
    },
    {
      title: '2. Camera Permission & AR Tracing',
      body: 'Your device camera is used strictly in AR Drawing mode to show your live paper surface behind the transparent sketch overlay. Camera frames are processed live on your device—no camera video, photos, or sensor frames are recorded or uploaded to external servers.',
    },
    {
      title: '3. Local Gallery, Images & Storage',
      body: 'Saved artworks in My Gallery and ZIP backups created with Export ZIP stay strictly inside your device storage until you choose to download or share them. You retain full ownership and control over your drawings.',
    },
    {
      title: '4. Advertising & Store Purchases',
      body: 'Our application supports rewarded and interstitial ad formats along with in-app coin packs and a Remove Ads upgrade. Redeeming coins lets you activate timed ad-free studio passes inside the Store tab.',
    },
    {
      title: '5. Online Sketch Search & External Content',
      body: 'When you use Search Anime / Search Online Sketches, your search query fetches high-contrast black-and-white line art previews so you can import them into the Editor. Downloaded images are cached only as tracing templates.',
    },
    {
      title: "6. Children's Privacy & Data Security",
      body: 'We do not knowingly collect personal contact details or sensitive personal information from children under 13. Because image processing runs locally inside your browser, your personal photos never leave your device unless you choose to share them.',
    },
    {
      title: '7. Contact Us',
      body: `If you have any questions or privacy requests regarding ${APP_NAME}, please contact us:\nEmail: ${SUPPORT_EMAIL}\nEffective Date: ${EFFECTIVE_DATE}`,
    },
  ];
}

/**
 * File: termsOfService.ts
 * Description: The text of the Keepers Terms of Service, shown when creating an account and in Settings.
 *              Bump TERMS_VERSION whenever the wording changes in a way users should re-read.
 * Author: Kai Markley
 * Date: 2026-11-28
 */

export const TERMS_VERSION = '2026-11-28';
export const TERMS_LAST_UPDATED = 'November 28, 2026';

export type TermsSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

export const TERMS_INTRO =
  'Welcome to Keepers! These terms explain the rules for using the app. By creating an account or using Keepers, you agree to them. If you do not agree, please do not use Keepers.';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: 'Who can use Keepers',
    paragraphs: [
      'You must be at least 13 years old to use Keepers. If you are under 18, you may only use Keepers with the permission of a parent or guardian who agrees to these terms.',
    ],
  },
  {
    title: 'Your account',
    bullets: [
      'Use a real email address that you own.',
      'Keep your password private. You are responsible for activity on your account.',
      'Each account is for one person. Do not share it or sign in as someone else.',
    ],
  },
  {
    title: 'What Keepers does',
    paragraphs: [
      'Keepers shows you clothing items to swipe on. Your likes and dislikes teach Keepers your style so it can recommend new items, map your taste on the Graph, and build your Style Wraps.',
      'Recommendations are suggestions only. Keepers does not guarantee that you will like an item or that it will fit.',
    ],
  },
  {
    title: 'Your information',
    paragraphs: [
      'To run the app, Keepers stores your email address, your likes and dislikes, your price alert targets and notifications, item requests you submit, your email notification setting, and which tutorials you have seen. This data is stored with our database provider, Supabase.',
      'We use your information only to provide Keepers. We do not sell your information or show you ads. You can erase your likes and dislikes at any time with Reset Account in Settings. To delete your account entirely, contact the Keepers team.',
    ],
  },
  {
    title: 'AI shopping lookup',
    paragraphs: [
      'When you use the AI shopping lookup, details about the item you picked (such as its name and image) are sent to third-party AI providers, currently OpenAI and Google, to identify it and find places to buy it. Your email and password are never sent.',
      'AI can be wrong. It may misidentify an item, a seller, or a price. Always check the listing yourself before buying. The lookup has usage limits to keep it available for everyone.',
    ],
  },
  {
    title: 'Prices, alerts, and emails',
    bullets: [
      'Prices shown in Keepers come from retailers and may be out of date or incorrect.',
      'Price alerts are a convenience. We cannot promise an alert will fire or arrive on time.',
      'If email notifications are on, we will email you about your price alerts. You can turn them off any time in Settings.',
    ],
  },
  {
    title: 'Stores and outside links',
    paragraphs: [
      'Keepers does not sell anything. Keepers is free, and we do not earn commissions or fees from the stores we link to.',
      'When you follow a link to a store, you leave Keepers. Any purchase is between you and that store, under its own terms, prices, shipping, and return policies. We are not responsible for outside websites or their products.',
    ],
  },
  {
    title: 'Item requests',
    paragraphs: [
      'You can ask us to add an item to Keepers. Only submit links and images that are publicly available and that you are allowed to share. We may approve or decline any request, and approved items may be shown to other users.',
    ],
  },
  {
    title: 'Using Keepers fairly',
    paragraphs: ['When using Keepers, please do not:'],
    bullets: [
      'Break the law or use Keepers to harm, harass, or mislead anyone.',
      'Scrape, copy, or collect data from Keepers with bots or other automated tools.',
      'Try to hack, overload, or get around the security or usage limits of the app or its AI features.',
      'Submit item requests that are spam, offensive, or that you do not have the right to share.',
    ],
  },
  {
    title: 'Who owns what',
    paragraphs: [
      'Product names, photos, and brands shown in Keepers belong to their respective owners and are shown to help you discover items. The Keepers name, design, and app belong to the Keepers team.',
    ],
  },
  {
    title: 'No guarantees',
    paragraphs: [
      'Keepers is provided "as is" and "as available." We do our best to keep it working, but we cannot promise it will always be available, error-free, or accurate.',
    ],
  },
  {
    title: 'Limits on our responsibility',
    paragraphs: [
      'To the fullest extent allowed by law, the Keepers team is not responsible for any indirect or unexpected losses from using Keepers, including purchases you make from stores, missed price drops, or decisions based on recommendations or AI results.',
    ],
  },
  {
    title: 'Ending your use',
    paragraphs: [
      'You can stop using Keepers at any time. We may suspend or close accounts that break these terms or put the app or other users at risk.',
    ],
  },
  {
    title: 'Changes to these terms',
    paragraphs: [
      'We may update these terms as Keepers changes. When we do, we will update the date at the top. Continuing to use Keepers after a change means you accept the updated terms.',
    ],
  },
  {
    title: 'Governing law',
    paragraphs: ['These terms are governed by the laws of the State of Utah, United States.'],
  },
  {
    title: 'Contact us',
    paragraphs: ['Questions about these terms or your account? Reach out to the Keepers team. We are happy to help.'],
  },
];

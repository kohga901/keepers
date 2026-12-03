/**
 * File: tutorials.tsx
 * Description: The step lists for each tutorial in the app. Add a new entry here to give another screen its own walkthrough.
 * Author: Kai Markley
 * Date: 2026-10-20
 */

import type { TutorialStep } from './Tutorial';
import {
  GraphMapDemo,
  GraphModesDemo,
  GraphPanZoomDemo,
  GraphPreviewsDemo,
  GraphSelectDemo,
  GraphTasteDemo,
} from './GraphDemos';
import {
  HistoryAlertsBellDemo,
  HistoryDetailDemo,
  HistoryListDemo,
  HistoryPriceAlertDemo,
  HistoryRemoveDemo,
  HistoryScrollDemo,
  HistoryToggleDemo,
} from './HistoryDemos';
import { FilterDemo, FindItDemo, SwipeDemo, TabsDemo, WelcomeDemo } from './TutorialDemos';

export type TutorialId = 'welcome' | 'history' | 'graph';

type TutorialConfig = {
  steps: readonly TutorialStep[];
  finishLabel: string;
};

export const TUTORIALS: Record<TutorialId, TutorialConfig> = {
  welcome: {
    finishLabel: 'Start swiping',
    steps: [
      {
        title: 'Welcome to Keepers',
        body: 'Swipe through clothes and Keepers learns your style. Here’s a quick look at how it works.',
        Demo: WelcomeDemo,
      },
      {
        title: 'Swipe right to keep',
        body: 'Like something? Swipe it right. Every like helps us find more pieces you’ll love.',
        Demo: () => <SwipeDemo direction="right" />,
      },
      {
        title: 'Swipe left to pass',
        body: 'Not your thing? Swipe left and we’ll show you less like it.',
        Demo: () => <SwipeDemo direction="left" />,
      },
      {
        title: 'Swipe up to shop',
        body: 'Swipe up to open the item’s listing. The card stays in your deck so you can still decide.',
        Demo: () => <SwipeDemo direction="up" />,
      },
      {
        title: 'Find it anywhere',
        body: 'Tap Find it and AI searches the web for places to buy the piece.',
        Demo: FindItDemo,
      },
      {
        title: 'Filter your feed',
        body: 'Use the filter button at the top of the swiper to only see the styles, colors, or categories you want.',
        Demo: FilterDemo,
      },
      {
        title: 'Explore the tabs',
        body: 'Look back at your likes, see your taste on a map, and get a recap of your style.',
        Demo: TabsDemo,
      },
    ],
  },
  history: {
    finishLabel: 'Got it',
    steps: [
      {
        title: 'Your history',
        body: 'Every item you swipe on is saved here in a photo grid, so you can come back to the pieces you loved.',
        Demo: HistoryListDemo,
      },
      {
        title: 'Liked and Disliked',
        body: 'Use the toggle at the top to switch between pieces you kept and pieces you passed on. The numbers show how many are in each list.',
        Demo: HistoryToggleDemo,
      },
      {
        title: 'Tap for details',
        body: 'Tap any piece to see it up close, then tap Go to Store Page to shop it.',
        Demo: HistoryDetailDemo,
      },
      {
        title: 'Set a price alert',
        body: 'Open a liked piece with a USD price. Enter a target above or below its current price, then tap Set price alert. We’ll alert you when the price reaches or crosses your target.',
        Demo: HistoryPriceAlertDemo,
      },
      {
        title: 'Check the bell',
        body: 'Tap the bell for price updates in Notifications. Watching lists your active alerts and lets you remove them. To change a target, reopen the liked piece and tap Update alert. You can manage price alert emails in Settings.',
        Demo: HistoryAlertsBellDemo,
      },
      {
        title: 'Tap to remove',
        body: 'Changed your mind? Tap the heart on a liked piece, or the ✕ on a disliked one, to take it off your list.',
        Demo: HistoryRemoveDemo,
      },
      {
        title: 'More room to browse',
        body: 'The header tucks away as you scroll down and comes back when you scroll up.',
        Demo: HistoryScrollDemo,
      },
    ],
  },
  graph: {
    finishLabel: 'Start exploring',
    steps: [
      {
        title: 'Your style map',
        body: 'Every dot is a piece of clothing. Pieces that look alike sit close together, and the blue dot is your taste.',
        Demo: GraphMapDemo,
      },
      {
        title: 'Move around',
        body: 'Drag to explore the map. Pinch or use the + and − buttons to zoom in and out.',
        Demo: GraphPanZoomDemo,
      },
      {
        title: 'Focus or see it all',
        body: 'Focus area zooms in on the pieces inside the circle. Whole graph shows every piece at once.',
        Demo: GraphModesDemo,
      },
      {
        title: 'Tap a piece',
        body: 'Tap any dot to see the piece. Tap the price to open the store, Find it to search with AI, or the arrow for the next piece nearby.',
        Demo: GraphSelectDemo,
      },
      {
        title: 'Likes move your taste',
        body: 'Like a piece and your blue dot moves toward it, so the map keeps up as your style changes.',
        Demo: GraphTasteDemo,
      },
      {
        title: 'Previews and My taste',
        body: 'Tap Hide images or Show images beside My taste to hide or show pictures on the map. Tap My taste to jump back to your blue dot.',
        Demo: GraphPreviewsDemo,
      },
    ],
  },
};

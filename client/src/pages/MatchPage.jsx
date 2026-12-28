import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { useMatch } from '../hooks/useMatch.js';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { ErrorState } from '../components/ui/ErrorState.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { ScoreHeader } from '../components/score/ScoreHeader.jsx';
import { CompactScore } from '../components/score/CompactScore.jsx';
import { RecentBalls } from '../components/score/RecentBalls.jsx';
import { LiveFeed } from '../components/feed/LiveFeed.jsx';
import { PredictionPanel } from '../components/prediction/PredictionPanel.jsx';
import { MiniLeaderboard } from '../components/leaderboard/MiniLeaderboard.jsx';
import { FanChat } from '../components/chat/FanChat.jsx';
import { AskTheMatch } from '../components/ask/AskTheMatch.jsx';
import { InningsSummary } from '../components/ask/InningsSummary.jsx';

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e) => setIsDesktop(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

export function MatchPage() {
  const { id = 'demo' } = useParams();
  const { isAuthenticated } = useAuth();
  const m = useMatch(id, isAuthenticated);
  const [mobileTab, setMobileTab] = useState('feed');
  const isDesktop = useIsDesktop();

  if (m.loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-16 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="h-96 lg:col-span-8" />
          <Skeleton className="h-96 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (m.error) {
    return <ErrorState message={m.error} onRetry={m.reload} />;
  }

  const latestSummary = m.summaries[0] || null;
  const mobileTabs = [
    { id: 'feed', label: 'Feed' },
    { id: 'predict', label: 'Predict', dot: m.newWindowPulse && mobileTab !== 'predict' },
    { id: 'chat', label: 'Chat' },
    { id: 'ask', label: 'Ask' },
    { id: 'table', label: 'Table' }
  ];

  const handleTabChange = (tabId) => {
    setMobileTab(tabId);
    if (tabId === 'predict') m.clearWindowPulse();
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {m.announcement}
      </div>

      <CompactScore scoreboard={m.scoreboard} connState={m.connState} />

      <h1 className="sr-only">{m.match?.title || 'Live cricket match'}</h1>

      <ScoreHeader
        match={m.match}
        scoreboard={m.scoreboard}
        connState={m.connState}
        retryInSec={m.retryInSec}
        lastUpdatedAt={m.lastUpdatedAt}
        onRetry={m.retryNow}
      />

      <RecentBalls ballsDesc={m.ballsDesc} />

      {/* Render only active viewport layout (avoids mounting 2 copies of feed/chat/ask/predictions) */}
      {!isDesktop ? (
        <div className="flex flex-col gap-4">
          <Tabs tabs={mobileTabs} activeId={mobileTab} onChange={handleTabChange} />

          <div className={mobileTab === 'feed' ? 'flex flex-col gap-4' : 'hidden'}>
            {latestSummary && <InningsSummary summary={latestSummary} />}
            <LiveFeed
              ballsDesc={m.ballsDesc}
              hasOlder={m.hasOlder}
              loadingOlder={m.loadingOlder}
              onLoadOlder={m.loadOlderBalls}
            />
          </div>

          <div className={mobileTab === 'predict' ? 'block' : 'hidden'}>
            <PredictionPanel
              matchId={id}
              isAuthenticated={isAuthenticated}
              predictionWindow={m.predictionWindow}
              myPredictions={m.myPredictions}
              lastResult={m.lastResult}
              onSubmitted={m.refreshMyPredictions}
            />
          </div>

          <div className={mobileTab === 'chat' ? 'block' : 'hidden'}>
            <FanChat matchId={id} isAuthenticated={isAuthenticated} messages={m.chatMessages} />
          </div>

          <div className={mobileTab === 'ask' ? 'block' : 'hidden'}>
            <AskTheMatch matchId={id} />
          </div>

          <div className={mobileTab === 'table' ? 'block' : 'hidden'}>
            <MiniLeaderboard rows={m.leaderboard} me={m.leaderboardMe} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-5 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          <div className="col-span-3 lg:col-span-8 flex flex-col gap-4 lg:gap-5">
            <LiveFeed
              ballsDesc={m.ballsDesc}
              hasOlder={m.hasOlder}
              loadingOlder={m.loadingOlder}
              onLoadOlder={m.loadOlderBalls}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5">
              <div className={latestSummary ? '' : 'lg:col-span-2'}>
                <AskTheMatch matchId={id} />
              </div>
              {latestSummary && <InningsSummary summary={latestSummary} />}
            </div>
          </div>

          <div className="col-span-2 lg:col-span-4 flex flex-col gap-4 lg:gap-5">
            <PredictionPanel
              matchId={id}
              isAuthenticated={isAuthenticated}
              predictionWindow={m.predictionWindow}
              myPredictions={m.myPredictions}
              lastResult={m.lastResult}
              onSubmitted={m.refreshMyPredictions}
            />
            <MiniLeaderboard rows={m.leaderboard} me={m.leaderboardMe} />
            <FanChat matchId={id} isAuthenticated={isAuthenticated} messages={m.chatMessages} />
          </div>
        </div>
      )}
    </div>
  );
}

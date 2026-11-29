import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};

const loadLeaderboard = () =>
  getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
    .then(({ leaderboard }) => leaderboard);

export default function Leaderboard() {
  return (
    <CapabilityCard<LeaderboardEntry>
      title="Leaderboard"
      description="Compare team point totals."
      loadItems={loadLeaderboard}
      emptyText="No leaderboard scores found."
      renderItems={(entries) => (
        <ol className="list-group list-group-numbered">
          {entries.map((entry) => (
            <li className="list-group-item" key={`${entry.rank}-${entry.teamName}`}>
              {entry.teamName}: {entry.totalPoints} points
            </li>
          ))}
        </ol>
      )}
    />
  );
}

import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  name: string;
  mascot?: string;
  members: string[];
};

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      path="/api/teams"
      listKey="teams"
      emptyText="No teams found."
      renderItems={(teams) => (
        <ul className="list-group">
          {teams.map((team, index) => (
            <li className="list-group-item" key={`${team.name}-${index}`}>
              <strong>{team.name}</strong>
              {team.mascot && ` - ${team.mascot}`}
              {team.members.length > 0 && ` (${team.members.length} members)`}
            </li>
          ))}
        </ul>
      )}
    />
  );
}

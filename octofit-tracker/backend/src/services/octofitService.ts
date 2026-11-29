import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || type.trim().length === 0
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
    || !mongoose.isValidObjectId(userId)
    || !mongoose.isValidObjectId(teamId)
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (
    typeof name !== 'string'
    || name.trim().length === 0
    || typeof mascot !== 'string'
    || mascot.trim().length === 0
    || (members !== undefined && !Array.isArray(members))
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const memberIds = members === undefined ? [] : members;
  if (
    !memberIds.every((memberId) =>
      typeof memberId === 'string' && mongoose.isValidObjectId(memberId)
    )
  ) {
    throw Object.assign(new Error('Invalid team member ID'), { status: 400 });
  }

  const uniqueMemberIds = [...new Set(memberIds as string[])];
  if (uniqueMemberIds.length > 0) {
    const existingMemberCount = await User.countDocuments({ _id: { $in: uniqueMemberIds } });
    if (existingMemberCount !== uniqueMemberIds.length) {
      throw Object.assign(new Error('Team member not found'), { status: 404 });
    }
  }

  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: uniqueMemberIds,
  });

  if (uniqueMemberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: uniqueMemberIds } },
      { $set: { team: team._id } },
    );
  }

  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
  ]);

  const teamIds = totals.map(({ _id }) => _id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(
    teams.map((team) => [team._id.toString(), team.name]),
  );

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? '',
      totalPoints: entry.totalPoints,
    }))
    .filter((entry) => entry.teamName.length > 0)
    .sort((left, right) => right.totalPoints - left.totalPoints
      || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const user = await User.findOne({ email: userEmail.trim() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();

  const activityType = recentActivities.find((activity) =>
    typeof activity.type === 'string' && activity.type.trim().length > 0
  )?.type;
  const normalizedActivity = activityType?.toLowerCase();

  let focus = user.fitnessGoal?.toLowerCase();
  if (normalizedActivity === 'run' || normalizedActivity === 'cycle') {
    focus = 'endurance';
  } else if (normalizedActivity === 'strength') {
    focus = 'strength';
  } else if (normalizedActivity === 'walk' || normalizedActivity === 'mobility') {
    focus = normalizedActivity === 'walk' ? 'endurance' : 'mobility';
  }

  let workouts = await Workout.find(
    focus ? { focus } : {},
  ).lean();

  if (workouts.length === 0) {
    workouts = await Workout.find().limit(1).lean();
  }

  const reason = normalizedActivity
    ? `Matches your ${normalizedActivity} activity pattern and ${focus || 'fitness'} focus`
    : `Matches your ${focus || 'fitness'} goal`;

  return workouts.slice(0, 1).map((workout) => ({
    ...workout,
    reason,
  }));
}

export { User };

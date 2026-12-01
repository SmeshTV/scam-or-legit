import type { Signal, Verdict } from './cases';

export type Choice = Verdict;

export type CasePublic = {
  id: string;
  day: string;
  channel: string;
  sender: string;
  subject?: string;
  body: string;
  difficulty: 1 | 2 | 3;
};

export type Profile = {
  points: number;
  streak: number;
  best: number;
  correct: number;
  played: number;
  saved: number;
  lastDay: string;
};

export type Crowd = {
  scam: number;
  legit: number;
  players: number;
};

export type LeaderRow = {
  username: string;
  points: number;
};

export type InitResponse = {
  type: 'init';
  ok: boolean;
  message?: string;
  signedIn: boolean;
  username: string | null;
  caseOfTheDay: CasePublic | null;
  myVote: Choice | null;
  crowd: Crowd;
  profile: Profile;
  rank: number | null;
  top: LeaderRow[];
  week: string;
  minutesLeft: number;
  queue: number;
  rotation: number;
  caseNumber: number;
  yesterday: Crowd;
  boarded: boolean;
  reported: boolean;
};

export type Reveal = {
  verdict: Verdict;
  signals: Signal[];
  tip: string;
};

export type VoteResponse =
  | {
      type: 'vote';
      ok: true;
      alreadyVoted: false;
      correct: boolean;
      points: number;
      breakdown: { base: number; speedBonus: number; crowdBonus: number };
      crowd: Crowd;
      beatCrowd: boolean;
      profile: Profile;
      rank: number | null;
      reveal: Reveal;
    }
  | {
      type: 'vote';
      ok: true;
      alreadyVoted: true;
      crowd: Crowd;
      myVote: Choice | null;
      reveal: Reveal;
      profile: Profile;
      rank: number | null;
    }
  | { type: 'vote'; ok: false; message: string };

export type SubmitResponse = {
  type: 'submit';
  ok: boolean;
  message: string;
  queue: number;
};

export type ReportResponse = {
  type: 'report';
  ok: boolean;
  message: string;
};

export type ScoreCommentResponse = {
  type: 'score-comment';
  ok: boolean;
  message: string;
  permalink: string | null;
};

export type HelpResponse = {
  type: 'help';
  ok: boolean;
  message: string;
};

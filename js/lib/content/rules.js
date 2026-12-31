// Generated from spec/data/rules.json by npm run build:data. Don't edit.
export default {
 "note": "Numbers the app follows. They are design choices, so they live here where they are easy to change. docs/02-app-spec.md explains each one.",
 "review": {
  "boxesDays": [
   1,
   3,
   7,
   16,
   35
  ],
  "maxBoxMovesPerDay": 1,
  "retireCardAfterFastRights": 2,
  "newCardsPerDay": 5,
  "missesBeforeReword": 6
 },
 "pools": {
  "firstQuiz": {
   "new": 0.5,
   "earlier": 0.5,
   "listenFirstMinutes": 2
  },
  "otherDays": {
   "thisWeek": 0.5,
   "lastTwoWeeks": 0.3,
   "older": 0.2
  }
 },
 "weights": {
  "base": 1,
  "errorRate": 3,
  "inMixup": 2,
  "lastAnswers": 10
 },
 "order": {
  "maxSameAnswerInRow": 3,
  "mixupPartnerWithin": 5,
  "wrongComesBackAfter": [
   3,
   5
  ]
 },
 "levelUp": {
  "right": 9,
  "of": 10,
  "change": [
   "key",
   "sound",
   "octave"
  ]
 },
 "earlyUnlock": {
  "share": 0.85,
  "answers": 20
 },
 "rescue": {
  "share": 0.6,
  "answers": 12,
  "items": 2,
  "questions": 6
 },
 "bassBoost": {
  "db": 3,
  "removeAtShare": 0.8,
  "answers": 20
 },
 "session": {
  "gapDaysForReview": 7,
  "suggestStopAfter": 2,
  "extendMinutes": 5,
  "earSplit": {
   "sing": 3,
   "listen": 2,
   "quiz": 7
  }
 },
 "coldCheck": {
  "quietMinutes": 60,
  "holdMs": 700,
  "withinCents": 50,
  "trueNoteSec": 3,
  "imagineSec": 10,
  "extraChecks": 3
 },
 "noiseGap": {
  "seconds": 20,
  "skipAfter": 8
 },
 "rhythm": {
  "gapShare": 0.4,
  "fineToleranceMs": 50,
  "fineFromWeek": 14,
  "passShare": 0.9,
  "extraTapsPerBar": 1
 },
 "calibration": {
  "clicks": 16,
  "bpm": 100,
  "drop": 4,
  "maxSpreadMs": 40
 },
 "progress": {
  "mixupDays": 30,
  "keepAnswers": 500,
  "backupReminderDays": 30
 },
 "refPractice": {
  "minutes": {
   "20": 1,
   "30": 1,
   "50": 3,
   "70": 3
  },
  "checkDay": 5,
  "quietFirstMinutes": 5
 },
 "checkpoint": {
  "share": 0.5,
  "repairs": 2
 }
};

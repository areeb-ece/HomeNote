// Generated from spec/data/course.json by npm run build:data. Don't edit.
export default {
 "title": "Home Note",
 "weeksTotal": 32,
 "units": [
  {
   "unit": 1,
   "name": "Beat, notes and the home note",
   "fromWeek": 1,
   "toWeek": 2,
   "goal": "Keep steady time, find any note on the instrument, and hear which note feels like home."
  },
  {
   "unit": 2,
   "name": "Major scale and keys",
   "fromWeek": 3,
   "toWeek": 5,
   "goal": "Build any major scale from memory and hear notes as numbers from 1 to 7."
  },
  {
   "unit": 3,
   "name": "Intervals",
   "fromWeek": 6,
   "toWeek": 8,
   "goal": "Name, build and hear the distance between any two notes inside a key."
  },
  {
   "unit": "A",
   "name": "Checkpoint A",
   "fromWeek": 9,
   "toWeek": 9,
   "goal": "Nothing new. Test, repair, retest."
  },
  {
   "unit": 4,
   "name": "Triads and chords in a key",
   "fromWeek": 10,
   "toWeek": 13,
   "goal": "Build any basic chord, know the seven chords of a major key, and follow a bass line by ear."
  },
  {
   "unit": 5,
   "name": "Minor, pentatonic and modes",
   "fromWeek": 14,
   "toWeek": 16,
   "goal": "Move freely between major and minor, and recognize each mode by its telling note."
  },
  {
   "unit": 6,
   "name": "Progressions and voice leading",
   "fromWeek": 17,
   "toWeek": 20,
   "goal": "Explain why a progression works, connect chords smoothly, and write a melody over them."
  },
  {
   "unit": "B",
   "name": "Checkpoint B",
   "fromWeek": 21,
   "toWeek": 21,
   "goal": "Nothing new. One whole song by ear, explained out loud. A good place to stop or pause."
  },
  {
   "unit": 7,
   "name": "Sevenths and added notes",
   "fromWeek": 22,
   "toWeek": 23,
   "goal": "Read, build and hear richer chords, and know what the extra note does."
  },
  {
   "unit": 8,
   "name": "Chords from outside the key",
   "fromWeek": 24,
   "toWeek": 27,
   "goal": "Spot a note from outside the key, explain it, and use the same trick yourself."
  },
  {
   "unit": 9,
   "name": "Melody, form and odd meters",
   "fromWeek": 28,
   "toWeek": 30,
   "goal": "Turn two-bar ideas into full sections, and keep time when the meter is not 4/4."
  },
  {
   "unit": 10,
   "name": "Capstone",
   "fromWeek": 31,
   "toWeek": 32,
   "goal": "Use everything without prompts."
  }
 ],
 "session": {
  "blocks": [
   {
    "id": "cold",
    "name": "Cold note",
    "what": "Reference pitch, before any other sound."
   },
   {
    "id": "ref",
    "name": "Your notes",
    "what": "From reference stage 2: one note at a time, is it one of yours, or which is it. Part of the cold note's minutes."
   },
   {
    "id": "recall",
    "name": "Recall",
    "what": "Due cards, then one older thing written from memory."
   },
   {
    "id": "ear",
    "name": "Ear",
    "what": "Sing 3 min, listen with answers shown 2 min, quiz 7 min."
   },
   {
    "id": "rhythm",
    "name": "Rhythm",
    "what": "One pattern: listen, tap, play."
   },
   {
    "id": "main",
    "name": "Main",
    "what": "New idea on days 1, 2 and 4. Mixed problems on days 3 and 5."
   },
   {
    "id": "play",
    "name": "Play and write",
    "what": "The idea on the instrument in two keys, then something short of your own."
   },
   {
    "id": "exit",
    "name": "Exit",
    "what": "Close everything. One sentence, one example, one card."
   }
  ],
  "minutes": {
   "5": {
    "recall": 2,
    "ear": 3
   },
   "20": {
    "cold": 2,
    "recall": 3,
    "ear": 6,
    "main": 5,
    "play": 4
   },
   "30": {
    "cold": 3,
    "recall": 3,
    "ear": 8,
    "main": 10,
    "play": 5,
    "exit": 1
   },
   "50": {
    "cold": 5,
    "recall": 5,
    "ear": 12,
    "rhythm": 3,
    "main": 10,
    "play": 12,
    "exit": 3
   },
   "70": {
    "cold": 5,
    "recall": 5,
    "ear": 15,
    "rhythm": 5,
    "main": 10,
    "play": 27,
    "exit": 3
   }
  },
  "default": "50",
  "projectMinutes": {
   "full": {
    "cold": 5,
    "song": 30,
    "write": 30,
    "quiz": 10
   },
   "short": {
    "cold": 3,
    "song": 18,
    "write": 18,
    "quiz": 6
   }
  },
  "days": [
   {
    "day": 1,
    "kind": "lesson",
    "lesson": 1,
    "main": "lesson 1"
   },
   {
    "day": 2,
    "kind": "lesson",
    "lesson": 2,
    "main": "lesson 2"
   },
   {
    "day": 3,
    "kind": "mixed",
    "mix": {
     "lessons": [
      1,
      2
     ],
     "olderUnits": 1
    },
    "main": "mixed problems: lessons 1 and 2 with one older unit"
   },
   {
    "day": 4,
    "kind": "lesson",
    "lesson": 3,
    "main": "lesson 3"
   },
   {
    "day": 5,
    "kind": "selfTest",
    "mix": {
     "thisWeek": 5,
     "previousUnit": 3,
     "older": 2
    },
    "minEarOrInstrument": 3,
    "lastWeekOfUnit": "passTest",
    "passTestTakes": [
     "main",
     "play"
    ],
    "main": "self-test: 5 this week, 3 previous unit, 2 older, at least 3 by ear or instrument; on a unit's last week the pass test replaces main and play"
   },
   {
    "day": 6,
    "kind": "project",
    "main": "project"
   },
   {
    "day": 7,
    "kind": "off",
    "main": "off"
   }
  ],
  "thirtyMinuteRule": "On 30 minutes a day, the week's rhythm pattern replaces the first 2 minutes of the ear block on days 2, 4 and 5.",
  "twentyMinuteRule": "On 20 minutes a day, each new lesson takes two sessions (learn, then play and write), so a teaching week has 8 sessions instead of 5 and the course takes about a year. The week's rhythm pattern replaces the first 2 minutes of the ear block on days 2 and 5. The project stays, in its short version.",
  "checkpointDays": [
   {
    "day": 1,
    "kind": "writtenTest",
    "main": "mixed written test"
   },
   {
    "day": 2,
    "kind": "earTest",
    "main": "mixed ear test"
   },
   {
    "day": 3,
    "kind": "repair",
    "rank": 1,
    "main": "repair weakest skill"
   },
   {
    "day": 4,
    "kind": "repair",
    "rank": 2,
    "main": "repair second weakest skill"
   },
   {
    "day": 5,
    "kind": "retest",
    "main": "retest"
   },
   {
    "day": 6,
    "kind": "project",
    "main": "project"
   },
   {
    "day": 7,
    "kind": "off",
    "main": "off"
   }
  ],
  "emptyPool": "When a day asks for an earlier unit and there is none, take those questions from this week.",
  "capstoneDays": {
   "31": [
    {
     "day": 1,
     "kind": "unitRetest",
     "unit": 2
    },
    {
     "day": 2,
     "kind": "unitRetest",
     "unit": 3
    },
    {
     "day": 3,
     "kind": "transcribe"
    },
    {
     "day": 4,
     "kind": "unitRetest",
     "unit": 4
    },
    {
     "day": 5,
     "kind": "transcribe"
    },
    {
     "day": 6,
     "kind": "project"
    },
    {
     "day": 7,
     "kind": "off"
    }
   ],
   "32": [
    {
     "day": 1,
     "kind": "unitRetest",
     "unit": 5
    },
    {
     "day": 2,
     "kind": "unitRetest",
     "unit": 6
    },
    {
     "day": 3,
     "kind": "transcribe"
    },
    {
     "day": 4,
     "kind": "transcribe"
    },
    {
     "day": 5,
     "kind": "passTest"
    },
    {
     "day": 6,
     "kind": "project",
     "songTakesAll": true
    },
    {
     "day": 7,
     "kind": "off"
    }
   ]
  },
  "capstoneRule": "Main and Play and write run together on these days. A transcription is saved and carried on in the next one.",
  "rhythmInsideEar": {
   "20": {
    "days": [
     2,
     5
    ],
    "minutes": 2
   },
   "30": {
    "days": [
     2,
     4,
     5
    ],
    "minutes": 2
   }
  },
  "splitLessons": {
   "minutes": [
    "20"
   ],
   "parts": [
    [
     "hear",
     "sing",
     "name"
    ],
    [
     "play",
     "write"
    ]
   ]
  }
 },
 "referencePitch": [
  {
   "stage": 1,
   "name": "Own one note",
   "weeks": [
    1,
    6
   ],
   "notes": [
    "E"
   ],
   "drills": [
    {
     "drill": "ref-cold",
     "params": {
      "notes": [
       "E"
      ]
     }
    }
   ],
   "advance": "First check of the day within 50 cents on 8 of 10 days.",
   "pass": {
    "kind": "cold",
    "withinCents": 50,
    "hits": 8,
    "of": 10
   }
  },
  {
   "stage": 2,
   "name": "Add A",
   "weeks": [
    7,
    10
   ],
   "notes": [
    "E",
    "A"
   ],
   "drills": [
    {
     "drill": "ref-cold",
     "params": {
      "notes": [
       "E",
       "A"
      ]
     }
    },
    {
     "drill": "ref-detect",
     "params": {
      "notes": [
       "E",
       "A"
      ]
     }
    }
   ],
   "advance": "First check within 50 cents on 8 of 10 days, notes in random order.",
   "pass": {
    "kind": "cold",
    "withinCents": 50,
    "hits": 8,
    "of": 10
   }
  },
  {
   "stage": 3,
   "name": "Add C",
   "weeks": [
    11,
    14
   ],
   "notes": [
    "E",
    "A",
    "C"
   ],
   "drills": [
    {
     "drill": "ref-cold",
     "params": {
      "notes": [
       "E",
       "A",
       "C"
      ]
     }
    },
    {
     "drill": "ref-detect",
     "params": {
      "notes": [
       "E",
       "A",
       "C"
      ]
     }
    }
   ],
   "advance": "First check within 50 cents on 8 of 10 days, notes in random order.",
   "pass": {
    "kind": "cold",
    "withinCents": 50,
    "hits": 8,
    "of": 10
   }
  },
  {
   "stage": 4,
   "name": "Name any note",
   "weeks": [
    15,
    24
   ],
   "notes": [
    "E",
    "A",
    "C"
   ],
   "drills": [
    {
     "drill": "ref-cold",
     "params": {
      "notes": [
       "E",
       "A",
       "C"
      ]
     }
    },
    {
     "drill": "ref-name",
     "params": {
      "limitSec": 10
     }
    }
   ],
   "advance": "18 of 24 random notes within 5 seconds each, no feedback, more than an octave between neighbours. Spread over three sessions of 8.",
   "pass": {
    "kind": "name",
    "hits": 18,
    "of": 24,
    "withinSec": 5,
    "perSession": 8,
    "feedback": false,
    "minJump": 13
   }
  },
  {
   "stage": 5,
   "name": "Use it in songs",
   "weeks": [
    25,
    32
   ],
   "notes": [
    "E",
    "A",
    "C"
   ],
   "drills": [
    {
     "drill": "ref-cold",
     "params": {
      "notes": [
       "E",
       "A",
       "C"
      ]
     }
    },
    {
     "drill": "ref-name",
     "params": {
      "limitSec": 5
     }
    },
    {
     "drill": "home-note",
     "params": {
      "modes": [
       "major",
       "minor"
      ],
      "nameIt": true
     }
    }
   ],
   "advance": "None. Name the key of each song before checking, and keep the 30-second cold check after the course.",
   "pass": null
  }
 ],
 "weeks": [
  {
   "week": 1,
   "unit": 1,
   "kind": "teach",
   "lessons": [
    "w01-1",
    "w01-2",
    "w01-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "home-note",
     "params": {}
    }
   ],
   "rhythm": [
    "r01a",
    "r01b",
    "r01c"
   ],
   "written": [
    {
     "drill": "fret-find",
     "params": {
      "strings": [
       6,
       5
      ]
     },
     "opensAfter": "w01-3"
    }
   ],
   "play": "Name and play every note on the two lowest strings.",
   "song": "Hum the home note of three songs you know, then find it on the neck.",
   "write": "A one-note riff using quarters and eighths."
  },
  {
   "week": 2,
   "unit": 1,
   "kind": "teach",
   "lessons": [
    "w02-1",
    "w02-2",
    "w02-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "ends-home",
     "params": {}
    },
    {
     "drill": "home-note",
     "params": {}
    }
   ],
   "rhythm": [
    "r02a",
    "r02b",
    "r02c"
   ],
   "written": [
    {
     "drill": "fret-find",
     "params": {
      "strings": [
       6,
       5,
       4,
       3,
       2,
       1
      ]
     },
     "opensAfter": "w02-2"
    },
    {
     "drill": "staff-read",
     "params": {
      "from": "E4",
      "to": "F5"
     },
     "opensAfter": "w02-3"
    }
   ],
   "play": "Name and play notes on all strings up to fret 12.",
   "song": "Find the home note of five songs.",
   "write": "A four-bar riff on one note with three different rhythms."
  },
  {
   "week": 3,
   "unit": 2,
   "kind": "teach",
   "lessons": [
    "w03-1",
    "w03-2",
    "w03-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "3",
       "5",
       "3",
       "1"
      ],
      "mode": "major"
     },
     "opensAfter": "w03-2"
    }
   ],
   "ear": [
    {
     "drill": "degree-id",
     "params": {
      "degrees": [
       "1",
       "3",
       "5"
      ],
      "keys": "one-per-day"
     },
     "opensAfter": "w03-2"
    }
   ],
   "rhythm": [
    "r03a",
    "r03b"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {
      "roots": [
       "C",
       "G",
       "F",
       "D",
       "A"
      ]
     },
     "opensAfter": "w03-1"
    }
   ],
   "play": "Play one scale shape from five roots, saying the numbers aloud.",
   "song": "Find home, then sing 1 3 5 over the song.",
   "write": "A two-bar phrase using only 1, 3 and 5."
  },
  {
   "week": 4,
   "unit": 2,
   "kind": "teach",
   "lessons": [
    "w04-1",
    "w04-2",
    "w04-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "4",
       "3",
       "2",
       "1"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "5",
       "4",
       "3"
      ],
      "mode": "major"
     },
     "opensAfter": "w04-1"
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "7",
       "1"
      ],
      "mode": "major"
     },
     "opensAfter": "w04-1"
    }
   ],
   "ear": [
    {
     "drill": "degree-id",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5"
      ],
      "keys": "two-per-day"
     }
    },
    {
     "drill": "echo",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5"
      ],
      "length": 3
     }
    }
   ],
   "rhythm": [
    "r04a",
    "r04b"
   ],
   "written": [
    {
     "drill": "key-signature",
     "params": {
      "signs": [
       "sharps"
      ]
     },
     "opensAfter": "w04-2"
    },
    {
     "drill": "key-signature",
     "params": {},
     "opensAfter": "w04-3"
    },
    {
     "drill": "spell-scale",
     "params": {}
    }
   ],
   "play": "Write phrases that end on a leaning note, then resolve them.",
   "song": "Play back 3-note phrases on one string.",
   "write": "Four bars that lean, then resolve."
  },
  {
   "week": 5,
   "unit": 2,
   "kind": "teach",
   "lessons": [
    "w05-1",
    "w05-2",
    "w05-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "6",
       "7",
       "1'"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "degree-id",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "6",
       "7"
      ],
      "keys": "random",
      "octaves": 2
     }
    },
    {
     "drill": "degree-seq",
     "params": {
      "length": 4
     },
     "opensAfter": "w05-3"
    }
   ],
   "rhythm": [
    "r05a",
    "r05b"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {}
    },
    {
     "drill": "key-signature",
     "params": {}
    }
   ],
   "play": "Work out a tune by ear and play it in three keys.",
   "song": "Transcribe a simple vocal melody or a tune from the library.",
   "write": "An eight-bar major melody that starts and ends on 1, then the same in two more keys."
  },
  {
   "week": 6,
   "unit": 3,
   "kind": "teach",
   "lessons": [
    "w06-1",
    "w06-2",
    "w06-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "6",
       "7"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "step-leap",
     "params": {}
    },
    {
     "drill": "interval-key",
     "params": {
      "set": [
       "M2",
       "m2",
       "M3",
       "m3"
      ],
      "directions": [
       "up"
      ]
     },
     "opensAfter": "w06-3"
    }
   ],
   "rhythm": [
    "r06a",
    "r06b"
   ],
   "written": [
    {
     "drill": "interval-name",
     "params": {},
     "opensAfter": "w06-2"
    },
    {
     "drill": "interval-build",
     "params": {},
     "opensAfter": "w06-2"
    }
   ],
   "play": "Learn the shapes for thirds on every pair of strings.",
   "song": "Transcribe four bars of a riff or melody.",
   "write": "A riff harmonized in thirds that stay in the key."
  },
  {
   "week": 7,
   "unit": 3,
   "kind": "teach",
   "lessons": [
    "w07-1",
    "w07-2",
    "w07-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "5",
       "1",
       "4",
       "1"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "4",
       "7",
       "1'"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "interval-key",
     "params": {
      "set": [
       "P4",
       "P5",
       "A4",
       "m2",
       "M2",
       "m3",
       "M3"
      ],
      "directions": [
       "up",
       "down"
      ]
     },
     "opensAfter": "w07-2"
    }
   ],
   "rhythm": [
    "r07a",
    "r07b"
   ],
   "written": [
    {
     "drill": "interval-name",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "d5",
       "P5",
       "m6",
       "M6",
       "m7",
       "M7",
       "P8"
      ]
     },
     "opensAfter": "w07-2"
    }
   ],
   "play": "Harmonize a riff in fifths, then in fourths.",
   "song": "Play back 5-note phrases from a song.",
   "write": "The same riff harmonized in fifths. Compare it with the thirds."
  },
  {
   "week": 8,
   "unit": 3,
   "kind": "teach",
   "lessons": [
    "w08-1",
    "w08-2",
    "w08-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "6",
       "1",
       "7",
       "1"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "interval-key",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "P5",
       "m6",
       "M6",
       "m7",
       "M7",
       "P8"
      ],
      "directions": [
       "up",
       "down"
      ]
     }
    }
   ],
   "rhythm": [
    "r08a",
    "r08b",
    "r08c"
   ],
   "written": [
    {
     "drill": "interval-build",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "d5",
       "P5",
       "m6",
       "M6",
       "m7",
       "M7",
       "P8"
      ],
      "directions": [
       "up",
       "down"
      ]
     },
     "opensAfter": "w08-1"
    }
   ],
   "play": "Harmonize a melody in thirds that stay in the key.",
   "song": "Transcribe a riff or melody with wide leaps.",
   "write": "Note which harmony sounds tense, sweet or heavy."
  },
  {
   "week": 9,
   "unit": "A",
   "kind": "checkpoint",
   "lessons": [],
   "sing": [],
   "ear": [],
   "rhythm": [
    "r01b",
    "r04a",
    "r05a",
    "r06b",
    "r08b"
   ],
   "written": [],
   "play": "Practise your two weakest skills.",
   "song": "Work out an eight-bar melody by ear, with its rhythm and numbers.",
   "write": "Repair work only."
  },
  {
   "week": 10,
   "unit": 4,
   "kind": "teach",
   "lessons": [
    "w10-1",
    "w10-2",
    "w10-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "3",
       "5",
       "3",
       "1"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b3",
       "5",
       "b3",
       "1"
      ],
      "mode": "minor"
     },
     "opensAfter": "w10-1"
    }
   ],
   "ear": [
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "min"
      ]
     },
     "opensAfter": "w10-1"
    },
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug"
      ]
     },
     "opensAfter": "w10-2"
    },
    {
     "drill": "interval-free",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "P5",
       "P8"
      ],
      "directions": [
       "up",
       "down"
      ]
     }
    }
   ],
   "rhythm": [
    "r10a",
    "r10b"
   ],
   "written": [
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj",
       "min"
      ]
     },
     "opensAfter": "w10-1"
    },
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug"
      ]
     },
     "opensAfter": "w10-2"
    }
   ],
   "play": "Build major and minor triads from all 12 notes.",
   "song": "Label every chord in one song major or minor.",
   "write": "A two-chord riff that changes only the third."
  },
  {
   "week": 11,
   "unit": 4,
   "kind": "teach",
   "lessons": [
    "w11-1",
    "w11-2",
    "w11-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "4",
       "5",
       "1"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "bass-move",
     "params": {
      "degrees": [
       "1",
       "4",
       "5"
      ]
     },
     "opensAfter": "w11-3"
    },
    {
     "drill": "interval-free",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "P5",
       "m6",
       "M6",
       "m7",
       "M7",
       "P8"
      ],
      "directions": [
       "up",
       "down"
      ]
     }
    }
   ],
   "rhythm": [
    "r11a",
    "r11b"
   ],
   "written": [
    {
     "drill": "chords-of-key",
     "params": {},
     "opensAfter": "w11-1"
    },
    {
     "drill": "roman-label",
     "params": {},
     "opensAfter": "w11-2"
    }
   ],
   "play": "Play I, IV and V in five keys.",
   "song": "Chart one three-chord song in numerals.",
   "write": "An eight-bar loop using I, IV and V."
  },
  {
   "week": 12,
   "unit": 4,
   "kind": "teach",
   "lessons": [
    "w12-1",
    "w12-2",
    "w12-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "6,",
       "4",
       "5"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "bass-move",
     "params": {
      "degrees": [
       "1",
       "2",
       "4",
       "5",
       "6"
      ]
     },
     "opensAfter": "w12-1"
    },
    {
     "drill": "progression-id",
     "params": {
      "chords": [
       "I",
       "IV",
       "V",
       "vi"
      ]
     },
     "opensAfter": "w12-1"
    }
   ],
   "rhythm": [
    "r12a",
    "r12b"
   ],
   "written": [
    {
     "drill": "roman-label",
     "params": {}
    },
    {
     "drill": "chords-of-key",
     "params": {}
    }
   ],
   "play": "Reduce three songs you play to numerals.",
   "song": "Chart one song that uses vi.",
   "write": "Swap one chord of your loop for vi or ii."
  },
  {
   "week": 13,
   "unit": 4,
   "kind": "teach",
   "lessons": [
    "w13-1",
    "w13-2",
    "w13-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "7,",
       "6,",
       "5,"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "inversion-id",
     "params": {
      "inversions": [
       0,
       1
      ]
     },
     "opensAfter": "w13-1"
    },
    {
     "drill": "interval-free",
     "params": {
      "set": [
       "m2",
       "M2",
       "m3",
       "M3",
       "P4",
       "A4",
       "P5",
       "m6",
       "M6",
       "m7",
       "M7",
       "P8"
      ],
      "play": "harmonic"
     }
    }
   ],
   "rhythm": [
    "r13a",
    "r13b"
   ],
   "written": [
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug"
      ]
     }
    },
    {
     "drill": "roman-label",
     "params": {}
    }
   ],
   "play": "Rewrite a progression so the bass moves mostly by step.",
   "song": "Chart a song whose bass is not always the root.",
   "write": "An eight-bar loop with at least one inversion."
  },
  {
   "week": 14,
   "unit": 5,
   "kind": "teach",
   "lessons": [
    "w14-1",
    "w14-2",
    "w14-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "2",
       "b3",
       "4",
       "5",
       "b6",
       "b7",
       "1'"
      ],
      "mode": "minor"
     },
     "opensAfter": "w14-1"
    }
   ],
   "ear": [
    {
     "drill": "degree-id",
     "params": {
      "mode": "minor",
      "degrees": [
       "1",
       "2",
       "b3",
       "4",
       "5",
       "b6",
       "b7"
      ],
      "octaves": 2,
      "keys": "random"
     },
     "opensAfter": "w14-1"
    }
   ],
   "rhythm": [
    "r14a",
    "r14b"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "naturalMinor"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w14-1"
    },
    {
     "drill": "chords-of-key",
     "params": {
      "modes": [
       "minor"
      ]
     },
     "opensAfter": "w14-2"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "naturalMinor",
       "harmonicMinor"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w14-3"
    }
   ],
   "play": "Turn a major riff into minor by changing three notes.",
   "song": "Work out one minor-key riff.",
   "write": "A minor riff over i, bVI and bVII."
  },
  {
   "week": 15,
   "unit": 5,
   "kind": "teach",
   "lessons": [
    "w15-1",
    "w15-2",
    "w15-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b3",
       "4",
       "5",
       "b7",
       "1'"
      ],
      "mode": "minor"
     },
     "opensAfter": "w15-2"
    }
   ],
   "ear": [
    {
     "drill": "degree-id",
     "params": {
      "mode": "minor",
      "degrees": [
       "5",
       "b6",
       "6",
       "b7",
       "7"
      ],
      "octaves": 1,
      "keys": "random"
     },
     "opensAfter": "w15-1"
    },
    {
     "drill": "degree-seq",
     "params": {
      "mode": "minor",
      "degrees": [
       "1",
       "2",
       "b3",
       "4",
       "5",
       "b6",
       "b7"
      ],
      "length": 4
     }
    }
   ],
   "rhythm": [
    "r15a",
    "r15b"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "melodicMinor"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w15-1"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "majorPentatonic"
      ],
      "roots": "drillKeysMajor"
     },
     "opensAfter": "w15-2"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "minorPentatonic"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w15-2"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "blues"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w15-3"
    }
   ],
   "play": "Improvise for two minutes using only five notes.",
   "song": "Work out a blues or pentatonic riff.",
   "write": "A riff that uses only minor pentatonic."
  },
  {
   "week": 16,
   "unit": 5,
   "kind": "teach",
   "lessons": [
    "w16-1",
    "w16-2",
    "w16-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b2",
       "1"
      ],
      "mode": "minor"
     },
     "opensAfter": "w16-1"
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "5",
       "6",
       "5"
      ],
      "mode": "minor"
     },
     "opensAfter": "w16-1"
    }
   ],
   "ear": [
    {
     "drill": "mode-id",
     "params": {
      "set": [
       "naturalMinor",
       "dorian",
       "phrygian"
      ]
     },
     "opensAfter": "w16-1"
    },
    {
     "drill": "mode-id",
     "params": {},
     "opensAfter": "w16-3"
    }
   ],
   "rhythm": [
    "r16a"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "dorian",
       "phrygian"
      ],
      "roots": "drillKeysMinor"
     },
     "opensAfter": "w16-1"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "mixolydian"
      ],
      "roots": "drillKeysMajor"
     },
     "opensAfter": "w16-2"
    },
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "lydian"
      ],
      "roots": "drillKeysMajor"
     },
     "opensAfter": "w16-3"
    },
    {
     "drill": "telling-note",
     "params": {},
     "opensAfter": "w16-3"
    }
   ],
   "play": "Play each mode over a low E drone, leaning on its telling note.",
   "song": "Find a song in Dorian, Phrygian or Mixolydian and name its telling note.",
   "write": "One riff in natural minor, Dorian, Phrygian and Mixolydian with the same rhythm."
  },
  {
   "week": 17,
   "unit": 6,
   "kind": "teach",
   "lessons": [
    "w17-1",
    "w17-2",
    "w17-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "7,",
       "1"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "4",
       "3"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "cadence-id",
     "params": {
      "level": "open-closed"
     },
     "opensAfter": "w17-2"
    },
    {
     "drill": "cadence-id",
     "params": {
      "level": "four"
     },
     "opensAfter": "w17-3"
    }
   ],
   "rhythm": [
    "r17a",
    "r17b"
   ],
   "written": [
    {
     "drill": "chord-job",
     "params": {},
     "opensAfter": "w17-1"
    },
    {
     "drill": "chord-job",
     "params": {
      "modes": [
       "major",
       "minor"
      ]
     },
     "opensAfter": "w17-3"
    }
   ],
   "play": "Write four different endings for one phrase.",
   "song": "Label the end of each phrase in one song.",
   "write": "Four bars: an opening progression."
  },
  {
   "week": 18,
   "unit": 6,
   "kind": "teach",
   "lessons": [
    "w18-1",
    "w18-2",
    "w18-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "5,",
       "6,",
       "4,"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b7,",
       "b6,",
       "5,"
      ],
      "mode": "minor"
     },
     "opensAfter": "w18-3"
    }
   ],
   "ear": [
    {
     "drill": "progression-id",
     "params": {
      "chords": [
       "I",
       "ii",
       "iii",
       "IV",
       "V",
       "vi"
      ]
     },
     "opensAfter": "w18-1"
    },
    {
     "drill": "progression-id",
     "params": {
      "mode": "minor",
      "chords": [
       "i",
       "iv",
       "v",
       "V",
       "bIII",
       "bVI",
       "bVII"
      ]
     },
     "opensAfter": "w18-3"
    }
   ],
   "rhythm": [
    "r18a",
    "r18b"
   ],
   "written": [
    {
     "drill": "roman-label",
     "params": {
      "modes": [
       "major",
       "minor"
      ]
     }
    }
   ],
   "play": "Play three loops in four keys.",
   "song": "Chart two songs built on loops.",
   "write": "A second progression that contrasts with the first."
  },
  {
   "week": 19,
   "unit": 6,
   "kind": "teach",
   "lessons": [
    "w19-1",
    "w19-2",
    "w19-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "6",
       "7"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "line-follow",
     "params": {
      "line": "top"
     },
     "opensAfter": "w19-1"
    },
    {
     "drill": "line-follow",
     "params": {
      "line": "bass"
     }
    }
   ],
   "rhythm": [
    "r19a",
    "r19b"
   ],
   "written": [
    {
     "drill": "voice-lead",
     "params": {},
     "opensAfter": "w19-1"
    }
   ],
   "play": "Play a whole loop with triads inside three frets.",
   "song": "Work out the top line and the bass of one section.",
   "write": "A bass line for both progressions."
  },
  {
   "week": 20,
   "unit": 6,
   "kind": "teach",
   "lessons": [
    "w20-1",
    "w20-2",
    "w20-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "5",
       "4",
       "3"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "3",
       "4",
       "3"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "progression-id",
     "params": {
      "chords": [
       "I",
       "ii",
       "iii",
       "IV",
       "V",
       "vi",
       "I@3",
       "V@3",
       "I@5"
      ]
     }
    }
   ],
   "rhythm": [
    "r10b",
    "r12b",
    "r14a",
    "r15a",
    "r17a",
    "r19a"
   ],
   "written": [
    {
     "drill": "roman-label",
     "params": {}
    },
    {
     "drill": "chord-job",
     "params": {}
    }
   ],
   "play": "Write a melody over a loop and label each note as chord note or not.",
   "song": "Transcribe a full chorus: melody, bass and chords.",
   "write": "Finish the 16-bar piece: two progressions, bass and melody."
  },
  {
   "week": 21,
   "unit": "B",
   "kind": "checkpoint",
   "lessons": [],
   "sing": [],
   "ear": [],
   "rhythm": [
    "r11a",
    "r13a",
    "r18b"
   ],
   "written": [],
   "play": "Repair whatever got stuck.",
   "song": "Work out the key, form, bass, chords and main melody of one song.",
   "write": "Record a five-minute explanation as if teaching a friend."
  },
  {
   "week": 22,
   "unit": 7,
   "kind": "teach",
   "lessons": [
    "w22-1",
    "w22-2",
    "w22-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "3",
       "5",
       "7"
      ],
      "mode": "major"
     },
     "opensAfter": "w22-1"
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "3",
       "5",
       "b7"
      ],
      "mode": "major"
     },
     "opensAfter": "w22-1"
    }
   ],
   "ear": [
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "min",
       "maj7",
       "7",
       "m7"
      ]
     },
     "opensAfter": "w22-1"
    },
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj7",
       "7",
       "m7"
      ]
     },
     "opensAfter": "w22-1"
    }
   ],
   "rhythm": [
    "r22a",
    "r22b"
   ],
   "written": [
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj7",
       "7",
       "m7"
      ]
     },
     "opensAfter": "w22-1"
    },
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj7",
       "7",
       "m7",
       "m7b5",
       "dim7"
      ]
     },
     "opensAfter": "w22-2"
    }
   ],
   "play": "Turn a triad loop into a seventh-chord loop.",
   "song": "Find the seventh chords in one song.",
   "write": "Rearrange an old loop with seventh chords."
  },
  {
   "week": 23,
   "unit": 7,
   "kind": "teach",
   "lessons": [
    "w23-1",
    "w23-2",
    "w23-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "5",
       "4",
       "3"
      ],
      "mode": "major"
     }
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "7,",
       "1"
      ],
      "mode": "major"
     }
    }
   ],
   "ear": [
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug",
       "sus4",
       "maj7",
       "7",
       "m7",
       "m7b5",
       "dim7"
      ]
     },
     "opensAfter": "w23-2"
    },
    {
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "sus2",
       "sus4",
       "add9"
      ]
     },
     "opensAfter": "w23-2"
    }
   ],
   "rhythm": [
    "r23a",
    "r23b"
   ],
   "written": [
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "sus2",
       "sus4",
       "add9"
      ]
     },
     "opensAfter": "w23-2"
    },
    {
     "drill": "spell-chord",
     "params": {
      "set": [
       "sus2",
       "sus4",
       "add9",
       "9",
       "maj9",
       "m9"
      ]
     },
     "opensAfter": "w23-3"
    }
   ],
   "play": "Write the same progression plain, then rich.",
   "song": "Find a sus or add9 chord in a real song.",
   "write": "Rearrange an earlier piece with at least three new chord types."
  },
  {
   "week": 24,
   "unit": 8,
   "kind": "teach",
   "lessons": [
    "w24-1",
    "w24-2",
    "w24-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "4",
       "#4",
       "5"
      ],
      "mode": "major"
     },
     "opensAfter": "w24-2"
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "5",
       "#5",
       "6"
      ],
      "mode": "major"
     },
     "opensAfter": "w24-3"
    }
   ],
   "ear": [
    {
     "drill": "outside-detect",
     "params": {
      "labels": [
       "V/V"
      ]
     },
     "opensAfter": "w24-2"
    },
    {
     "drill": "outside-detect",
     "params": {
      "labels": [
       "V/V",
       "V/vi",
       "V/ii"
      ]
     },
     "opensAfter": "w24-3"
    }
   ],
   "rhythm": [
    "r24a",
    "r24b",
    "r24c"
   ],
   "written": [
    {
     "drill": "roman-label",
     "params": {
      "chords": [
       "I",
       "ii",
       "IV",
       "V",
       "vi",
       "V/V",
       "V/vi",
       "V/ii"
      ],
      "length": 5
     },
     "opensAfter": "w24-3"
    }
   ],
   "play": "Put one borrowed V into an old progression.",
   "song": "Find a real song with a borrowed V and explain it in two sentences.",
   "write": "A progression with a borrowed V."
  },
  {
   "week": 25,
   "unit": 8,
   "kind": "teach",
   "lessons": [
    "w25-1",
    "w25-2",
    "w25-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "6",
       "b6",
       "5"
      ],
      "mode": "major"
     },
     "opensAfter": "w25-1"
    },
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "b6",
       "b7",
       "1'"
      ],
      "mode": "major"
     },
     "opensAfter": "w25-2"
    }
   ],
   "ear": [
    {
     "drill": "outside-name",
     "params": {
      "degrees": [
       "b3",
       "b6",
       "b7"
      ]
     },
     "opensAfter": "w25-2"
    },
    {
     "drill": "outside-detect",
     "params": {
      "labels": [
       "iv",
       "bVI",
       "bVII",
       "V/V"
      ]
     },
     "opensAfter": "w25-2"
    }
   ],
   "rhythm": [
    "r25a",
    "r25b"
   ],
   "written": [
    {
     "drill": "roman-label",
     "params": {
      "chords": [
       "I",
       "IV",
       "V",
       "vi",
       "iv",
       "bVI",
       "bVII",
       "bIII"
      ],
      "length": 5
     },
     "opensAfter": "w25-2"
    }
   ],
   "play": "Write a major chorus with one chord from minor.",
   "song": "Find a real song with a chord from the parallel key and explain it.",
   "write": "A chorus with iv, bVI or bVII."
  },
  {
   "week": 26,
   "unit": 8,
   "kind": "teach",
   "lessons": [
    "w26-1",
    "w26-2",
    "w26-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1",
       "5"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "key-change",
     "params": {
      "targets": [
       "stay",
       "5",
       "4"
      ]
     },
     "opensAfter": "w26-1"
    },
    {
     "drill": "key-change",
     "params": {},
     "opensAfter": "w26-3"
    }
   ],
   "rhythm": [
    "r26a"
   ],
   "written": [
    {
     "drill": "key-signature",
     "params": {
      "modes": [
       "major",
       "minor"
      ]
     }
    }
   ],
   "play": "Write eight bars that move to a nearby key and return.",
   "song": "Find a real song that changes key and mark the moment.",
   "write": "A key change through a shared chord."
  },
  {
   "week": 27,
   "unit": 8,
   "kind": "teach",
   "lessons": [
    "w27-1",
    "w27-2",
    "w27-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b2",
       "1"
      ],
      "mode": "minor"
     },
     "opensAfter": "w27-1"
    }
   ],
   "ear": [
    {
     "drill": "outside-name",
     "params": {
      "degrees": [
       "b2",
       "b3",
       "#4",
       "b6",
       "b7"
      ]
     },
     "opensAfter": "w27-1"
    },
    {
     "drill": "mode-id",
     "params": {}
    }
   ],
   "rhythm": [
    "r27a",
    "r27b"
   ],
   "written": [
    {
     "drill": "spell-scale",
     "params": {
      "scales": [
       "wholeTone",
       "diminishedWH"
      ],
      "roots": [
       "C",
       "D",
       "E",
       "F",
       "G",
       "A"
      ]
     },
     "opensAfter": "w27-3"
    }
   ],
   "play": "Write a riff that uses b2 or the tritone on purpose.",
   "song": "Work out a chromatic riff.",
   "write": "A riff built on b2 or a tritone."
  },
  {
   "week": 28,
   "unit": 9,
   "kind": "teach",
   "lessons": [
    "w28-1",
    "w28-2",
    "w28-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "degrees": [
       "1",
       "2",
       "3",
       "4",
       "5",
       "6",
       "7"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "phrase-memory",
     "params": {
      "bars": 2
     }
    }
   ],
   "rhythm": [
    "r28a",
    "r28b"
   ],
   "written": [
    {
     "drill": "explain",
     "params": {},
     "opensAfter": "w28-1"
    },
    {
     "drill": "rhythm-id",
     "params": {}
    }
   ],
   "play": "Develop one motif three different ways.",
   "song": "Transcribe a melody and mark its motif each time it returns.",
   "write": "One motif, three variations."
  },
  {
   "week": 29,
   "unit": 9,
   "kind": "teach",
   "lessons": [
    "w29-1",
    "w29-2",
    "w29-3"
   ],
   "sing": [
    {
     "drill": "sing-degree",
     "params": {
      "mode": "minor",
      "degrees": [
       "1",
       "2",
       "b3",
       "4",
       "5",
       "b6",
       "b7"
      ]
     }
    }
   ],
   "ear": [
    {
     "drill": "form-map",
     "params": {
      "sections": 3,
      "bars": 32
     },
     "opensAfter": "w29-1"
    }
   ],
   "rhythm": [
    "r29a",
    "r29b"
   ],
   "written": [
    {
     "drill": "explain",
     "params": {},
     "opensAfter": "w29-1"
    }
   ],
   "play": "Lay out a full song with empty sections.",
   "song": "Map the form of three songs with bar counts.",
   "write": "Two contrasting sections."
  },
  {
   "week": 30,
   "unit": 9,
   "kind": "teach",
   "lessons": [
    "w30-1",
    "w30-2",
    "w30-3"
   ],
   "sing": [
    {
     "drill": "sing-pattern",
     "params": {
      "pattern": [
       "1",
       "b3",
       "4",
       "5",
       "b7",
       "1'"
      ],
      "mode": "minor"
     }
    }
   ],
   "ear": [
    {
     "drill": "phrase-memory",
     "params": {
      "bars": 2
     }
    },
    {
     "drill": "form-map",
     "params": {
      "sections": 4,
      "bars": 48
     }
    }
   ],
   "rhythm": [
    "r30a",
    "r30b",
    "r30c"
   ],
   "written": [
    {
     "drill": "rhythm-id",
     "params": {}
    }
   ],
   "play": "Write an eight-bar riff in 5/4 or 7/8.",
   "song": "Work out a riff in an odd meter.",
   "write": "An eight-bar odd-meter riff."
  },
  {
   "week": 31,
   "unit": 10,
   "kind": "capstone",
   "lessons": [],
   "sing": [],
   "ear": [],
   "rhythm": [
    "r22a",
    "r23a",
    "r24b",
    "r28a"
   ],
   "written": [],
   "play": "Work on the two-minute piece.",
   "song": "Work out the verse and chorus of one song you have never charted: key, form, bass, chords and melody.",
   "write": "A finished two-minute piece: two sections, one outside chord or mode change, melody over chords.",
   "main": [
    {
     "drill": "dictation",
     "params": {
      "bars": 8,
      "level": 3
     }
    }
   ]
  },
  {
   "week": 32,
   "unit": 10,
   "kind": "capstone",
   "lessons": [],
   "sing": [],
   "ear": [],
   "rhythm": [
    "r25a",
    "r27a",
    "r29a",
    "r30a"
   ],
   "written": [],
   "play": "Finish and annotate the piece.",
   "song": "Analyse a song you have never studied, from recording to full chart. It takes the whole project, song and writing time together.",
   "write": "One page, in the exit note or on paper: the key, the numerals, and the reason for three choices.",
   "main": [
    {
     "drill": "dictation",
     "params": {
      "bars": 16,
      "level": 3
     }
    }
   ]
  }
 ]
};

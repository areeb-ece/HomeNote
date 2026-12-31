// Generated from spec/data/tests.json by npm run build:data. Don't edit.
export default {
 "rules": {
  "takeTwice": "On the unit's last day 5, and again a week later. The second score is the one that matters.",
  "metAll": "Move on.",
  "missedOneNarrowly": "Within 2 questions of the pass mark: move on, and make that skill the ear or recall drill for two weeks.",
  "missedMore": "Two targets missed, or one missed badly: repeat the unit's last week once, then move on either way.",
  "skip": "A unit whose test is passed at placement is skipped and its items go into mixed review.",
  "writtenButNotEar": "Passed the written tasks but not the ear ones: start at the later unit and run the ear drills from Unit 2 alongside it.",
  "numbers": {
   "retestAfterDays": 7,
   "narrowMargin": 2,
   "extraPracticeWeeks": 2,
   "unitRepeats": 1
  },
  "pause": "A test that outlasts its block stops at the end of a question and carries on in the next session. The position moves when it is finished."
 },
 "tests": [
  {
   "unit": 1,
   "items": [
    {
     "id": "u1-1",
     "label": "Find home in generated phrases",
     "drill": "home-note",
     "params": {
      "modes": [
       "major"
      ]
     },
     "count": 10,
     "pass": 8,
     "limitSec": 30,
     "graded": "auto"
    },
    {
     "id": "u1-2",
     "label": "Find any named note on any string",
     "drill": "fret-find",
     "params": {
      "strings": [
       1,
       2,
       3,
       4,
       5,
       6
      ]
     },
     "count": 10,
     "pass": 9,
     "limitSec": 5,
     "graded": "mic"
    },
    {
     "id": "u1-3",
     "label": "Tap a sixteenth-note rhythm",
     "drill": "rhythm-tap",
     "params": {
      "patterns": [
       "r02c",
       "r02a",
       "r02b"
      ]
     },
     "count": 3,
     "pass": 2,
     "limitSec": null,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 2,
   "items": [
    {
     "id": "u2-1",
     "label": "Write a random major scale",
     "drill": "spell-scale",
     "params": {
      "scales": [
       "major"
      ]
     },
     "count": 3,
     "pass": 3,
     "limitSec": 60,
     "graded": "auto"
    },
    {
     "id": "u2-2",
     "label": "Name scale notes by ear",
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
     },
     "count": 20,
     "pass": 17,
     "limitSec": 4,
     "graded": "auto"
    },
    {
     "id": "u2-3",
     "label": "Play a tune by ear in two keys",
     "drill": "echo",
     "params": {
      "source": "tunes",
      "keyCount": 2
     },
     "count": 2,
     "pass": 2,
     "limitSec": null,
     "graded": "mic"
    }
   ]
  },
  {
   "unit": 3,
   "items": [
    {
     "id": "u3-1",
     "label": "Name written intervals",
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
     "count": 20,
     "pass": 18,
     "limitSec": 10,
     "graded": "auto"
    },
    {
     "id": "u3-2",
     "label": "Name intervals by ear in a key",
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
     },
     "count": 20,
     "pass": 16,
     "limitSec": 5,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 4,
   "items": [
    {
     "id": "u4-1",
     "label": "Spell triads",
     "drill": "spell-chord",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug"
      ]
     },
     "count": 10,
     "pass": 9,
     "limitSec": 10,
     "graded": "auto"
    },
    {
     "id": "u4-2",
     "label": "Write the chords of a random major key",
     "drill": "chords-of-key",
     "params": {},
     "count": 2,
     "pass": 2,
     "limitSec": 90,
     "graded": "auto"
    },
    {
     "id": "u4-3",
     "label": "Name four-chord loops",
     "drill": "progression-id",
     "params": {
      "chords": [
       "I",
       "IV",
       "V",
       "vi"
      ],
      "length": 4,
      "replays": 2
     },
     "count": 10,
     "pass": 8,
     "limitSec": null,
     "graded": "auto"
    },
    {
     "id": "u4-4",
     "label": "Name the triad type by ear",
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj",
       "min",
       "dim",
       "aug"
      ]
     },
     "count": 20,
     "pass": 17,
     "limitSec": 4,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 5,
   "items": [
    {
     "id": "u5-1",
     "label": "Write natural and harmonic minor",
     "drill": "spell-scale",
     "params": {
      "scales": [
       "naturalMinor",
       "harmonicMinor"
      ],
      "roots": "drillKeysMinor"
     },
     "count": 4,
     "pass": 4,
     "limitSec": 60,
     "graded": "auto"
    },
    {
     "id": "u5-2",
     "label": "Name each mode's telling note",
     "drill": "telling-note",
     "params": {},
     "count": 4,
     "pass": 4,
     "limitSec": 5,
     "graded": "auto"
    },
    {
     "id": "u5-3",
     "label": "Name modal clips by ear",
     "drill": "mode-id",
     "params": {},
     "count": 10,
     "pass": 7,
     "limitSec": 8,
     "graded": "auto"
    },
    {
     "id": "u5-4",
     "label": "Name minor scale notes by ear",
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
      "keys": "random",
      "octaves": 2
     },
     "count": 20,
     "pass": 17,
     "limitSec": 4,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 6,
   "items": [
    {
     "id": "u6-1",
     "label": "Transcribe bass and chords of a four-chord song",
     "drill": "dictation",
     "params": {
      "parts": [
       "bass",
       "chords"
      ],
      "bars": 8,
      "level": 2,
      "maxMistakes": 1
     },
     "count": 1,
     "pass": 1,
     "limitSec": 1200,
     "graded": "auto"
    },
    {
     "id": "u6-2",
     "label": "Connect loops inside three frets",
     "drill": "voice-lead",
     "params": {
      "maxSpan": 3
     },
     "count": 5,
     "pass": 4,
     "limitSec": null,
     "graded": "auto"
    },
    {
     "id": "u6-3",
     "label": "Name each chord's job",
     "drill": "chord-job",
     "params": {
      "modes": [
       "major",
       "minor"
      ]
     },
     "count": 8,
     "pass": 7,
     "limitSec": 6,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 7,
   "items": [
    {
     "id": "u7-1",
     "label": "Spell seventh chords",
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
     "count": 10,
     "pass": 9,
     "limitSec": 15,
     "graded": "auto"
    },
    {
     "id": "u7-2",
     "label": "Name three seventh types by ear",
     "drill": "chord-quality",
     "params": {
      "set": [
       "maj7",
       "7",
       "m7"
      ]
     },
     "count": 15,
     "pass": 12,
     "limitSec": 4,
     "graded": "auto"
    },
    {
     "id": "u7-3",
     "label": "Name all ten chord types by ear",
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
     "count": 20,
     "pass": 16,
     "limitSec": 5,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 8,
   "items": [
    {
     "id": "u8-1",
     "label": "Label the outside chords in generated songs",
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
       "V/ii",
       "iv",
       "bVI",
       "bVII"
      ],
      "length": 8
     },
     "count": 4,
     "pass": 3,
     "limitSec": null,
     "graded": "auto"
    },
    {
     "id": "u8-2",
     "label": "Name the outside note by ear",
     "drill": "outside-name",
     "params": {
      "degrees": [
       "b3",
       "b6",
       "b7",
       "#4"
      ]
     },
     "count": 10,
     "pass": 8,
     "limitSec": 10,
     "graded": "auto"
    },
    {
     "id": "u8-3",
     "label": "Find the new home after a key change",
     "drill": "key-change",
     "params": {},
     "count": 8,
     "pass": 6,
     "limitSec": 12,
     "graded": "auto"
    },
    {
     "id": "u8-4",
     "label": "Write a borrowed V, a chord from the parallel key, and a key change",
     "drill": "explain",
     "params": {
      "checklist": "outside-chords"
     },
     "count": 3,
     "pass": 3,
     "limitSec": null,
     "graded": "self"
    }
   ]
  },
  {
   "unit": 9,
   "items": [
    {
     "id": "u9-1",
     "label": "Map the form of a new piece",
     "drill": "form-map",
     "params": {
      "sections": 4,
      "bars": 48
     },
     "count": 1,
     "pass": 1,
     "limitSec": null,
     "graded": "auto"
    },
    {
     "id": "u9-2",
     "label": "Play or tap a 7/8 riff for 16 bars",
     "drill": "rhythm-tap",
     "params": {
      "patterns": [
       "r29a"
      ],
      "repeats": 16
     },
     "count": 1,
     "pass": 1,
     "limitSec": null,
     "graded": "auto"
    }
   ]
  },
  {
   "unit": 10,
   "items": [
    {
     "id": "u10-1",
     "label": "Transcribe an unfamiliar chorus",
     "drill": "dictation",
     "params": {
      "parts": [
       "melody",
       "bass",
       "chords"
      ],
      "bars": 8,
      "level": 3,
      "maxMistakes": 3
     },
     "count": 1,
     "pass": 1,
     "limitSec": 1800,
     "graded": "auto"
    },
    {
     "id": "u10-2",
     "label": "Retest units 2 to 6 without preparation",
     "retestUnits": [
      2,
      3,
      4,
      5,
      6
     ],
     "count": 5,
     "pass": 4,
     "graded": "auto"
    },
    {
     "id": "u10-3",
     "label": "Finish, annotate and explain your piece",
     "drill": "explain",
     "params": {
      "checklist": "capstone-piece"
     },
     "count": 3,
     "pass": 3,
     "limitSec": null,
     "graded": "self"
    }
   ]
  }
 ],
 "placement": [
  {
   "order": 1,
   "task": "Name any note on the instrument in 5 seconds and find a phrase's home note.",
   "use": "u1-1 (5 questions) and u1-2 (5 questions)",
   "ifNot": 1,
   "items": [
    {
     "test": "u1-1",
     "count": 5,
     "pass": 4
    },
    {
     "test": "u1-2",
     "count": 5,
     "pass": 4
    }
   ]
  },
  {
   "order": 2,
   "task": "Write the Eb major scale in 60 seconds and name scale notes by ear.",
   "use": "u2-1 (Eb major) and u2-2 (10 questions)",
   "ifNot": 2,
   "items": [
    {
     "test": "u2-1",
     "count": 1,
     "pass": 1,
     "params": {
      "roots": [
       "Eb"
      ]
     }
    },
    {
     "test": "u2-2",
     "count": 10,
     "pass": 8
    }
   ]
  },
  {
   "order": 3,
   "task": "Name the interval F up to D and B up to F, then ten by ear.",
   "use": "u3-1 (those two) and u3-2 (10 questions)",
   "ifNot": 3,
   "items": [
    {
     "test": "u3-1",
     "count": 2,
     "pass": 2,
     "params": {
      "pairs": [
       [
        "F",
        "D"
       ],
       [
        "B",
        "F"
       ]
      ]
     }
    },
    {
     "test": "u3-2",
     "count": 10,
     "pass": 8
    }
   ]
  },
  {
   "order": 4,
   "task": "Write all seven chords of A major with numerals.",
   "use": "u4-2 (A major) and u4-4 (10 questions)",
   "ifNot": 4,
   "items": [
    {
     "test": "u4-2",
     "count": 1,
     "pass": 1,
     "params": {
      "keys": [
       "A"
      ]
     }
    },
    {
     "test": "u4-4",
     "count": 10,
     "pass": 8
    }
   ]
  },
  {
   "order": 5,
   "task": "Say which note separates Dorian from natural minor.",
   "use": "u5-2 (Dorian) and u5-3 (5 questions)",
   "ifNot": 5,
   "items": [
    {
     "test": "u5-2",
     "count": 1,
     "pass": 1,
     "params": {
      "set": [
       "dorian"
      ]
     }
    },
    {
     "test": "u5-3",
     "count": 5,
     "pass": 3
    }
   ]
  },
  {
   "order": 6,
   "task": "Work out the bass and chords of a four-chord loop by ear.",
   "use": "u6-1 with 4 bars",
   "ifNot": 6,
   "items": [
    {
     "test": "u6-1",
     "count": 1,
     "pass": 1,
     "params": {
      "bars": 4
     }
    }
   ]
  },
  {
   "order": 7,
   "task": "Explain why a D major chord works in the key of C.",
   "use": "u8-1 with I V/V V I",
   "ifNot": 7,
   "items": [
    {
     "test": "u8-1",
     "count": 1,
     "pass": 1,
     "params": {
      "fixed": [
       "I",
       "V/V",
       "V",
       "I"
      ],
      "key": "C"
     }
    }
   ]
  }
 ],
 "placementAllPassed": 8
};

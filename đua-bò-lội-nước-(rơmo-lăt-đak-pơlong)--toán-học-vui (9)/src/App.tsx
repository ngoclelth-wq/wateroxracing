/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, CheckCircle2, XCircle, User, Waves, Settings, Plus, Trash2, Save, X, Info, Pause, PlayCircle } from 'lucide-react';

// --- Sound Utility ---
const playSound = (type: 'correct' | 'wrong' | 'move' | 'win') => {
  let audio: HTMLAudioElement | null = null;
  
  switch (type) {
    case 'correct':
      audio = new Audio('/dung.mp3');
      break;
    case 'wrong':
      audio = new Audio('/sai.mp3');
      break;
    case 'win':
      audio = new Audio('/dich.mp3');
      break;
    case 'move':
      // Keep synthesized splash sound for movement
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const bufferSize = ctx.sampleRate * 0.2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, ctx.currentTime);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.05, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start();
      return;
  }

  if (audio) {
    audio.play().catch(err => console.log("Sound effect play failed:", err));
  }
};

// --- Question Bank ---
const QUESTIONS_BY_GRADE: Record<string, Record<string, { q: string, a: string }[]>> = {
  "Grade 1": {
    "Numbers 0 to 10": [
      { q: "What number comes immediately after 5?", a: "6" }, { q: "What number comes immediately before 1?", a: "0" }, { q: "What is the largest number among 2, 8, 5?", a: "8" }, { q: "4 plus 1 = ?", a: "5" }, { q: "What is the smallest number among 3, 1, 7?", a: "1" },
      { q: "What number is between 7 and 9?", a: "8" }, { q: "How many numbers are there from 0 to 3?", a: "4" }, { q: "What number is greater than 6 but less than 8?", a: "7" }
    ],
    "Addition and Subtraction within 10": [
      { q: "2 + 3 = ?", a: "5" }, { q: "7 - 4 = ?", a: "3" }, { q: "5 + 5 = ?", a: "10" }, { q: "9 - 0 = ?", a: "9" }, { q: "1 + 8 = ?", a: "9" },
      { q: "10 - 6 = ?", a: "4" }, { q: "4 + 4 = ?", a: "8" }, { q: "8 - 3 = ?", a: "5" }, { q: "6 + 2 = ?", a: "8" }, { q: "7 - 5 = ?", a: "2" }
    ],
    "Numbers up to 100, Addition & Subtraction within 100": [
      { q: "What number comes immediately after 19?", a: "20" }, { q: "What number comes immediately before 50?", a: "49" }, { q: "What is the largest 2-digit number?", a: "99" }, { q: "What is the smallest 2-digit number?", a: "10" }, { q: "How many tens and ones in 45?", a: "4 tens 5 ones" },
      { q: "What is the largest multiple of 10 less than 100?", a: "90" }, { q: "Which number has 7 tens and 0 ones?", a: "70" }, { q: "99 + 1 = ?", a: "100" },
      { q: "30 + 20 = ?", a: "50" }, { q: "80 - 40 = ?", a: "40" }, { q: "42 + 5 = ?", a: "47" }, { q: "67 - 7 = ?", a: "60" }, { q: "21 + 34 = ?", a: "55" },
      { q: "99 - 11 = ?", a: "88" }, { q: "50 + 7 = ?", a: "57" }, { q: "45 - 20 = ?", a: "25" }
    ],
    "Time, Clock and Calendar": [
      { q: "How many days are in a week?", a: "7" }, { q: "Long hand at 12, short hand at 3 is what time?", a: "3" }, { q: "If today is Monday, what day is tomorrow?", a: "Tuesday" }, { q: "How many hours are in a day?", a: "24" }, { q: "When the clock shows 10 o'clock, which number does the short hand point to?", a: "10" }
    ]
  },
  "Grade 2": {
    "Addition & Subtraction within 20": [
      { q: "9 + 5 = ?", a: "14" }, { q: "8 + 7 = ?", a: "15" }, { q: "12 - 4 = ?", a: "8" }, { q: "15 - 9 = ?", a: "6" }, { q: "6 + 8 = ?", a: "14" },
      { q: "11 - 3 = ?", a: "8" }, { q: "7 + 4 = ?", a: "11" }, { q: "13 - 6 = ?", a: "7" }, { q: "9 + 9 = ?", a: "18" }, { q: "14 - 5 = ?", a: "9" }
    ],
    "Addition & Subtraction (with regrouping) within 100": [
      { q: "38 + 25 = ?", a: "63" }, { q: "72 - 48 = ?", a: "24" }, { q: "45 + 37 = ?", a: "82" }, { q: "90 - 56 = ?", a: "34" }, { q: "19 + 64 = ?", a: "83" },
      { q: "81 - 27 = ?", a: "54" }, { q: "55 + 18 = ?", a: "73" }, { q: "60 - 32 = ?", a: "28" }, { q: "47 + 29 = ?", a: "76" }, { q: "83 - 35 = ?", a: "48" }
    ],
    "Multiplication and Division": [
      { q: "2 x 6 = ?", a: "12" }, { q: "5 x 4 = ?", a: "20" }, { q: "10 : 2 = ?", a: "5" }, { q: "25 : 5 = ?", a: "5" }, { q: "2 x 9 = ?", a: "18" },
      { q: "5 x 8 = ?", a: "40" }, { q: "14 : 2 = ?", a: "7" }, { q: "45 : 5 = ?", a: "9" }, { q: "2 x 7 = ?", a: "14" }, { q: "35 : 5 = ?", a: "7" }
    ],
    "Numbers up to 1000": [
      { q: "What is the largest 3-digit number?", a: "999" }, { q: "What number comes immediately after 999?", a: "1000" }, { q: "How many hundreds, tens, and ones in 354?", a: "3 hundreds 5 tens 4 ones" }, { q: "What is the smallest 3-digit number?", a: "100" }, { q: "Which number has 5 hundreds and 2 ones?", a: "502" }
    ],
    "Addition & Subtraction within 1000": [
      { q: "200 + 300 = ?", a: "500" }, { q: "700 - 400 = ?", a: "300" }, { q: "120 + 50 = ?", a: "170" }, { q: "450 - 30 = ?", a: "420" }, { q: "500 + 500 = ?", a: "1000" },
      { q: "350 + 150 = ?", a: "500" }, { q: "900 - 250 = ?", a: "650" }, { q: "600 + 400 = ?", a: "1000" }, { q: "850 - 50 = ?", a: "800" }, { q: "100 + 900 = ?", a: "1000" }
    ],
    "Introduction to Statistics & Probability": [
      { q: "A bag has 2 red marbles and 1 blue marble. Drawing 1 marble, which color is more likely?", a: "Red" }, { q: "Can a 7-dot face appear when rolling a standard die?", a: "No" }, { q: "There are 3 oranges and 2 apples. Total number of fruits?", a: "5" },
      { q: "Probability of drawing a yellow marble from a bag with only red marbles?", a: "Impossible" }, { q: "There are 4 rabbits and 3 chickens. Total number of rabbit legs?", a: "16" }
    ]
  },
  "Grade 3": {
    "Multiplication & Division Tables": [
      { q: "6 x 8 = ?", a: "48" }, { q: "7 x 9 = ?", a: "63" }, { q: "42 : 6 = ?", a: "7" }, { q: "56 : 7 = ?", a: "8" }, { q: "8 x 4 = ?", a: "32" },
      { q: "9 x 5 = ?", a: "45" }, { q: "64 : 8 = ?", a: "8" }, { q: "81 : 9 = ?", a: "9" }, { q: "7 x 6 = ?", a: "42" }, { q: "49 : 7 = ?", a: "7" }
    ],
    "Multiplication & Division within 100": [
      { q: "12 x 4 = ?", a: "48" }, { q: "15 x 3 = ?", a: "45" }, { q: "60 : 5 = ?", a: "12" }, { q: "84 : 4 = ?", a: "21" }, { q: "11 x 9 = ?", a: "99" },
      { q: "24 x 2 = ?", a: "48" }, { q: "13 x 5 = ?", a: "65" }, { q: "75 : 3 = ?", a: "25" }, { q: "96 : 6 = ?", a: "16" }, { q: "14 x 7 = ?", a: "98" }
    ],
    "Division within 1000": [
      { q: "400 : 2 = ?", a: "200" }, { q: "900 : 3 = ?", a: "300" }, { q: "150 : 5 = ?", a: "30" }, { q: "240 : 6 = ?", a: "40" }, { q: "1000 : 8 = ?", a: "125" },
      { q: "500 : 4 = ?", a: "125" }, { q: "720 : 9 = ?", a: "80" }, { q: "640 : 8 = ?", a: "80" }, { q: "360 : 4 = ?", a: "90" }, { q: "810 : 9 = ?", a: "90" }
    ],
    "Numbers up to 10,000": [
      { q: "What is the largest 4-digit number?", a: "9999" }, { q: "What number comes immediately after 9999?", a: "10000" }, { q: "5000 + 5000 = ?", a: "10000" }, { q: "What is the smallest 4-digit number?", a: "1000" }, { q: "How many thousands in the number 7856?", a: "7" }
    ],
    "Perimeter & Area of 2D Shapes": [
      { q: "Perimeter of a square with side 5 cm?", a: "20" }, { q: "Area of a rectangle with sides 4 cm and 6 cm?", a: "24" }, { q: "Perimeter of a rectangle with length 7 cm and width 3 cm?", a: "20" }, { q: "Area of a square with side 4 cm?", a: "16" }, { q: "A rectangle has length 10 cm and width half its length. Area?", a: "50" }
    ],
    "Arithmetic within 10,000": [
      { q: "2000 + 3000 = ?", a: "5000" }, { q: "8000 - 5000 = ?", a: "3000" }, { q: "1200 x 4 = ?", a: "4800" }, { q: "9000 : 3 = ?", a: "3000" }, { q: "4500 + 2500 = ?", a: "7000" },
      { q: "6000 - 1500 = ?", a: "4500" }, { q: "2500 x 3 = ?", a: "7500" }, { q: "8400 : 4 = ?", a: "2100" }, { q: "3300 + 6700 = ?", a: "10000" }, { q: "10000 - 4500 = ?", a: "5500" }
    ],
    "Numbers up to 100,000": [
      { q: "What is the largest 5-digit number?", a: "99999" }, { q: "What is the smallest 5-digit number?", a: "10000" }, { q: "How many digits are in the number 100,000?", a: "6" }, { q: "What number comes immediately before 100,000?", a: "99999" }, { q: "How to write 45,678 in words?", a: "Forty-five thousand six hundred seventy-eight" }
    ],
    "Addition & Subtraction within 100,000": [
      { q: "20000 + 30000 = ?", a: "50000" }, { q: "100000 - 50000 = ?", a: "50000" }, { q: "45000 + 5000 = ?", a: "50000" }, { q: "75000 - 25000 = ?", a: "50000" }, { q: "12345 + 54321 = ?", a: "66666" },
      { q: "60000 + 40000 = ?", a: "100000" }, { q: "90000 - 45000 = ?", a: "45000" }, { q: "32000 + 18000 = ?", a: "50000" }, { q: "88000 - 22000 = ?", a: "66000" }, { q: "15000 + 85000 = ?", a: "100000" }
    ],
    "Multiplication & Division within 100,000": [
      { q: "12000 x 5 = ?", a: "60000" }, { q: "80000 : 2 = ?", a: "40000" }, { q: "25000 x 4 = ?", a: "100000" }, { q: "99000 : 9 = ?", a: "11000" }, { q: "15000 x 3 = ?", a: "45000" },
      { q: "11000 x 8 = ?", a: "88000" }, { q: "60000 : 3 = ?", a: "20000" }, { q: "14000 x 5 = ?", a: "70000" }, { q: "48000 : 6 = ?", a: "8000" }, { q: "20000 x 4 = ?", a: "80000" }
    ],
    "Statistics and Probability": [
      { q: "5 blue balls, 5 red balls. Drawing 1 ball, what is the chance of getting a blue ball?", a: "50%" }, { q: "Among 450, 600, 320, which number is the largest?", a: "600" },
      { q: "What is the probability of a day having 25 hours?", a: "Impossible" }, { q: "How many possible outcomes when flipping a coin?", a: "2" }, { q: "If today is Saturday, what is the probability that tomorrow is Sunday?", a: "Certain" }
    ]
  },
  "Grade 4": {
    "Multi-digit Numbers": [
      { q: "Number with 5 millions, 2 hundred thousands, and 3 ones?", a: "5200003" }, { q: "Place value of digit 7 in 745,000?", a: "700000" }, { q: "What is the largest 6-digit number?", a: "999999" },
      { q: "How to read 1,000,000 in English?", a: "One million" }, { q: "What place values make up the millions period?", a: "Millions, ten millions, hundred millions" }
    ],
    "Addition and Subtraction": [
      { q: "450000 + 550000 = ?", a: "1000000" }, { q: "1000000 - 1 = ?", a: "999999" }, { q: "123456 + 1 = ?", a: "123457" },
      { q: "Difference between largest 5-digit number and smallest 5-digit number?", a: "89999" }, { q: "Any number + 0 equals?", a: "Itself" },
      { q: "250000 + 750000 = ?", a: "1000000" }, { q: "500000 - 250000 = ?", a: "250000" }, { q: "123000 + 456000 = ?", a: "579000" }, { q: "987000 - 123000 = ?", a: "864000" }, { q: "654321 - 123456 = ?", a: "530865" }
    ],
    "Multiplication and Division": [
      { q: "125 x 8 = ?", a: "1000" }, { q: "25 x 40 = ?", a: "1000" }, { q: "8000 : 25 = ?", a: "320" }, { q: "150 x 20 = ?", a: "3000" }, { q: "4500 : 50 = ?", a: "90" },
      { q: "12 x 125 = ?", a: "1500" }, { q: "1000 : 8 = ?", a: "125" }, { q: "250 x 4 = ?", a: "1000" }, { q: "5000 : 20 = ?", a: "250" }, { q: "11 x 11 = ?", a: "121" }
    ],
    "Statistics and Probability": [
      { q: "Average of 10, 20, and 30?", a: "20" }, { q: "Probability of a certain event?", a: "100%" },
      { q: "Average of 4 and 6?", a: "5" }, { q: "Average of numbers 1, 2, 3, 4, 5?", a: "3" }, { q: "What does the tallest bar in a bar chart indicate?", a: "Maximum value" }
    ],
    "Fractions": [
      { q: "Which fraction is equal to 1/2?", a: "2/4" }, { q: "Simplify fraction 5/10:", a: "1/2" }, { q: "Numerator of fraction 3/4?", a: "3" },
      { q: "Denominator of fraction 5/6?", a: "6" }, { q: "A fraction where numerator equals denominator equals?", a: "1" }
    ],
    "Operations with Fractions": [
      { q: "1/2 + 1/4 = ?", a: "3/4" }, { q: "1 - 1/3 = ?", a: "2/3" }, { q: "3/5 + 2/5 = ?", a: "1" },
      { q: "5/8 - 3/8 = ?", a: "2/8 or 1/4" }, { q: "2/7 + 3/7 = ?", a: "5/7" },
      { q: "1/4 + 3/4 = ?", a: "1" }, { q: "5/6 - 1/6 = ?", a: "4/6 or 2/3" }, { q: "2/9 + 5/9 = ?", a: "7/9" }, { q: "7/10 - 3/10 = ?", a: "4/10 or 2/5" }, { q: "1/5 + 1/5 = ?", a: "2/5" },
      { q: "1/2 x 1/3 = ?", a: "1/6" }, { q: "2/3 : 1/2 = ?", a: "4/3" }, { q: "3/4 x 4 = ?", a: "3" },
      { q: "5/6 : 5 = ?", a: "1/6" }, { q: "2/5 x 5/2 = ?", a: "1" },
      { q: "1/4 x 1/2 = ?", a: "1/8" }, { q: "3/5 : 2 = ?", a: "3/10" }, { q: "2/7 x 7 = ?", a: "2" }, { q: "4/9 : 2 = ?", a: "2/9" }, { q: "1/3 x 3/4 = ?", a: "1/4" }
    ],
    "Perimeter and Area": [
      { q: "Perimeter of rectangle (length 8cm, width 5cm)?", a: "26cm" }, { q: "Area of square with side 7cm?", a: "49cm2" },
      { q: "Perimeter of square with side 10cm?", a: "40cm" }, { q: "Area of rectangle (length 12cm, width 4cm)?", a: "48cm2" }, { q: "A rectangle has perimeter 20cm, length 6cm. Width?", a: "4cm" }
    ]
  },
  "Grade 5": {
    "Decimals": [
      { q: "Write fraction 1/2 as a decimal:", a: "0.5" }, { q: "Decimal number with 5 ones and 2 tenths?", a: "5.2" }, { q: "How to read 0.75 in English?", a: "Zero point seventy-five" },
      { q: "How many decimal places in 3.14?", a: "2" }, { q: "Decimal with 7 ones, 5 tenths, 4 hundredths?", a: "7.54" }
    ],
    "Operations with Decimals": [
      { q: "0.5 + 0.25 = ?", a: "0.75" }, { q: "1.2 - 0.4 = ?", a: "0.8" }, { q: "2.5 x 4 = ?", a: "10" }, { q: "10 : 2.5 = ?", a: "4" },
      { q: "0.1 + 0.9 = ?", a: "1" }, { q: "5.5 - 1.5 = ?", a: "4" }, { q: "1.5 x 2 = ?", a: "3" }, { q: "12 : 0.5 = ?", a: "24" },
      { q: "3.4 + 6.6 = ?", a: "10" }, { q: "9.8 - 4.3 = ?", a: "5.5" }
    ],
    "Perimeter and Area": [
      { q: "Area of triangle with base 10, height 5?", a: "25" }, { q: "Circumference of circle with diameter 10 (pi = 3.14)?", a: "31.4" }, { q: "Area of trapezoid with bases 4, 6 and height 5?", a: "25" },
      { q: "Area of circle with radius 2 (pi = 3.14)?", a: "12.56" }, { q: "Circumference of circle with radius 5 (pi = 3.14)?", a: "31.4" }
    ],
    "Volume and Units of Volume": [
      { q: "1 cubic meter = ? cubic decimeters", a: "1000" }, { q: "1 liter = ? cubic centimeters", a: "1000" }, { q: "Volume of a cube with side 2 cm?", a: "8" },
      { q: "Cubic centimeter is a unit of what?", a: "Volume" }, { q: "1 cubic decimeter = ? cubic centimeters", a: "1000" }
    ],
    "Surface Area & Volume of 3D Shapes": [
      { q: "Volume of rectangular prism with dimensions 2, 3, 4?", a: "24" }, { q: "Total surface area of a cube with side 1?", a: "6" },
      { q: "Lateral surface area of a cube with side 2?", a: "16" }, { q: "Volume of a cube with side 3?", a: "27" }, { q: "A rectangular prism has base area 20, height 5. Volume?", a: "100" }
    ],
    "Time, Speed & Motion Problems": [
      { q: "2 hours 30 minutes = ? minutes", a: "150" }, { q: "Speed 60 km/h, time 2 hours. Distance in km?", a: "120" },
      { q: "Distance 100 km, speed 50 km/h. Time in hours?", a: "2" }, { q: "Speed 15 m/s, time 10 seconds. Distance in meters?", a: "150" }, { q: "Formula to calculate speed?", a: "v = s / t" }
    ],
    "Statistics and Probability": [
      { q: "Percentage of 2 out of 5?", a: "40%" }, { q: "In a pie chart, what is the total percentage of all parts?", a: "100%" },
      { q: "Percentage of 1 out of 4?", a: "25%" }, { q: "20% of 100 = ?", a: "20" }, { q: "A box has 3 blue marbles and 7 red marbles. Percentage of blue marbles?", a: "30%" }
    ]
  }
};

// --- Components ---

const OxSprite = ({ team, label }: { team: string, label?: string }) => {
  const imgSrc = team === 'A' ? '/nam.png' : '/nu.png';
  return (
    <div className="relative flex items-center">
        <motion.img
        src={imgSrc}
        alt={label || `Team ${team}`}
        referrerPolicy="no-referrer"
        className="w-28 sm:w-32 h-auto drop-shadow-2xl"
        animate={{ 
          y: [0, -6, 0],
          rotate: team === 'A' ? [-1, 1, -1] : [1, -1, 1]
        }}
        transition={{ repeat: Infinity, duration: 0.6, ease: "easeInOut" }}
      />
      <div className={`ml-2 px-3 py-0.5 rounded-full font-bold text-white shadow-lg text-lg ${team === 'A' ? 'bg-blue-600 border-2 border-white' : 'bg-red-600 border-2 border-white'}`}>
        {label || `Team ${team}`}
      </div>
    </div>
  );
};

export default function App() {
  const [selectedGrade, setSelectedGrade] = useState("Grade 1");
  const [selectedTopic, setSelectedTopic] = useState(Object.keys(QUESTIONS_BY_GRADE["Grade 1"])[0]);
  const [questionsList, setQuestionsList] = useState(QUESTIONS_BY_GRADE["Grade 1"][Object.keys(QUESTIONS_BY_GRADE["Grade 1"])[0]]);
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [isTeacherMode, setIsTeacherMode] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isIntroOpen, setIsIntroOpen] = useState(false);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [gameState, setGameState] = useState<'start' | 'countdown' | 'playing' | 'won'>('start');
  const [gameMode, setGameMode] = useState<'multiplayer' | 'ai' | 'time-trial'>('multiplayer');
  const [selectedTeam, setSelectedTeam] = useState<'A' | 'B'>('A');
  const [score, setScore] = useState(0);
  const [countdownValue, setCountdownValue] = useState<number | string>(3);
  const [teamATurn, setTeamATurn] = useState(true);
  const [posA, setPosA] = useState(0);
  const [posB, setPosB] = useState(0);
  const [currentQ, setCurrentQ] = useState(questionsList[0]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ text: string, type: 'success' | 'error' | null }>({ text: '', type: null });
  const [attempts, setAttempts] = useState(0);
  const [winner, setWinner] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [questionDuration, setQuestionDuration] = useState(0); // 0 means unlimited
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);

  const WIN_POS = 80; 
  const stepSize = Math.max(10, 80 / Math.ceil(questionsList.length / 1.5));

  // Update questions list when grade changes
  useEffect(() => {
    if (gameState === 'start') {
      const topics = Object.keys(QUESTIONS_BY_GRADE[selectedGrade]);
      const firstTopic = topics[0];
      setSelectedTopic(firstTopic);
      const newList = QUESTIONS_BY_GRADE[selectedGrade][firstTopic];
      setQuestionsList(newList);
      setCurrentQ(newList[0]);
      setUsedIndices([]);
    }
  }, [selectedGrade, gameState]);

  // Update questions when topic changes
  const handleTopicChange = (topic: string) => {
    setSelectedTopic(topic);
    const newList = QUESTIONS_BY_GRADE[selectedGrade][topic];
    setQuestionsList(newList);
    setCurrentQ(newList[0]);
    setUsedIndices([]);
  };

  const nextQuestion = useCallback(() => {
    if (questionsList.length === 0) return;
    
    const availableIndices = questionsList.map((_, i) => i).filter(i => !usedIndices.includes(i));
    
    if (availableIndices.length === 0) {
      // All questions used! End the game.
      if (gameMode === 'time-trial') {
        endGame(selectedTeam);
      } else {
        // In head-to-head, judge by current position
        if (posA > posB) endGame('A');
        else if (posB > posA) endGame('B');
        else endGame('DRAW'); // Or just end game with current leaderboard
      }
      return;
    }

    const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)];
    setCurrentQ(questionsList[randomIndex]);
    setCurrentIndex(randomIndex);
    setAttempts(0);
    setInput('');
    setIsProcessing(false);
    if (questionDuration > 0) {
      setQuestionTimeLeft(questionDuration);
    }
  }, [questionsList, usedIndices, questionDuration, gameMode, selectedTeam, posA, posB]);

  const addQuestion = () => {
    if (!newQ.trim() || !newA.trim()) return;
    const updated = [...questionsList, { q: newQ, a: newA.trim() }];
    setQuestionsList(updated);
    setUsedIndices([]); // Reset used pool when list changes
    setNewQ('');
    setNewA('');
  };

  const deleteQuestion = (index: number) => {
    const updated = questionsList.filter((_, i) => i !== index);
    setQuestionsList(updated);
    setUsedIndices([]); // Reset used pool when list changes
  };

  const startGame = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(err => console.log("Audio play failed:", err));
    }
    startCountdown();
  };

  const startCountdown = () => {
    const countdownWords = ['mĭnh', "'bar", 'pêng'];
    setGameState('countdown');
    setCountdownValue(countdownWords[0]);
    
    let index = 0;
    const timer = setInterval(() => {
      index += 1;
      if (index < countdownWords.length) {
        setCountdownValue(countdownWords[index]);
      } else if (index === countdownWords.length) {
        setCountdownValue('GO!');
      } else {
        clearInterval(timer);
        setGameState('playing');
        setPosA(0);
        setPosB(0);
        setTeamATurn(true);
        setWinner(null);
        setFeedback({ text: '', type: null });
        setUsedIndices([]);
        setScore(0);
        setElapsedTime(0);
        setQuestionTimeLeft(questionDuration);
        setIsProcessing(false);
        setIsPaused(false);
        
        const randomIndex = Math.floor(Math.random() * questionsList.length);
        setCurrentQ(questionsList[randomIndex]);
        setCurrentIndex(randomIndex);
        setAttempts(0);
        setInput('');
      }
    }, 1000);
  };

  // Timer for Challenge (Count up)
  useEffect(() => {
    if (gameState === 'playing' && gameMode === 'time-trial' && !isPaused) {
      const timer = setInterval(() => setElapsedTime(prev => prev + 1), 1000);
      return () => clearInterval(timer);
    }
  }, [gameState, gameMode, isPaused]);

  // Timer for Question (Per-question limit for 2P and AI only)
  useEffect(() => {
    if (gameState === 'playing' && gameMode !== 'time-trial' && questionDuration > 0 && !isPaused) {
      if (questionTimeLeft > 0) {
        const timer = setTimeout(() => setQuestionTimeLeft(questionTimeLeft - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        // Time's up!
        playSound('wrong');
        setFeedback({ text: "Time's up!", type: 'error' });
        
        setUsedIndices(prev => [...prev, currentIndex]);
        
        setTimeout(() => {
          setFeedback({ text: '', type: null });
          nextQuestion();
          setTeamATurn(!teamATurn);
        }, 1200);
      }
    }
  }, [gameState, questionTimeLeft, isPaused, questionDuration, gameMode, teamATurn, currentIndex]);

  // AI Turn Logic
  useEffect(() => {
    if (gameState === 'playing' && gameMode === 'ai' && !teamATurn && !isPaused) {
      const aiThinkTime = 1500 + Math.random() * 2000;
      const timer = setTimeout(() => {
        // AI accuracy: 70% chance to be correct
        const isCorrect = Math.random() < 0.7;
        
        if (isCorrect) {
          playSound('correct');
          setFeedback({ text: 'Computer answered correctly!', type: 'success' });
          setUsedIndices(prev => [...prev, currentIndex]);
          
          const newPos = posB + stepSize;
          setPosB(newPos);
          playSound('move');
          
          if (newPos >= WIN_POS) {
            setTimeout(() => endGame('B'), 1000);
            return;
          }
          
          setTimeout(() => {
            setFeedback({ text: '', type: null });
            nextQuestion();
            setTeamATurn(true);
          }, 1200);
        } else {
          playSound('wrong');
          setFeedback({ text: 'Computer answered incorrectly!', type: 'error' });
          setUsedIndices(prev => [...prev, currentIndex]);
          setTimeout(() => {
            setFeedback({ text: '', type: null });
            nextQuestion();
            setTeamATurn(true);
          }, 1200);
        }
      }, aiThinkTime);
      return () => clearTimeout(timer);
    }
  }, [gameState, gameMode, teamATurn, currentIndex]);

  const handleAnswer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isProcessing || isPaused) return;
    if (gameMode === 'ai' && !teamATurn) return; // Prevent player input during AI turn

    setIsProcessing(true);
    const isCorrect = input.trim().toLowerCase() === currentQ.a.toString().toLowerCase();

    if (isCorrect) {
      playSound('correct');
      setFeedback({ text: 'Correct! Ox moves forward!', type: 'success' });
      setUsedIndices(prev => [...prev, currentIndex]);
      
      if (gameMode === 'time-trial') {
        const isTeamA = selectedTeam === 'A';
        const currentPos = isTeamA ? posA : posB;
        const newPos = currentPos + stepSize;
        
        if (isTeamA) setPosA(newPos);
        else setPosB(newPos);
        
        playSound('move');
        
        if (newPos >= WIN_POS) {
          setTimeout(() => endGame(selectedTeam), 800);
          return;
        }

        setTimeout(() => {
          setFeedback({ text: '', type: null });
          nextQuestion();
          setIsProcessing(false);
        }, 800);
      } else {
        if (teamATurn) {
          const newPos = posA + stepSize;
          setPosA(newPos);
          playSound('move');
          if (newPos >= WIN_POS) {
            endGame('A');
            setIsProcessing(false);
            return;
          }
        } else {
          const newPos = posB + stepSize;
          setPosB(newPos);
          playSound('move');
          if (newPos >= WIN_POS) {
            endGame('B');
            setIsProcessing(false);
            return;
          }
        }
        
        setTimeout(() => {
          setFeedback({ text: '', type: null });
          nextQuestion();
          setTeamATurn(!teamATurn);
          setIsProcessing(false);
        }, 1200);
      }

    } else {
      playSound('wrong');
      setUsedIndices(prev => [...prev, currentIndex]);
      
      if (gameMode === 'time-trial') {
        setFeedback({ text: 'Incorrect! New question.', type: 'error' });
        setTimeout(() => {
          setFeedback({ text: '', type: null });
          nextQuestion();
          setIsProcessing(false);
        }, 1000);
      } else {
        setFeedback({ text: "Incorrect! Opponent's turn.", type: 'error' });
        setTimeout(() => {
          setFeedback({ text: '', type: null });
          nextQuestion(); // Get a NEW question for the other team
          setTeamATurn(!teamATurn);
          setIsProcessing(false);
        }, 1200);
      }
    }
  };

  const endGame = (team: string) => {
    playSound('win');
    setWinner(team);
    setGameState('won');
  };

  useEffect(() => {
    if (gameState === 'playing' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameState, teamATurn]);

  useEffect(() => {
    const handleFirstInteraction = () => {
      if (audioRef.current && audioRef.current.paused && !isMuted) {
        audioRef.current.play().catch(() => {});
      }
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('keydown', handleFirstInteraction);
    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
    };
  }, [isMuted]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.play().catch(err => console.log("Audio play failed:", err));
      } else {
        audioRef.current.pause();
      }
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="h-screen max-h-screen bg-sky-100 font-sans overflow-hidden flex flex-col">
      <audio ref={audioRef} src="/nhacnen.mp3" loop />
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm py-2 px-3 shadow-sm flex justify-between items-center z-10">
  <h1 className="text-lg font-bold text-orange-600 tracking-tight uppercase">
    WATER OX RACING (RƠMO LĂT ĐAK PƠLONG)
  </h1>

    <div className="flex gap-2 items-center">
      {gameMode === 'time-trial' && gameState === 'playing' && (
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full border-2 transition-all ${isPaused ? 'bg-gray-100 border-gray-400 opacity-60' : 'bg-orange-100 border-orange-500 animate-pulse'}`}>
          <span className={`${isPaused ? 'text-gray-500' : 'text-orange-600'} font-black text-sm`}>
            {isPaused ? '⏸️ PAUSED' : `⏱️ ${elapsedTime}s`}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1 bg-gray-100 rounded-full px-2 py-1">
      <button 
        onClick={toggleMute}
        className="text-gray-500 hover:text-orange-600 transition-colors"
        title={isMuted ? "Play Music" : "Mute Music"}
      >
        {isMuted ? (
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
        )}
      </button>
      <input 
        type="range" 
        min="0" 
        max="1" 
        step="0.01" 
        value={volume} 
        onChange={(e) => setVolume(parseFloat(e.target.value))}
        className="w-16 h-1 bg-orange-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
      />
    </div>
    <button 
      onClick={() => setIsIntroOpen(true)}
      className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-colors"
      title="Game Introduction"
    >
      <Info size={20} />
    </button>
    <button 
      onClick={() => setIsRulesOpen(true)}
      className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-colors"
      title="Game Rules"
    >
      <div className="w-5 h-5 flex items-center justify-center font-black border-2 border-current rounded-full text-xs">?</div>
    </button>
    <button 
      onClick={() => setIsTeacherMode(true)}
      className="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-full transition-colors"
      title="Teacher Settings"
    >
      <Settings size={20} />
    </button>

    {gameState === 'playing' && (
      <button 
        onClick={() => setIsPaused(!isPaused)}
        className={`p-1.5 rounded-full transition-all flex items-center justify-center ${isPaused ? 'bg-green-500 text-white animate-pulse' : 'text-gray-500 hover:text-orange-600 hover:bg-orange-50'}`}
        title={isPaused ? "Resume" : "Pause"}
      >
        {isPaused ? <PlayCircle size={20} /> : <Pause size={20} />}
      </button>
    )}

    {gameMode !== 'time-trial' && (
      <>
        <div className={`px-3 py-0.5 text-sm rounded-full font-bold transition-all ${
          teamATurn ? 'bg-blue-500 text-white scale-105 shadow-md' : 'bg-gray-200 text-gray-500'
        }`}>
          {gameMode === 'ai' ? 'You' : 'Team A'}
        </div>

        <div className={`px-3 py-0.5 text-sm rounded-full font-bold transition-all ${
          !teamATurn ? 'bg-red-500 text-white scale-105 shadow-md' : 'bg-gray-200 text-gray-500'
        }`}>
          {gameMode === 'ai' ? 'Computer' : 'Team B'}
        </div>
      </>
    )}
  </div>
</header>

      {/* Main Game Area */}
      <main 
        className="flex-1 relative flex flex-col"
        style={{
          backgroundImage: "url('/nen.png')", 
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat"
        }}
      >
        {/* The Lake/Track */}
        <div className="flex-1 relative border-y-4 border-amber-800/20 bg-transparent">
                {/* Finish Line (Visual Gate) */}
          <div className="absolute right-[12%] top-0 bottom-0 w-1 bg-white/30 backdrop-blur-[2px] z-10" />

          {/* Oxen */}
          <div className="absolute inset-0 flex flex-col justify-around py-8 px-[5%]">
            {/* Team A Ox */}
            <motion.div 
              animate={{ x: `${posA}%` }}
              transition={{ type: 'spring', stiffness: 40 }}
              className={`relative z-20 ${gameMode === 'time-trial' && selectedTeam === 'B' ? 'opacity-40 grayscale' : ''}`}
            >
              <OxSprite team="A" label={gameMode === 'ai' ? 'You' : gameMode === 'time-trial' ? (selectedTeam === 'A' ? 'Player' : 'Team A') : 'Team A'} />
            </motion.div>

            {/* Team B Ox */}
            <motion.div 
              animate={{ x: `${posB}%` }}
              transition={{ type: 'spring', stiffness: 40 }}
              className={`relative z-20 ${gameMode === 'time-trial' && selectedTeam === 'A' ? 'opacity-40 grayscale' : ''}`}
            >
              <OxSprite team="B" label={gameMode === 'ai' ? 'Computer' : gameMode === 'time-trial' ? (selectedTeam === 'B' ? 'Player' : 'Team B') : 'Team B'} />
            </motion.div>
          </div>

          <AnimatePresence>
            {gameState === 'countdown' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/20 backdrop-blur-[2px]"
              >
                <div className="flex flex-col items-center gap-4 translate-y-12">
                  {/* Speech Bubble */}
                  <motion.div
                    key={countdownValue}
                    initial={{ scale: 0, opacity: 0, y: 20 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    className="relative bg-white px-6 sm:px-8 py-3 sm:py-4 rounded-3xl shadow-2xl border-4 border-orange-500 flex items-center justify-center min-w-[200px] sm:min-w-[300px]"
                  >
                    <span className="text-3xl sm:text-5xl font-black text-orange-600 uppercase italic whitespace-nowrap">
                      {countdownValue}
                    </span>
                    {/* Bubble Tail */}
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-white border-r-4 border-b-4 border-orange-500 rotate-45" />
                  </motion.div>

                  <motion.img 
                    src="/trongtai.png" 
                    alt="Referee" 
                    className="w-40 sm:w-56 h-auto drop-shadow-2xl"
                    animate={{ 
                      y: [0, -5, 0],
                      scale: [1, 1.01, 1]
                    }}
                    transition={{ repeat: Infinity, duration: 0.4 }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isRulesOpen && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-3 sm:p-6"
              >
                <motion.div 
                  initial={{ scale: 0.92, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.92, y: 15 }}
                  className="bg-white/95 rounded-3xl w-[96%] max-w-6xl p-6 sm:p-10 shadow-2xl border-4 border-orange-500 relative overflow-y-auto max-h-[92%]"
                >
                  <button 
                    onClick={() => setIsRulesOpen(false)}
                    className="absolute top-4 right-4 p-2.5 hover:bg-orange-100 rounded-full transition-colors text-gray-500 hover:text-orange-600"
                  >
                    <X size={28} />
                  </button>
                  <div className="absolute top-0 left-0 w-full h-2.5 bg-orange-500" />
                  
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl">
                      <Settings size={36} className="animate-spin-slow" />
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-4xl font-black text-orange-600 uppercase italic tracking-tight">
                        Game Rules & Instructions
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 font-bold uppercase tracking-wider">Water Ox Racing • Rơmo Lăt Đak Pơlong</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                    <div className="bg-orange-50/80 border-2 border-orange-200/80 rounded-2xl p-5 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-orange-500 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md">1</span>
                        <h3 className="font-black text-orange-800 text-base sm:text-lg">Race Signal</h3>
                      </div>
                      <p className="text-gray-700 font-semibold text-sm sm:text-base leading-relaxed">
                        When the referee signals <span className="text-orange-600 font-bold">“1, 2, 3! GO!”</span>, both racers immediately start navigating through the water course toward the finish line.
                      </p>
                    </div>

                    <div className="bg-orange-50/80 border-2 border-orange-200/80 rounded-2xl p-5 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-orange-500 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md">2</span>
                        <h3 className="font-black text-orange-800 text-base sm:text-lg">Math Obstacles</h3>
                      </div>
                      <p className="text-gray-700 font-semibold text-sm sm:text-base leading-relaxed">
                        Along the racing track, racers encounter math questions suited for primary grades. Fast calculations keep your ox surging forward!
                      </p>
                    </div>

                    <div className="bg-orange-50/80 border-2 border-orange-200/80 rounded-2xl p-5 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-orange-500 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md">3</span>
                        <h3 className="font-black text-orange-800 text-base sm:text-lg">Correct Answers</h3>
                      </div>
                      <p className="text-gray-700 font-semibold text-sm sm:text-base leading-relaxed">
                        Each correct answer triggers a boost that pushes your ox forward along the muddy water track toward the victory marker.
                      </p>
                    </div>

                    <div className="bg-orange-50/80 border-2 border-orange-200/80 rounded-2xl p-5 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-orange-500 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md">4</span>
                        <h3 className="font-black text-orange-800 text-base sm:text-lg">Turn Passing</h3>
                      </div>
                      <p className="text-gray-700 font-semibold text-sm sm:text-base leading-relaxed">
                        If an answer is incorrect or time runs out, the question turn passes over to the competing side until your next rotation.
                      </p>
                    </div>

                    <div className="bg-orange-50/80 border-2 border-orange-200/80 rounded-2xl p-5 flex flex-col gap-2 md:col-span-2 lg:col-span-2">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-green-600 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-md">5</span>
                        <h3 className="font-black text-green-800 text-base sm:text-lg">Victory at the Finish Line</h3>
                      </div>
                      <p className="text-gray-700 font-semibold text-sm sm:text-base leading-relaxed">
                        The racer whose ox crosses the 100% finish marker first wins the champion crown! In Time Trial mode, finish in record time with the fewest mistakes.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsRulesOpen(false)}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white py-4 rounded-2xl text-xl font-black shadow-xl transition-all uppercase tracking-widest active:scale-[0.99]"
                  >
                    Got it! Let's Play
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Introduction Modal */}
          <AnimatePresence>
            {isIntroOpen && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-3 sm:p-6"
              >
                <motion.div 
                  initial={{ scale: 0.92, y: 15 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.92, y: 15 }}
                  className="bg-white/95 rounded-3xl w-[96%] max-w-6xl p-6 sm:p-10 shadow-2xl border-4 border-orange-500 relative overflow-y-auto max-h-[92%]"
                >
                  <button 
                    onClick={() => setIsIntroOpen(false)}
                    className="absolute top-4 right-4 p-2.5 hover:bg-orange-100 rounded-full transition-colors text-gray-500 hover:text-orange-600"
                  >
                    <X size={28} />
                  </button>
                  <div className="absolute top-0 left-0 w-full h-2.5 bg-orange-500" />
                  
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-orange-100 text-orange-600 rounded-2xl">
                      <Info size={36} />
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-4xl font-black text-orange-600 uppercase italic tracking-tight">
                        Cultural Story & Game Overview
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 font-bold uppercase tracking-wider">Traditional Bahnar Folk Heritage</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
                    <div className="lg:col-span-8 space-y-4 text-gray-700 font-medium text-base sm:text-lg leading-relaxed">
                      <div className="bg-orange-50/70 p-4 rounded-2xl border border-orange-200">
                        <p className="font-black text-orange-800 text-lg sm:text-xl uppercase tracking-wide">
                          Đua Bò Lội Nước (Rơmo Lăt Đak Pơlong)
                        </p>
                        <p className="text-orange-600 font-bold text-sm">Traditional Central Highlands Folk Sport</p>
                      </div>

                      <p>
                        The Bahnar people traditionally hold oxen in high regard. Unlike water buffaloes—which were primarily reserved for major trade, valuable exchanges (such as bronze jars and precious gongs), or solemn sacred rituals—oxen are central to the everyday agricultural life of every Bahnar family.
                      </p>
                      <p>
                        Oxen are indispensable for pulling wooden carts, plowing fertile fields, and celebrating weddings and village festivals. Almost every household raised oxen; modest families tended a few, while prosperous households cared for dozens or even hundreds. During post-harvest leisure days and lively communal gatherings, villagers organized friendly water ox races as an exhilarating community entertainment.
                      </p>
                      <p>
                        Water ox racing was an energetic folk game closely tied to the youth of Bahnar village herders, training their balance, resilience, and mastery in guiding gentle animals through flooded fields and rivers. This educational math edition pays tribute to that unique cultural heritage, combining fast-paced arithmetic with traditional Vietnamese folk excitement!
                      </p>
                    </div>

                    <div className="lg:col-span-4 flex flex-col gap-4">
                      <div className="bg-gradient-to-b from-orange-100 to-amber-50 p-5 rounded-2xl border-2 border-orange-200 flex flex-col items-center justify-center text-center shadow-inner">
                        <div className="flex justify-center items-center gap-3 my-2">
                          <img src="/nam.png" alt="Team A Racer" className="w-16 sm:w-20 h-auto drop-shadow-md" referrerPolicy="no-referrer" />
                          <img src="/nu.png" alt="Team B Racer" className="w-16 sm:w-20 h-auto drop-shadow-md" referrerPolicy="no-referrer" />
                        </div>
                        <h4 className="font-black text-orange-700 text-base mt-2">Traditional Racers</h4>
                        <p className="text-xs text-gray-600 font-semibold mt-1">Representing courage, agility, and quick mathematical thinking.</p>
                      </div>

                      <div className="bg-gradient-to-b from-blue-50 to-indigo-50 p-5 rounded-2xl border-2 border-blue-200 flex flex-col items-center justify-center text-center">
                        <img src="/trongtai.png" alt="Referee" className="w-20 sm:w-24 h-auto drop-shadow-md" referrerPolicy="no-referrer" />
                        <h4 className="font-black text-blue-700 text-base mt-2">Village Referee</h4>
                        <p className="text-xs text-gray-600 font-semibold mt-1">Ensures fair play, tracks reaction time, and awards the winner trophy.</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsIntroOpen(false)}
                    className="w-full bg-orange-500 hover:bg-orange-600 text-white py-4 rounded-2xl text-xl font-black shadow-xl transition-all uppercase tracking-widest active:scale-[0.99]"
                  >
                    Close & Return to Game
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* UI Controls - TRANSPARENT */}
        <div className="min-h-[180px] p-3 flex flex-col items-center justify-center gap-2 z-20">
          {gameState === 'start' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-2 bg-white/60 p-1 rounded-2xl border-2 border-orange-200 shadow-sm">
                <button 
                  onClick={() => setGameMode('multiplayer')}
                  className={`px-4 py-2 rounded-xl text-sm font-black transition-all ${gameMode === 'multiplayer' ? 'bg-orange-500 text-white shadow-md scale-105' : 'text-gray-500 hover:bg-orange-50'}`}
                >
                  2 PLAYERS
                </button>
                <button 
                  onClick={() => setGameMode('ai')}
                  className={`px-4 py-2 rounded-xl text-sm font-black transition-all ${gameMode === 'ai' ? 'bg-orange-500 text-white shadow-md scale-105' : 'text-gray-500 hover:bg-orange-50'}`}
                >
                  VS COMPUTER
                </button>
                <button 
                  onClick={() => setGameMode('time-trial')}
                  className={`px-4 py-2 rounded-xl text-sm font-black transition-all ${gameMode === 'time-trial' ? 'bg-orange-500 text-white shadow-md scale-105' : 'text-gray-500 hover:bg-orange-50'}`}
                >
                  TIME TRIAL
                </button>
              </div>

              {gameMode === 'time-trial' && (
                <div className="flex flex-col items-center gap-2 mb-2">
                  <p className="text-xs font-black text-orange-700 uppercase tracking-widest">Choose your character</p>
                  <div className="flex gap-4 bg-white/40 p-2 rounded-3xl border-2 border-orange-200/50 backdrop-blur-sm">
                    <button 
                      onClick={() => setSelectedTeam('A')}
                      className={`relative p-2 rounded-2xl transition-all flex flex-col items-center gap-1 ${selectedTeam === 'A' ? 'bg-blue-500 text-white shadow-xl scale-110 ring-4 ring-blue-200' : 'bg-white/60 text-blue-600 hover:bg-blue-50 opacity-70'}`}
                    >
                      <img src="/nam.png" alt="Team A" className="w-12 h-auto" referrerPolicy="no-referrer" />
                      <span className="text-[10px] font-black uppercase">Team A</span>
                      {selectedTeam === 'A' && (
                        <div className="absolute -top-2 -right-2 bg-green-500 rounded-full p-0.5 shadow-md">
                          <CheckCircle2 size={14} />
                        </div>
                      )}
                    </button>
                    <button 
                      onClick={() => setSelectedTeam('B')}
                      className={`relative p-2 rounded-2xl transition-all flex flex-col items-center gap-1 ${selectedTeam === 'B' ? 'bg-red-500 text-white shadow-xl scale-110 ring-4 ring-red-200' : 'bg-white/60 text-red-600 hover:bg-red-50 opacity-70'}`}
                    >
                      <img src="/nu.png" alt="Team B" className="w-12 h-auto" referrerPolicy="no-referrer" />
                      <span className="text-[10px] font-black uppercase">Team B</span>
                      {selectedTeam === 'B' && (
                        <div className="absolute -top-2 -right-2 bg-green-500 rounded-full p-0.5 shadow-md">
                          <CheckCircle2 size={14} />
                        </div>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startGame}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-8 py-2.5 rounded-2xl text-xl font-black shadow-xl transition-all uppercase tracking-wider"
              >
                <Play size={24} fill="currentColor" />
                START GAME
              </motion.button>
            </div>
          )}

          {gameState === 'playing' && (
            <div className="w-full max-w-2xl flex flex-col items-center gap-2 px-4 relative">
              {/* Pause Overlay */}
              <AnimatePresence>
                {isPaused && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-30 bg-white/40 backdrop-blur-[2px] rounded-3xl flex items-center justify-center"
                  >
                    <div className="bg-orange-500 text-white px-6 py-2 rounded-full font-black shadow-xl flex items-center gap-2 animate-bounce">
                      <Pause size={24} />
                      GAME PAUSED
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="text-center flex flex-col items-center gap-2 w-full z-20">
                {gameMode === 'ai' && !teamATurn && (
                  <div className="flex items-center gap-2 text-orange-600 font-black animate-pulse bg-white/80 px-4 py-1 rounded-full border-2 border-orange-500 text-sm">
                    <Settings size={16} className="animate-spin" />
                    COMPUTER IS THINKING...
                  </div>
                )}
                <div className="p-3 w-full flex flex-col items-center justify-center min-h-[100px]">
                  <h2 className={`font-black text-gray-900 drop-shadow-sm leading-tight text-center break-words ${
                    currentQ.q.length > 60 ? 'text-xl' : currentQ.q.length > 40 ? 'text-2xl' : 'text-4xl'
                  }`}>
                    {currentQ.q.trim().endsWith('?') ? currentQ.q : `${currentQ.q} = ?`}
                  </h2>
                  
                  {/* Per-question Timer Bar */}
                  {gameMode !== 'time-trial' && questionDuration > 0 && (
                    <div className="w-full max-w-xs mt-4 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <motion.div 
                        initial={false}
                        animate={{ 
                          width: `${(questionTimeLeft / questionDuration) * 100}%`,
                          backgroundColor: questionTimeLeft < 3 ? '#ef4444' : '#f97316'
                        }}
                        className="h-full"
                      />
                    </div>
                  )}
                </div>
              </div>

              <form onSubmit={handleAnswer} className="flex gap-2 w-full max-w-md">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={(gameMode === 'ai' && !teamATurn) || isProcessing || isPaused}
                  placeholder={(gameMode === 'ai' && !teamATurn) || isProcessing || isPaused ? "Wait..." : "Your answer..."}
                  className="flex-1 text-xl p-1.5 border-2 border-white rounded-lg focus:border-orange-500 outline-none font-bold text-center bg-white/90 shadow-inner disabled:bg-gray-100 disabled:text-gray-400"
                />
                <button
                  type="submit"
                  disabled={(gameMode === 'ai' && !teamATurn) || isProcessing || isPaused}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-1.5 rounded-lg text-lg font-black shadow-md transition-colors disabled:bg-gray-400"
                >
                  SUBMIT
                </button>
              </form>

              <AnimatePresence mode="wait">
                {feedback.type && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className={`flex items-center gap-2 text-base font-bold ${feedback.type === 'success' ? 'text-green-600' : 'text-red-600'}`}
                  >
                    {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    {feedback.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {gameState === 'won' && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-1"
            >
              <div className="flex flex-col items-center text-center">
                <div className="flex flex-col items-center gap-2 text-xl font-black text-orange-600">
                  <Trophy size={28} className="text-yellow-500" />
                  {gameMode === 'time-trial' ? (
                    <span>FINISHED! TIME: {elapsedTime}s</span>
                  ) : winner === 'DRAW' ? (
                    <span>IT'S A DRAW! BOTH SIDES PLAYED GREAT!</span>
                  ) : (
                    <span>{winner === 'A' ? 'TEAM A' : winner === 'B' ? (gameMode === 'ai' ? 'COMPUTER' : 'TEAM B') : ''} WINS!</span>
                  )}
                </div>
                {gameMode === 'time-trial' && (
                  <p className="text-gray-600 font-bold text-sm">You answered {score} questions correctly!</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={startGame}
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-1.5 rounded-lg text-sm font-bold shadow-lg transition-colors"
                >
                  <RotateCcw size={16} />
                  PLAY AGAIN
                </button>
                <button
                  onClick={() => setGameState('start')}
                  className="flex items-center gap-2 bg-gray-800 hover:bg-black text-white px-4 py-1.5 rounded-lg text-sm font-bold shadow-lg transition-colors"
                >
                  <X size={16} />
                  MAIN MENU
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </main>

      {/* Teacher Mode Modal */}
      <AnimatePresence>
        {isTeacherMode && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b flex justify-between items-center bg-orange-50">
                <div className="flex items-center gap-3">
                  <Settings className="text-orange-600" />
                  <h2 className="text-2xl font-black text-gray-800 uppercase tracking-tight">Question Settings</h2>
                </div>
                <button onClick={() => setIsTeacherMode(false)} className="p-2 hover:bg-orange-100 rounded-full transition-colors">
                  <X size={24} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Grade and Topic Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-orange-50 p-4 rounded-2xl border-2 border-orange-100">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-orange-600 uppercase">Select Grade</label>
                    <select 
                      value={selectedGrade}
                      onChange={(e) => setSelectedGrade(e.target.value)}
                      className="w-full p-3 rounded-xl border-2 border-white bg-white shadow-sm font-bold outline-none focus:border-orange-500"
                    >
                      {Object.keys(QUESTIONS_BY_GRADE).map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-orange-600 uppercase">Select Topic</label>
                    <select 
                      value={selectedTopic}
                      onChange={(e) => handleTopicChange(e.target.value)}
                      className="w-full p-3 rounded-xl border-2 border-white bg-white shadow-sm font-bold outline-none focus:border-orange-500"
                    >
                      {Object.keys(QUESTIONS_BY_GRADE[selectedGrade]).map(topic => (
                        <option key={topic} value={topic}>{topic}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <button 
                      onClick={() => handleTopicChange(selectedTopic)}
                      className="w-full bg-orange-100 text-orange-700 py-3 rounded-xl font-black hover:bg-orange-200 transition-colors flex items-center justify-center gap-2"
                    >
                      <RotateCcw size={18} />
                      LOAD PRESET QUESTIONS FOR THIS TOPIC
                    </button>
                  </div>
                  
                  {/* Time Setting */}
                  <div className="sm:col-span-2 space-y-4 pt-2 border-t border-orange-200">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-orange-600 uppercase">Max Time per Question (Seconds)</label>
                      <p className="text-[10px] text-gray-500 italic mt-0.5">Applies to 2 Players & VS Computer modes. Enter 0 for no time limit.</p>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 flex-1">
                          <input 
                            type="number"
                            min="0"
                            max="600"
                            value={questionDuration}
                            onChange={(e) => setQuestionDuration(parseInt(e.target.value) || 0)}
                            className={`w-full px-4 py-2.5 rounded-xl font-black text-lg outline-none transition-all ${questionDuration > 0 ? 'bg-orange-500 text-white focus:ring-4 focus:ring-orange-200' : 'bg-gray-100 text-gray-400 focus:bg-white focus:ring-4 focus:ring-gray-100'}`}
                          />
                          <span className="text-orange-600 font-black">SEC</span>
                        </div>
                        {questionDuration > 0 && (
                          <button 
                            onClick={() => setQuestionDuration(0)}
                            className="bg-gray-200 text-gray-500 px-3 py-2.5 rounded-xl font-bold text-xs hover:bg-gray-300 transition-colors"
                          >
                            NO LIMIT
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Add New Question */}
                <div className="bg-gray-50 p-4 rounded-2xl border-2 border-dashed border-gray-200">
                  <h3 className="text-sm font-bold text-gray-500 uppercase mb-3">Or create custom question</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input 
                      type="text" 
                      placeholder="Question (e.g. 5 + 5)" 
                      value={newQ}
                      onChange={(e) => setNewQ(e.target.value)}
                      className="p-3 rounded-xl border-2 border-gray-200 focus:border-orange-500 outline-none font-bold"
                    />
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Answer" 
                        value={newA}
                        onChange={(e) => setNewA(e.target.value)}
                        className="flex-1 p-3 rounded-xl border-2 border-gray-200 focus:border-orange-500 outline-none font-bold"
                      />
                      <button 
                        onClick={addQuestion}
                        className="bg-orange-500 text-white p-3 rounded-xl hover:bg-orange-600 transition-colors shadow-lg"
                      >
                        <Plus size={24} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Question List */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-gray-500 uppercase">Questions List ({questionsList.length})</h3>
                    {questionsList.length > 0 && (
                      <button 
                        onClick={() => {
                          if (confirm("Are you sure you want to delete all current questions?")) {
                            setQuestionsList([]);
                            setUsedIndices([]);
                          }
                        }}
                        className="text-xs font-bold text-red-500 hover:text-red-700 transition-colors flex items-center gap-1"
                      >
                        <Trash2 size={14} />
                        DELETE ALL
                      </button>
                    )}
                  </div>
                  {questionsList.length === 0 ? (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                      <p className="text-gray-400 font-bold italic">No questions found. Add a new question or load a preset topic!</p>
                    </div>
                  ) : (
                    questionsList.map((q, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-white border-2 border-gray-100 rounded-2xl hover:border-orange-200 transition-colors group">
                      <div className="flex items-center gap-4">
                        <span className="text-gray-400 font-mono text-xs w-6">{idx + 1}.</span>
                        <span className="font-bold text-gray-700 text-lg">{q.q.trim().endsWith('?') ? q.q : `${q.q} = ?`}</span>
                        <span className="text-orange-600 font-black">= {q.a}</span>
                      </div>
                      <button 
                        onClick={() => deleteQuestion(idx)}
                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))
                  )}
                </div>
              </div>

              <div className="p-6 border-t bg-gray-50 flex justify-end">
                <button 
                  onClick={() => setIsTeacherMode(false)}
                  className="bg-gray-800 text-white px-8 py-3 rounded-xl font-black shadow-lg hover:bg-black transition-colors"
                >
                  DONE
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

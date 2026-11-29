'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowRight,
  Check,
  Clock3,
  Flame,
  Hand,
  LoaderCircle,
  LogOut,
  Medal,
  Pencil,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { connectSkills } from '@/lib/skill-client';
import { Progress, ProgressLabel } from '@/components/ui/progress';
import { PLAYER_AVATARS } from '@/lib/avatars';
import { readJsonResponse } from '@/lib/client-response';
import { MacKeyboard } from '@/components/mac-keyboard';
import { AlphabetRace } from '@/components/alphabet-race';
import { CommonWords } from '@/components/common-words';
import { LongODictation } from '@/components/long-o-dictation';
import { WordRainGame } from '@/components/sequential-word-rain';
import { shiftedKeys } from '@/lib/mac-keyboard';

type Lesson = {
  mode: 'key' | 'text';
  kicker: string;
  title: string;
  guideTitle: string;
  guideSteps: [string, string, string];
  tip: string;
  targets: string[];
  finishMessage: string;
};

const lessons: Lesson[] = [
  {
    mode: 'key',
    kicker: '键盘准备 · 中排基准键',
    title: '让手指找到家',
    guideTitle: '从 F 和 J 出发',
    guideSteps: ['左手食指放在 F', '右手食指放在 J', '按完后让手指回到中排'],
    tip: 'F 和 J 上都有一条小凸纹；空格键用大拇指按。',
    targets: [
      'f',
      'j',
      ' ',
      'f',
      'j',
      'd',
      'k',
      's',
      'l',
      'a',
      'g',
      'h',
      'f',
      'j',
      'd',
      'k',
      ' ',
    ],
    finishMessage: '两只手已经找到键盘上的家了。',
  },
  {
    mode: 'key',
    kicker: '中排练习 · 左手',
    title: '左手守护队',
    guideTitle: 'A S D F G 轮流出发',
    guideSteps: [
      '小指、无名指、中指依次按 A S D',
      '食指负责 F 和 G',
      '按完让手指回到 A S D F',
    ],
    tip: '眼睛看屏幕，试着不低头找键。',
    targets: [
      'a',
      's',
      'd',
      'f',
      'g',
      'f',
      'd',
      's',
      'a',
      'a',
      'f',
      's',
      'g',
      'd',
      'f',
      'g',
      'd',
      's',
      'a',
      'f',
      'a',
      'd',
      's',
      'f',
      'g',
      'a',
      's',
      'd',
      'f',
      'g',
    ],
    finishMessage: '左手已经记住中排的五个位置了。',
  },
  {
    mode: 'key',
    kicker: '中排练习 · 右手',
    title: '右手守护队',
    guideTitle: 'H J K L 稳稳落地',
    guideSteps: [
      '食指负责 H 和 J',
      '中指按 K，无名指按 L',
      '用 J 键的小凸纹找回位置',
    ],
    tip: '肩膀放松，只让手指做小小的移动。',
    targets: [
      'h',
      'j',
      'k',
      'l',
      'j',
      'h',
      'l',
      'k',
      'j',
      'h',
      'h',
      'k',
      'j',
      'l',
      'h',
      'j',
      'l',
      'k',
      'h',
      'j',
      'k',
      'l',
      'j',
      'h',
      'k',
      'j',
      'l',
      'h',
    ],
    finishMessage: '右手也已经记住中排的四个位置了。',
  },
  {
    mode: 'key',
    kicker: '认识字母 · 键盘上排',
    title: '手指向上旅行',
    guideTitle: '先分左右，再连起来',
    guideSteps: [
      '先练左手 Q W E R T',
      '再练右手 Y U I O P',
      '按到字母后马上回中排',
    ],
    tip: '不用急着背键盘；跟着高亮，多走几轮就会熟悉。',
    targets: [
      'q',
      'w',
      'e',
      'r',
      't',
      't',
      'r',
      'e',
      'w',
      'q',
      'y',
      'u',
      'i',
      'o',
      'p',
      'p',
      'o',
      'i',
      'u',
      'y',
      'q',
      'y',
      'w',
      'u',
      'e',
      'i',
      'r',
      'p',
      't',
      'o',
      'q',
      'p',
      'w',
      'o',
      'e',
      'i',
      'r',
      'u',
      't',
      'y',
    ],
    finishMessage: '键盘上排的十个英文字母已经练熟了。',
  },
  {
    mode: 'key',
    kicker: '认识字母 · 键盘下排',
    title: '手指向下探险',
    guideTitle: 'Z X C V B N M 一个不少',
    guideSteps: ['从中排向下弯手指', '每次按完回到中排', '先顺着走，再倒着走'],
    tip: 'B 通常由左手食指按，N 和 M 由右手负责。',
    targets: [
      'z',
      'x',
      'c',
      'v',
      'b',
      'n',
      'm',
      'm',
      'n',
      'b',
      'v',
      'c',
      'x',
      'z',
      'z',
      'b',
      'x',
      'n',
      'c',
      'm',
      'v',
      'z',
      'm',
      'x',
      'n',
      'c',
      'b',
      'v',
      'z',
      'x',
      'c',
      'v',
      'b',
      'n',
      'm',
    ],
    finishMessage: '键盘下排的七个字母也已经记住了。',
  },
  {
    mode: 'key',
    kicker: '三排巡航 · 左手',
    title: '左手跨越三排',
    guideTitle: '同一根手指上下移动',
    guideSteps: [
      '从中排出发',
      '在 QWERT、ASDFG、ZXCVB 之间切换',
      '每按一键都回到舒服的手位',
    ],
    tip: '这一站会让左手的五根手指建立键盘地图。',
    targets: [
      'q',
      'a',
      'z',
      'w',
      's',
      'x',
      'e',
      'd',
      'c',
      'r',
      'f',
      'v',
      't',
      'g',
      'b',
      'a',
      'q',
      's',
      'w',
      'd',
      'e',
      'f',
      'r',
      'g',
      't',
      'z',
      'x',
      'c',
      'v',
      'b',
      'f',
      'd',
      's',
      'a',
      'g',
      'r',
    ],
    finishMessage: '左手已经可以在三排字母之间自由移动了。',
  },
  {
    mode: 'key',
    kicker: '三排巡航 · 右手',
    title: '右手跨越三排',
    guideTitle: '左右配合前的最后准备',
    guideSteps: [
      '在 YUIOP、HJKL、NM 之间切换',
      '食指负责的键位最多',
      '用 J 键凸纹随时找回中排',
    ],
    tip: '右手位置熟练后，左右手就能一起合作了。',
    targets: [
      'y',
      'h',
      'n',
      'u',
      'j',
      'm',
      'i',
      'k',
      'o',
      'l',
      'p',
      'h',
      'y',
      'j',
      'u',
      'k',
      'i',
      'l',
      'o',
      'p',
      'n',
      'm',
      'h',
      'j',
      'k',
      'l',
      'y',
      'u',
      'i',
      'o',
      'p',
      'n',
      'm',
      'j',
      'h',
      'k',
    ],
    finishMessage: '右手也已经可以在三排字母之间自由移动了。',
  },
  {
    mode: 'key',
    kicker: '26 个字母 · 混合巩固',
    title: '集齐 26 个字母',
    guideTitle: '两只手一起完成挑战',
    guideSteps: [
      '先按键盘三排走一遍',
      '再完成一轮混合字母',
      '不抢速度，尽量不看键盘',
    ],
    tip: '这一站完成后，26 个小写英文字母都会得到充分练习。',
    targets: [
      'q',
      'w',
      'e',
      'r',
      't',
      'y',
      'u',
      'i',
      'o',
      'p',
      'a',
      's',
      'd',
      'f',
      'g',
      'h',
      'j',
      'k',
      'l',
      'z',
      'x',
      'c',
      'v',
      'b',
      'n',
      'm',
      'f',
      'j',
      'd',
      'k',
      's',
      'l',
      'a',
      'g',
      'h',
      'q',
      'p',
      'w',
      'o',
      'e',
      'i',
      'r',
      'u',
      't',
      'y',
      'z',
      'm',
      'x',
      'n',
      'c',
      'b',
      'v',
    ],
    finishMessage: '太棒了，26 个小写字母已经全部集齐。',
  },
  {
    mode: 'key',
    kicker: '学习英文大写',
    title: 'Shift + A 到 Z',
    guideTitle: '两个键一起按',
    guideSteps: [
      '先按住 Shift 不放',
      '再按发亮的英文字母键',
      '看到大写字母后一起松开',
    ],
    tip: '英语句子的开头、人名、星期和月份都需要大写字母。',
    targets: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    finishMessage: '现在，大写和小写英文字母都会输入了。',
  },
  {
    mode: 'key',
    kicker: '学习英文常用标点',
    title: '标点与常用符号',
    guideTitle: '标点也住在键盘上',
    guideSteps: [
      '先练句号、逗号和引号',
      '再练需要 Shift 的符号',
      '符号虽小，也要按得准确',
    ],
    tip: '看到 Shift + 提示时，要先按住 Shift，再按另一个键。',
    targets: [
      ',',
      '.',
      ';',
      "'",
      '/',
      '?',
      '!',
      ':',
      '@',
      '#',
      '-',
      '_',
      '+',
      '(',
      ')',
    ],
    finishMessage: '你已经会输入英文里常见的标点和符号了。',
  },
  {
    mode: 'text',
    kicker: '高频短词 · 2—3 个字母',
    title: '把字母连成单词',
    guideTitle: '一次完成一个小词',
    guideSteps: [
      '看清当前发亮的字母',
      '按空格时用大拇指',
      '先求准确，再慢慢加快',
    ],
    tip: '这些都是英文中很常见的短词；输入完整单词就会获得星星。',
    targets: [
      'a',
      'I',
      'an',
      'at',
      'in',
      'it',
      'is',
      'to',
      'we',
      'he',
      'go',
      'up',
    ],
    finishMessage: '单个字母已经可以组合成英文短词了。',
  },
  {
    mode: 'text',
    kicker: '高频单词 · 4—5 个字母',
    title: '认识常用英文词',
    guideTitle: '保持舒服的节奏',
    guideSteps: [
      '眼睛向前看下一个字母',
      '错误时可以按退格重来',
      '每个单词都完整输入',
    ],
    tip: 'the、and、this、that 等词会经常出现在英文句子里。',
    targets: [
      'the',
      'and',
      'you',
      'can',
      'this',
      'that',
      'like',
      'have',
      'play',
      'book',
      'good',
      'with',
    ],
    finishMessage: '你已经能连续输入一组高频英文单词了。',
  },
  {
    mode: 'text',
    kicker: '主题词汇 · 身边的事物',
    title: '颜色、数字和家人',
    guideTitle: '用熟悉的词练习',
    guideSteps: [
      '先练颜色 red、blue、green',
      '再练数字 one、two、three',
      '最后练家庭成员单词',
    ],
    tip: '认识意思的单词更容易记住，也更有成就感。',
    targets: [
      'red',
      'blue',
      'green',
      'one',
      'two',
      'three',
      'mom',
      'dad',
      'sister',
      'brother',
      'family',
    ],
    finishMessage: '身边常见的英文词已经可以顺利输入了。',
  },
  {
    mode: 'text',
    kicker: '主题词汇 · 星期',
    title: 'Monday 到 Sunday',
    guideTitle: '星期要大写开头',
    guideSteps: [
      '第一个字母用 Shift 输入',
      '后面的字母使用小写',
      '完整拼出每个星期名称',
    ],
    tip: '英文星期名称的第一个字母必须大写。',
    targets: [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ],
    finishMessage: '一周七天的英文名称都已经学会输入了。',
  },
  {
    mode: 'text',
    kicker: '主题词汇 · 月份',
    title: 'January 到 December',
    guideTitle: '月份也要大写开头',
    guideSteps: [
      '注意首字母大写',
      '长单词分成小段来看',
      '按自己的节奏完整输入',
    ],
    tip: 'February 和 September 较长，慢慢输入就好。',
    targets: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    finishMessage: '十二个月份的英文名称全部完成。',
  },
  {
    mode: 'text',
    kicker: '主题词汇 · 学校生活',
    title: '教室里的英文',
    guideTitle: '练习每天都能看到的词',
    guideSteps: [
      '先输入短词 pen、book、desk',
      '再输入 teacher、school',
      '保持手指回到中排',
    ],
    tip: '把键盘练习和真实的学校词汇联系起来。',
    targets: [
      'pen',
      'book',
      'desk',
      'chair',
      'class',
      'teacher',
      'student',
      'school',
      'pencil',
      'paper',
    ],
    finishMessage: '教室里的常用英文词也可以输入了。',
  },
  {
    mode: 'text',
    kicker: '英文句子 · 简单陈述',
    title: '输入完整句子',
    guideTitle: '大写、空格和句号',
    guideSteps: ['句首使用大写字母', '单词之间按一次空格', '句尾不要忘记句号'],
    tip: '一句一句来，不需要追求速度。',
    targets: [
      'I like cats.',
      'Today is Monday.',
      'My name is Tom.',
      'I go to school.',
      'This book is good.',
    ],
    finishMessage: '你已经能输入带空格和标点的完整英文句子了。',
  },
  {
    mode: 'text',
    kicker: '英文句子 · 问句与感叹句',
    title: '让句子表达更多',
    guideTitle: '使用问号和感叹号',
    guideSteps: ['问句以问号结束', '感叹句以感叹号结束', '注意大写和空格'],
    tip: '问号和感叹号都需要配合 Shift 输入。',
    targets: [
      'What is your name?',
      'How are you?',
      'I am happy!',
      'This is fun!',
      'Can you play?',
    ],
    finishMessage: '问句和感叹句也难不倒你了。',
  },
  {
    mode: 'text',
    kicker: '最终挑战 · 英文小段落',
    title: '完成第一篇短文',
    guideTitle: '把所有本领连起来',
    guideSteps: [
      '先读一遍整段内容',
      '按单词稳定向前输入',
      '遇到错误就用退格修改',
    ],
    tip: '这不是速度比赛，准确完成就是胜利。',
    targets: [
      'My name is Sam. I like school. My favorite color is blue. Today is Monday!',
    ],
    finishMessage: '从字母到短文，整条英文打字路线全部完成！',
  },
];

const fingerHints: Record<string, string> = {
  q: '左手小指',
  a: '左手小指',
  z: '左手小指',
  w: '左手无名指',
  s: '左手无名指',
  x: '左手无名指',
  e: '左手中指',
  d: '左手中指',
  c: '左手中指',
  r: '左手食指',
  f: '左手食指',
  v: '左手食指',
  t: '左手食指',
  g: '左手食指',
  b: '左手食指',
  y: '右手食指',
  h: '右手食指',
  n: '右手食指',
  u: '右手食指',
  j: '右手食指',
  m: '右手食指',
  i: '右手中指',
  k: '右手中指',
  o: '右手无名指',
  l: '右手无名指',
  p: '右手小指',
  ',': '右手中指',
  '.': '右手无名指',
  '/': '右手小指',
  ';': '右手小指',
  "'": '右手小指',
};

type Feedback = 'idle' | 'correct' | 'wrong';

type PlayerProfile = {
  id: string;
  username: string;
  avatar: string;
  currentLesson: number;
  completedLessons: number[];
};

type LeaderboardEntry = {
  rank: number;
  username: string;
  avatar: string;
  accuracy: number;
  elapsedMs: number;
  isCurrentUser: boolean;
};

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function formatTime(milliseconds: number) {
  const safeMilliseconds = Math.max(0, milliseconds);
  const minutes = Math.floor(safeMilliseconds / 60_000);
  const seconds = Math.floor((safeMilliseconds % 60_000) / 1_000);
  const tenths = Math.floor((safeMilliseconds % 1_000) / 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

function playTone(correct: boolean, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;

  const AudioContextClass =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return;

  const audio = new AudioContextClass();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.type = correct ? 'sine' : 'triangle';
  oscillator.frequency.setValueAtTime(correct ? 620 : 180, audio.currentTime);
  if (correct) {
    oscillator.frequency.exponentialRampToValueAtTime(
      880,
      audio.currentTime + 0.12,
    );
  }
  gain.gain.setValueAtTime(0.08, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
  oscillator.start();
  oscillator.stop(audio.currentTime + 0.18);
  oscillator.addEventListener('ended', () => void audio.close());
}

export default function Home() {
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [activity, setActivity] = useState<
    'lessons' | 'alphabet' | 'words' | 'dictation' | 'rain'
  >('lessons');
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [lessonIndex, setLessonIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [mistakes, setMistakes] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [isFinished, setIsFinished] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finalTimeMs, setFinalTimeMs] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [rank, setRank] = useState<number | null>(null);
  const [isPersonalBest, setIsPersonalBest] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const res = await fetch('/api/profile', {cache:'no-store'});
        if (res.status === 401) {
          window.location.replace('/?enter=' + encodeURIComponent(location.pathname + location.search));
          return;
        }
        const {profile} = await readJsonResponse<{profile:PlayerProfile}>(res,'暂时无法打开档案');
        if (!res.ok || !profile) throw Error();
        await connectSkills(profile.id);
        if (!active) return;
        const query = new URLSearchParams(location.search);
        const requested = query.get('lesson');
        const chosen = requested !== null && /^\d+$/.test(requested) ? Number(requested) : profile.currentLesson;
        setLessonIndex(Math.min(chosen,profile.currentLesson,lessons.length-1));
        const activity = query.get('activity');
        if(activity==='alphabet'||activity==='words'||activity==='dictation'||activity==='rain')setActivity(activity);
        setPlayer(profile);
      } catch {
        // Keep the requested lesson address so a retry can resume it.
      } finally { if(active)setSessionChecked(true) }
    }
    void restore();
    return () => {active=false};
  }, []);

  const lesson = lessons[lessonIndex];
  const target =
    lesson.targets[step] ?? lesson.targets[lesson.targets.length - 1];
  const activeCharacter =
    lesson.mode === 'text'
      ? (target[typedText.length] ?? target[target.length - 1])
      : target;
  const targetLabel = target === ' ' ? 'SPACE' : target;
  const isUppercaseLetter = /^[A-Z]$/.test(activeCharacter);
  const inputHint =
    activeCharacter === ' '
      ? '大拇指 · SPACE'
      : shiftedKeys[activeCharacter]
        ? `Shift + ${shiftedKeys[activeCharacter].toUpperCase()}`
        : isUppercaseLetter
          ? `Shift + ${activeCharacter}`
          : (fingerHints[activeCharacter.toLowerCase()] ?? '找到发亮的键');
  const progress = (step / lesson.targets.length) * 100;
  const isLastLesson = lessonIndex === lessons.length - 1;
  const completedStars = lessons.reduce(
    (sum, item, index) =>
      player?.completedLessons.includes(index)
        ? sum + item.targets.length
        : sum,
    0,
  );
  const currentStars = Math.min(
    lesson.targets.length,
    step + (feedback === 'correct' ? 1 : 0),
  );
  const totalStars =
    completedStars +
    (player?.completedLessons.includes(lessonIndex) ? 0 : currentStars);
  const accuracy = useMemo(() => {
    const attempts = correctCount + mistakes;
    return attempts === 0 ? 100 : Math.round((correctCount / attempts) * 100);
  }, [correctCount, mistakes]);

  const loadLeaderboard = useCallback(async (selectedLesson: number) => {
    setLeaderboardLoading(true);
    try {
      const response = await fetch(`/api/results?lesson=${selectedLesson}`, {
        cache: 'no-store',
      });
      const payload = await readJsonResponse<{
        leaderboard?: LeaderboardEntry[];
      }>(response, '排行榜暂时无法加载');
      if (response.ok && payload.leaderboard) {
        setLeaderboard(payload.leaderboard);
      }
    } catch {
      setLeaderboard([]);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const recordResult = useCallback(
    async (
      completedInMs: number,
      completedAccuracy: number,
      completedCorrectCount: number,
      completedMistakes: number,
    ) => {
      if (!player) return;
      setSaveState('saving');
      try {
        const response = await fetch('/api/results', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lessonIndex,
            elapsedMs: completedInMs,
            accuracy: completedAccuracy,
            correctCount: completedCorrectCount,
            mistakes: completedMistakes,
          }),
        });
        const payload = await readJsonResponse<{
          error?: string;
          rank?: number;
          isPersonalBest?: boolean;
          leaderboard?: LeaderboardEntry[];
        }>(response, '成绩暂时无法保存');
        if (!response.ok) throw new Error(payload.error ?? '成绩保存失败');
        setRank(payload.rank ?? null);
        setIsPersonalBest(Boolean(payload.isPersonalBest));
        setLeaderboard(payload.leaderboard ?? []);
        setPlayer((current) =>
          current
            ? {
                ...current,
                currentLesson: Math.max(current.currentLesson, lessonIndex + 1),
                completedLessons: Array.from(
                  new Set([...current.completedLessons, lessonIndex]),
                ).sort((a, b) => a - b),
              }
            : current,
        );
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [lessonIndex, player],
  );

  useEffect(() => {
    if (!player) return;
    const timer = window.setTimeout(() => {
      void loadLeaderboard(lessonIndex);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [lessonIndex, loadLeaderboard, player]);

  useEffect(() => {
    if (!timerRunning) return;
    const timer = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        setElapsedMs(Date.now() - startTimeRef.current);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [timerRunning]);

  const handleInput = useCallback(
    (input: string) => {
      if (!player || avatarOpen || isFinished || feedback === 'correct') return;

      let startedAt = startTimeRef.current;
      if (startedAt === null) {
        startedAt = Date.now();
        startTimeRef.current = startedAt;
        setTimerRunning(true);
      }

      setPressedKey(input);
      window.setTimeout(() => setPressedKey(null), 160);

      const expectedCharacter =
        lesson.mode === 'text' ? target[typedText.length] : target;

      if (input === expectedCharacter) {
        const nextCorrectCount = correctCount + 1;
        setCorrectCount(nextCorrectCount);
        const nextStreak = streak + 1;
        setStreak(nextStreak);

        const nextTypedText =
          lesson.mode === 'text' ? `${typedText}${input}` : input;
        const targetIsComplete =
          lesson.mode === 'key' || nextTypedText === target;

        if (!targetIsComplete) {
          setTypedText(nextTypedText);
          setFeedback('idle');
          return;
        }

        playTone(true, soundOn);
        setFeedback('correct');

        const completesLesson = step === lesson.targets.length - 1;
        const completedInMs = completesLesson
          ? Math.max(250, Date.now() - startedAt)
          : 0;
        const completedAccuracy = completesLesson
          ? Math.round((nextCorrectCount / (nextCorrectCount + mistakes)) * 100)
          : 0;
        if (completesLesson) {
          setElapsedMs(completedInMs);
          setFinalTimeMs(completedInMs);
          setTimerRunning(false);
        }

        window.setTimeout(
          () => {
            if (completesLesson) {
              setStep(lesson.targets.length);
              setIsFinished(true);
              void recordResult(
                completedInMs,
                completedAccuracy,
                nextCorrectCount,
                mistakes,
              );
            } else {
              setStep((current) => current + 1);
            }
            setTypedText('');
            setFeedback('idle');
          },
          lesson.mode === 'text' ? 620 : 480,
        );
      } else {
        playTone(false, soundOn);
        setMistakes((current) => current + 1);
        setStreak(0);
        setFeedback('wrong');
        window.setTimeout(
          () =>
            setFeedback((current) => (current === 'wrong' ? 'idle' : current)),
          430,
        );
      }
    },
    [
      feedback,
      correctCount,
      isFinished,
      lesson.mode,
      lesson.targets.length,
      mistakes,
      avatarOpen,
      player,
      recordResult,
      soundOn,
      step,
      streak,
      target,
      typedText,
    ],
  );

  const handleBackspace = useCallback(() => {
    if (isFinished || feedback === 'correct' || lesson.mode !== 'text') return;
    if (typedText.length > 0) {
      setTypedText((current) => current.slice(0, -1));
      setCorrectCount((current) => Math.max(0, current - 1));
      setStreak(0);
    }
    setFeedback('idle');
  }, [feedback, isFinished, lesson.mode, typedText.length]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!player || avatarOpen || activity !== 'lessons') return;
      if (event.target instanceof Element && event.target.closest('[data-language-host]')) return;
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey)
        return;
      if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
        return;
      }
      if (event.key.length === 1) {
        event.preventDefault();
        handleInput(event.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activity, avatarOpen, handleBackspace, handleInput, player]);

  const resetLesson = () => {
    setStep(0);
    setTypedText('');
    setMistakes(0);
    setCorrectCount(0);
    setStreak(0);
    setFeedback('idle');
    setPressedKey(null);
    setIsFinished(false);
    startTimeRef.current = null;
    setElapsedMs(0);
    setFinalTimeMs(0);
    setTimerRunning(false);
    setRank(null);
    setIsPersonalBest(false);
    setSaveState('idle');
  };

  const goToNextLesson = () => {
    if (isLastLesson) {
      setLessonIndex(0);
    } else {
      setLessonIndex((current) => current + 1);
    }
    resetLesson();
  };

  const switchPlayer = async () => {
    try {
      const res=await fetch('/api/profile',{method:'DELETE'});
      if(!res.ok)throw Error();
      try {localStorage.setItem('ian-account-change',crypto.randomUUID())} catch {}
      location.replace('/?login=1');
    } catch {window.alert(document.documentElement.lang === 'en' ? 'Could not sign out. Please try again.' : '暂时无法退出，请重试。')}
  };

  const updateAvatar = async (avatar: string) => {
    if (!player || avatarSaving) return;
    setAvatarSaving(true);
    setAvatarError('');
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar }),
      });
      const payload = await readJsonResponse<{
        profile?: PlayerProfile;
        error?: string;
      }>(response, '头像暂时无法保存');
      if (!response.ok || !payload.profile) {
        throw new Error(payload.error ?? '头像保存失败');
      }
      setPlayer(payload.profile);
      setAvatarOpen(false);
    } catch (caughtError) {
      setAvatarError(
        caughtError instanceof Error ? caughtError.message : '头像保存失败',
      );
    } finally {
      setAvatarSaving(false);
    }
  };

  const selectLesson = (index: number) => {
    if (!player || index > Math.min(player.currentLesson, lessons.length - 1))
      return;
    setLessonIndex(index);
    resetLesson();
  };

  if (!sessionChecked) {
    return (
      <main className="player-gate min-h-screen bg-background text-foreground">
        <section className="player-gate-card" aria-live="polite">
          <div
            className="flex items-end justify-center gap-1"
            aria-hidden="true"
          >
            <span className="letter-tile letter-tile-coral">A</span>
            <span className="letter-tile letter-tile-teal">Z</span>
          </div>
          <LoaderCircle
            className="mx-auto mt-7 size-7 animate-spin text-[#16998e]"
            aria-hidden="true"
          />
          <p className="mt-4 text-center text-sm font-black text-[#75695e]">
            正在恢复你的探险进度…
          </p>
        </section>
      </main>
    );
  }

  if (!player) {
    return <main style={{padding:32}}>暂时无法打开学习档案。 <button onClick={()=>location.reload()}>重试</button> · <a href="/?login=1">去乐园登录</a></main>;
  }

  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <div className="ambient-shape ambient-shape-one" aria-hidden="true" />
      <div className="ambient-shape ambient-shape-two" aria-hidden="true" />

      <header className="relative z-10 border-b border-[#e9dece] bg-[#fffdf8]/90">
        <div className="mx-auto flex h-[76px] w-full max-w-[1180px] items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-1" aria-hidden="true">
              <span className="letter-tile letter-tile-coral">A</span>
              <span className="letter-tile letter-tile-teal">Z</span>
            </div>
            <div>
              <p className="brand-title">字母探险队</p>
              <p className="brand-subtitle">ENGLISH TYPING · 小手出发</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="player-chip"
              title="修改头像"
              aria-label={`当前队员 ${player.username}，修改头像`}
              onClick={() => {
                setAvatarError('');
                setAvatarOpen(true);
              }}
            >
              <span className="player-avatar" aria-hidden="true">
                {player.avatar}
              </span>
              <span translate="no">{player.username}</span>
              <Pencil className="size-3.5" aria-hidden="true" />
            </button>
            <Button
              variant="outline"
              size="icon-lg"
              className="h-11 w-11 rounded-full border-[#dccfbe] bg-white text-[#433a31] shadow-sm hover:bg-[#fff6df]"
              onClick={() => void switchPlayer()}
              aria-label="切换用户"
              title="切换用户"
            >
              <LogOut className="size-5" />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              className="h-11 w-11 rounded-full border-[#dccfbe] bg-white text-[#433a31] shadow-sm hover:bg-[#fff6df]"
              onClick={() => setSoundOn((current) => !current)}
              aria-label={soundOn ? '关闭声音' : '打开声音'}
              title={soundOn ? '关闭声音' : '打开声音'}
            >
              {soundOn ? (
                <Volume2 className="size-5" />
              ) : (
                <VolumeX className="size-5" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <Dialog
        open={avatarOpen}
        onOpenChange={(open) => {
          setAvatarOpen(open);
          if (!open) setAvatarError('');
        }}
      >
        <DialogContent className="avatar-dialog rounded-[26px] border border-[#e1d4c4] bg-[#fffdf8] p-6 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black tracking-[-0.03em] text-[#332e29]">
              选择你的探险头像
            </DialogTitle>
            <DialogDescription className="font-bold leading-6 text-[#75695e]">
              点击一个喜欢的动物，排行榜也会同步更新。
            </DialogDescription>
          </DialogHeader>
          <div className="avatar-grid" aria-label="可选头像">
            {PLAYER_AVATARS.map((avatar) => (
              <button
                type="button"
                key={avatar}
                className={avatar === player.avatar ? 'is-selected' : ''}
                aria-label={`选择头像 ${avatar}`}
                aria-pressed={avatar === player.avatar}
                disabled={avatarSaving}
                onClick={() => void updateAvatar(avatar)}
              >
                <span aria-hidden="true">{avatar}</span>
                {avatar === player.avatar && (
                  <Check className="avatar-check size-4" aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
          {avatarError && (
            <p className="text-sm font-bold text-[#c64d3d]" role="alert">
              {avatarError}
            </p>
          )}
          {avatarSaving && (
            <p className="text-center text-xs font-bold text-[#167970]">
              正在保存头像…
            </p>
          )}
        </DialogContent>
      </Dialog>

      <nav className="activity-nav" aria-label="选择练习模式">
        <button
          type="button"
          aria-pressed={activity === 'lessons'}
          onClick={() => {
            if (activity !== 'lessons') {
              resetLesson();
              setActivity('lessons');
            }
          }}
        >
          闯关练习
        </button>
        <button
          type="button"
          aria-pressed={activity === 'alphabet'}
          onClick={() => {
            if (activity !== 'alphabet') {
              resetLesson();
              setActivity('alphabet');
            }
          }}
        >
          a–z 字母游戏
        </button>
        <button
          type="button"
          aria-pressed={activity === 'words'}
          onClick={() => {
            if (activity !== 'words') {
              resetLesson();
              setActivity('words');
            }
          }}
        >
          英语常用词
        </button>
        <button
          type="button"
          aria-pressed={activity === 'dictation' || activity === 'rain'}
          onClick={() => {
            if (activity !== 'dictation') {
              resetLesson();
              setActivity('dictation');
            }
          }}
        >
          长 O 单词
        </button>
      </nav>
      {activity === 'alphabet' ? (
        <AlphabetRace key={player.id} suspended={avatarOpen} />
      ) : activity === 'words' ? (
        <CommonWords key={player.id} suspended={avatarOpen} />
      ) : activity === 'dictation' ? (
        <LongODictation
          key={player.id}
          suspended={avatarOpen}
          onOpenRain={() => setActivity('rain')}
        />
      ) : activity === 'rain' ? (
        <WordRainGame
          key={player.id}
          playerId={player.id}
          suspended={avatarOpen}
          onBack={() => setActivity('dictation')}
        />
      ) : (
        <div className="relative z-10 mx-auto w-full max-w-[1180px] px-5 py-6 sm:px-8 lg:py-8">
          <section className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">
                第 {lessonIndex + 1} 站 · {lesson.kicker}
              </p>
              <h1 className="mt-1 text-[clamp(1.6rem,3vw,2.25rem)] font-black tracking-[-0.035em] text-[#2d2925]">
                {lesson.title}
              </h1>
            </div>
            <div className="w-full max-w-[390px]">
              <Progress value={isFinished ? 100 : progress} className="gap-2">
                <ProgressLabel className="text-xs font-extrabold text-[#71675e]">
                  本站进度
                </ProgressLabel>
                <span className="ml-auto text-xs font-black text-[#433a31] tabular-nums">
                  {`${Math.min(step, lesson.targets.length)} / ${lesson.targets.length}`}
                </span>
              </Progress>
              <div
                className="route-dots"
                aria-label={`共 ${lessons.length} 站，目前在第 ${lessonIndex + 1} 站`}
              >
                {lessons.map((item, index) => {
                  const isComplete = player.completedLessons.includes(index);
                  const isUnlocked =
                    index <= Math.min(player.currentLesson, lessons.length - 1);
                  return (
                    <button
                      type="button"
                      key={item.kicker}
                      className={`route-dot ${isComplete ? 'is-complete' : ''} ${index === lessonIndex ? 'is-current' : ''}`}
                      disabled={!isUnlocked}
                      onClick={() => selectLesson(index)}
                      aria-label={`第 ${index + 1} 站：${item.title}${isComplete ? '，已完成' : isUnlocked ? '，可进入' : '，未解锁'}`}
                    >
                      {isComplete ? <Check className="size-3" /> : index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <div className="app-grid">
            <aside
              className="guide-card order-2 lg:order-1"
              aria-labelledby="guide-title"
            >
              <div className="mascot" aria-hidden="true">
                🦊
              </div>
              <p className="eyebrow mt-3">狐狸老师的小提示</p>
              <h2
                id="guide-title"
                className="mt-1 text-xl font-black text-[#332e29]"
              >
                {lesson.guideTitle}
              </h2>
              <ol className="mt-5 space-y-4 text-sm font-bold leading-6 text-[#62584f]">
                {lesson.guideSteps.map((guideStep, index) => (
                  <li className="guide-step" key={guideStep}>
                    <span>{index + 1}</span>
                    {guideStep}
                  </li>
                ))}
              </ol>
              <div className="mt-5 rounded-2xl bg-[#fff4cf] px-4 py-3 text-xs font-bold leading-5 text-[#745c22]">
                {lesson.tip}
              </div>
            </aside>

            <section
              className="practice-card order-1 lg:order-2"
              aria-label="字母输入练习"
            >
              {isFinished ? (
                <div className="finish-panel" aria-live="polite">
                  <div className="finish-badge" aria-hidden="true">
                    <Star className="size-10 fill-current" />
                  </div>
                  <p className="eyebrow text-[#a55419]">
                    {isLastLesson
                      ? `全部 ${lessons.length} 站完成`
                      : `第 ${lessonIndex + 1} 站完成`}
                  </p>
                  <h2 className="mt-2 text-4xl font-black tracking-[-0.04em] text-[#332e29] sm:text-5xl">
                    {isLastLesson ? '全部通关！' : '找到新路线了！'}
                  </h2>
                  <p className="mt-3 max-w-sm text-base font-bold leading-7 text-[#6f6359]">
                    {lesson.finishMessage}
                    {!isLastLesson &&
                      ` 下一站：${lessons[lessonIndex + 1].title}。`}
                  </p>
                  <div className="mt-6 flex gap-3">
                    <div className="result-pill">
                      <span>正确率</span>
                      <strong>{accuracy}%</strong>
                    </div>
                    <div className="result-pill">
                      <span>完成时间</span>
                      <strong>{formatTime(finalTimeMs)}</strong>
                    </div>
                    <div className="result-pill">
                      <span>本站排名</span>
                      <strong>
                        {rank ? `#${rank}` : saveState === 'saving' ? '…' : '—'}
                      </strong>
                    </div>
                  </div>
                  <p
                    className={`save-message ${saveState === 'error' ? 'is-error' : ''}`}
                  >
                    {saveState === 'saving'
                      ? '正在保存成绩…'
                      : saveState === 'saved'
                        ? isPersonalBest
                          ? '新纪录！成绩和进度已保存。'
                          : '成绩和进度已保存。'
                        : saveState === 'error'
                          ? '成绩暂时没有保存，请重试。'
                          : ''}
                  </p>
                  <div className="finish-actions">
                    <Button
                      size="lg"
                      onClick={goToNextLesson}
                      disabled={saveState === 'saving' || saveState === 'error'}
                      className="h-12 rounded-2xl bg-[#ec674c] px-6 text-base font-black text-white shadow-[0_5px_0_#b84230] hover:bg-[#df5c43] active:translate-y-1 active:shadow-none"
                    >
                      {isLastLesson ? (
                        <>
                          <RotateCcw className="size-5" />
                          从头再玩
                        </>
                      ) : (
                        <>
                          继续第 {lessonIndex + 2} 站
                          <ArrowRight className="size-5" />
                        </>
                      )}
                    </Button>
                    {!isLastLesson && (
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={resetLesson}
                        className="h-12 rounded-2xl border-[#d9cab8] bg-white px-5 text-sm font-black text-[#5b5148] hover:bg-[#fff8e8]"
                      >
                        <RotateCcw className="size-4" />
                        再练一次
                      </Button>
                    )}
                    {saveState === 'error' && (
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() =>
                          void recordResult(
                            finalTimeMs,
                            accuracy,
                            correctCount,
                            mistakes,
                          )
                        }
                        className="h-12 rounded-2xl border-[#df8a78] bg-white px-5 text-sm font-black text-[#b44836] hover:bg-[#fff1ec]"
                      >
                        再次保存
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="practice-heading">
                    <div>
                      <p className="eyebrow">轮到你啦</p>
                      <h2 className="mt-1 text-xl font-black text-[#332e29]">
                        {lesson.mode === 'key'
                          ? '请按下这个按键'
                          : '请完整输入这段英文'}
                      </h2>
                    </div>
                    <div className="finger-pill">
                      <Hand className="size-4" />
                      {inputHint}
                    </div>
                  </div>

                  <div
                    className={`target-zone ${feedback === 'correct' ? 'is-correct' : ''} ${feedback === 'wrong' ? 'is-wrong' : ''}`}
                    aria-live="assertive"
                  >
                    <span className="spark spark-one" aria-hidden="true">
                      ✦
                    </span>
                    <span className="spark spark-two" aria-hidden="true">
                      ✦
                    </span>
                    <span className="spark spark-three" aria-hidden="true">
                      ●
                    </span>
                    {lesson.mode === 'key' ? (
                      <div
                        className={`target-letter ${target === ' ' ? 'is-space' : ''}`}
                      >
                        {targetLabel}
                      </div>
                    ) : (
                      <div
                        className={`text-target ${target.length > 35 ? 'is-long' : ''}`}
                        aria-label={target}
                      >
                        {target.split('').map((character, index) => (
                          <span
                            key={`${character}-${index}`}
                            className={`${index < typedText.length ? 'is-typed' : ''} ${index === typedText.length ? 'is-current' : ''} ${character === ' ' ? 'is-space' : ''}`}
                          >
                            {character === ' ' ? '\u00A0' : character}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="feedback-line">
                      {feedback === 'correct' ? (
                        <span className="text-[#087d6f]">
                          <Check className="size-5" /> 太棒了！
                        </span>
                      ) : feedback === 'wrong' ? (
                        <span className="text-[#c64d3d]">
                          再试一次，找
                          {activeCharacter === ' '
                            ? '空格键'
                            : ` ${activeCharacter}`}
                        </span>
                      ) : (
                        <span>
                          {lesson.mode === 'key'
                            ? '轻轻按一下键盘'
                            : `已输入 ${typedText.length} / ${target.length} 个字符`}
                        </span>
                      )}
                    </div>
                  </div>

                  <MacKeyboard
                    target={activeCharacter}
                    pressed={pressedKey}
                    canDelete={lesson.mode === 'text'}
                    onInput={handleInput}
                    onDelete={handleBackspace}
                  />
                  <p className="keyboard-caption">
                    {lesson.mode === 'key'
                      ? '看屏幕 · 不用低头找键盘'
                      : '按错了可以使用右上角 delete ⌫ · 完成后自动进入下一题'}
                  </p>
                </>
              )}
            </section>

            <aside className="score-card order-3" aria-labelledby="score-title">
              <div className="flex items-center justify-between">
                <div>
                  <p className="eyebrow">我的收获</p>
                  <h2
                    id="score-title"
                    className="mt-1 text-xl font-black text-[#332e29]"
                  >
                    星星背包
                  </h2>
                </div>
                <div className="mini-sparkle" aria-hidden="true">
                  <Sparkles className="size-5" />
                </div>
              </div>

              <div className="star-count">
                <Star className="size-8 fill-[#ffc94b] text-[#e8a51f]" />
                <strong>{currentStars}</strong>
                <span>/ {lesson.targets.length}</span>
              </div>
              <p className="mt-3 text-center text-xs font-extrabold text-[#978a7c]">
                累计获得 {totalStars} 颗星
              </p>

              {lesson.mode === 'text' && (
                <>
                  <div className="score-divider" />

                  <div className="timer-row" aria-live="off">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-[#665c52]">
                      <Clock3 className="size-5 text-[#168b81]" />
                      本关用时
                    </div>
                    <strong>
                      {formatTime(isFinished ? finalTimeMs : elapsedMs)}
                    </strong>
                  </div>
                  <p className="mt-2 text-xs font-bold leading-5 text-[#9a8c7e]">
                    第一次按键后开始计时
                  </p>
                </>
              )}

              <div className="score-divider" />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#665c52]">
                  <Flame className="size-5 fill-[#f48a52] text-[#d95e38]" />
                  连续答对
                </div>
                <span className="text-2xl font-black text-[#332e29]">
                  {streak}
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-dashed border-[#cdc0ae] px-4 py-4">
                <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#978a7c]">
                  探险路线
                </p>
                <div className="mt-2 flex items-center gap-2 text-sm font-black text-[#4a423a]">
                  <span
                    className={`goal-check ${isLastLesson && isFinished ? 'is-done' : ''}`}
                  >
                    <Check className="size-3.5" />
                  </span>
                  已到第 {lessonIndex + 1} / {lessons.length} 站
                </div>
              </div>

              <div className="score-divider" />

              <div className="leaderboard-heading">
                <div>
                  <p className="eyebrow">又准又快</p>
                  <h3 className="mt-1 text-base font-black text-[#332e29]">
                    本站排行榜
                  </h3>
                </div>
                <Trophy className="size-5 text-[#d49a13]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[0.68rem] font-bold leading-4 text-[#978a7c]">
                先按正确率，再按用时排名
              </p>
              {leaderboardLoading ? (
                <p className="leaderboard-empty">正在读取排名…</p>
              ) : leaderboard.length === 0 ? (
                <p className="leaderboard-empty">
                  还没有成绩，等你来拿第一名！
                </p>
              ) : (
                <ol
                  className="leaderboard-list"
                  aria-label={`第 ${lessonIndex + 1} 站排行榜`}
                >
                  {leaderboard.slice(0, 5).map((entry) => (
                    <li
                      key={`${entry.rank}-${entry.username}`}
                      className={entry.isCurrentUser ? 'is-me' : ''}
                    >
                      <span className="rank-badge">
                        {entry.rank <= 3 ? (
                          <Medal className="size-3.5" />
                        ) : (
                          entry.rank
                        )}
                      </span>
                      <span className="leader-name" translate="no">
                        <span aria-hidden="true">{entry.avatar}</span>
                        {entry.username}
                      </span>
                      <span className="leader-score">
                        {entry.accuracy}% · {formatTime(entry.elapsedMs)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </aside>
          </div>
        </div>
      )}
    </main>
  );
}

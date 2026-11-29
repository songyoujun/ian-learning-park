export type PracticeWord = { word: string; meaning: string };
export type WordUnit = { id: string; title: string; words: PracticeWord[] };
export type WordGrade = {
  id: string;
  label: string;
  english: string;
  description: string;
  units: WordUnit[];
};

function unit(id: string, title: string, entries: string): WordUnit {
  return {
    id,
    title,
    words: entries
      .split('\n')
      .filter(Boolean)
      .map((entry) => {
        const [word, meaning] = entry.split('|');
        return { word, meaning };
      }),
  };
}

// An original, curated practice sequence, not a nationwide prescribed word list.
// Keep unit IDs stable: saved progress refers to these IDs.
export const WORD_GRADES: WordGrade[] = [
  {
    id: 'k',
    label: '幼儿园',
    english: 'Kindergarten',
    description: '从短词开始，认识身边的人、物品和简单动作。',
    units: [
      unit(
        'k-reading',
        '最初的小词',
        `a|一个（用于辅音音素前）
I|我
the|这／那（特指）
is|是（用于单数）
it|它
am|是（与 I 连用）
at|在（某处／某时）
in|在……里面
on|在……上面
to|向；到`,
      ),
      unit(
        'k-people',
        '我和家人',
        `me|我（宾格）
my|我的
you|你；你们
we|我们
he|他
she|她
mom|妈妈
dad|爸爸
baby|婴儿
friend|朋友`,
      ),
      unit(
        'k-actions',
        '动起来',
        `go|去
see|看见
look|看
come|来
play|玩
run|跑
jump|跳
eat|吃
sit|坐
get|得到；拿到`,
      ),
      unit(
        'k-things',
        '身边的事物',
        `cat|猫
dog|狗
bird|鸟
fish|鱼
sun|太阳
moon|月亮
tree|树
book|书
ball|球
toy|玩具`,
      ),
      unit(
        'k-colors',
        '颜色和大小',
        `red|红色
blue|蓝色
yellow|黄色
green|绿色
black|黑色
white|白色
big|大的
little|小的
one|一
two|二`,
      ),
      unit(
        'k-everyday',
        '天天会用到',
        `yes|是；好的
no|不；没有
up|向上
down|向下
here|这里
there|那里
and|和；而且
can|能；会
like|喜欢；像
said|说（say 的过去式）`,
      ),
    ],
  },
  {
    id: 'g1',
    label: '一年级',
    english: 'Grade 1',
    description: '积累阅读常见词，练习学校生活、数字和感受。',
    units: [
      unit(
        'g1-reading',
        '阅读好帮手',
        `of|……的
was|是（am／is 的过去式）
are|是（用于 you 或复数）
with|和……一起
for|为了；给
this|这个
that|那个
have|有
has|有（have 的第三人称单数）
not|不`,
      ),
      unit(
        'g1-people',
        '说说你和我',
        `they|他们；她们；它们
them|他们／她们／它们（宾格）
your|你的；你们的
our|我们的
their|他们的；她们的；它们的
his|他的
her|她的；她（宾格）
who|谁
what|什么
where|在哪里`,
      ),
      unit(
        'g1-day',
        '我的一天',
        `every|每一个
day|一天；白天
morning|早晨
night|夜晚
today|今天
school|学校
home|家
lunch|午餐
water|水
food|食物`,
      ),
      unit(
        'g1-actions',
        '学习和表达',
        `make|制作
help|帮助
give|给
take|拿；带走
find|找到
read|读
write|写
say|说
ask|问
want|想要`,
      ),
      unit(
        'g1-numbers',
        '数字排排队',
        `three|三
four|四
five|五
six|六
seven|七
eight|八
nine|九
ten|十
first|第一
last|最后的`,
      ),
      unit(
        'g1-feelings',
        '感受和描述',
        `good|好的
happy|开心的
sad|难过的
funny|有趣的；好笑的
kind|友善的
nice|令人愉快的
warm|温暖的
cold|寒冷的
hot|热的
new|新的`,
      ),
    ],
  },
  {
    id: 'g2',
    label: '二年级',
    english: 'Grade 2',
    description: '认识一周七天，练习方位、动作与常见连接词。',
    units: [
      unit(
        'g2-connect',
        '把意思连起来',
        `because|因为
before|在……之前
after|在……之后
when|什么时候；当……时
then|然后
again|再一次
about|关于；大约
from|从；来自
into|进入……里面
over|在……上方；越过`,
      ),
      unit(
        'g2-places',
        '在哪里呢',
        `under|在……下面
above|在……上方
near|在……附近
far|远的
between|在……之间
around|在……周围
left|左边
right|右边；正确的
back|后面；返回
front|前面`,
      ),
      unit(
        'g2-actions',
        '每天的行动',
        `bring|带来
carry|搬；携带
keep|保留；保持
leave|离开；留下
start|开始
stop|停止
try|尝试
work|工作
walk|走路
talk|交谈`,
      ),
      unit(
        'g2-learning',
        '认真学一学',
        `know|知道
think|想；认为
learn|学习
tell|告诉
answer|回答；答案
question|问题
listen|听
follow|跟随；遵循
watch|观看
remember|记住`,
      ),
      unit(
        'g2-opposites',
        '相反的意思',
        `small|小的
large|大的
long|长的
short|短的；矮的
fast|快的
slow|慢的
clean|干净的
dirty|脏的
old|年老的；旧的
young|年轻的`,
      ),
      unit(
        'g2-week',
        '星期和时间',
        `week|星期；一周
month|月；月份
year|年
Monday|星期一
Tuesday|星期二
Wednesday|星期三
Thursday|星期四
Friday|星期五
Saturday|星期六
Sunday|星期日`,
      ),
    ],
  },
  {
    id: 'g3',
    label: '三年级',
    english: 'Grade 3',
    description: '学习月份、季节和自然词汇，逐渐挑战长一点的词。',
    units: [
      unit(
        'g3-calendar-a',
        '月份和四季 · 上',
        `January|一月
February|二月
March|三月
April|四月
May|五月
June|六月
spring|春天
summer|夏天
fall|秋天（美式常用）；落下
winter|冬天`,
      ),
      unit(
        'g3-calendar-b',
        '月份和四季 · 下',
        `July|七月
August|八月
September|九月
October|十月
November|十一月
December|十二月
season|季节
calendar|日历
date|日期
holiday|节日；假日`,
      ),
      unit(
        'g3-books',
        '走进一本书',
        `story|故事
sentence|句子
paragraph|段落
word|单词
letter|字母；信
page|页
chapter|章
title|标题
author|作者
library|图书馆`,
      ),
      unit(
        'g3-nature',
        '大自然探索',
        `plant|植物
animal|动物
flower|花
forest|森林
river|河流
mountain|山
ocean|海洋
earth|地球；泥土
weather|天气
rain|雨`,
      ),
      unit(
        'g3-actions',
        '试试新行动',
        `choose|选择
change|改变
build|建造
grow|生长
draw|画
share|分享
move|移动
travel|旅行
open|打开
close|关闭`,
      ),
      unit(
        'g3-describe',
        '描述更清楚',
        `easy|容易的
difficult|困难的
different|不同的
same|相同的
strong|强壮的
weak|虚弱的
light|明亮的；轻的
dark|黑暗的
early|早的
late|晚的；迟到的`,
      ),
    ],
  },
  {
    id: 'g4',
    label: '四年级',
    english: 'Grade 4',
    description: '从日常用词走向阅读、科学、数学和地理常见词。',
    units: [
      unit(
        'g4-thinking',
        '思考与说明',
        `compare|比较
describe|描述
explain|解释
include|包括
decide|决定
believe|相信
understand|理解
suppose|假设；认为
consider|考虑
notice|注意到`,
      ),
      unit(
        'g4-reading',
        '阅读小侦探',
        `main|主要的
idea|想法；观点
detail|细节
example|例子
fact|事实
opinion|看法；意见
reason|原因；理由
meaning|意思
subject|主题；学科
text|文本；正文`,
      ),
      unit(
        'g4-science',
        '科学发现',
        `energy|能量
force|力
motion|运动
matter|物质；事情
solid|固体；固体的
liquid|液体
gas|气体
heat|热；热量
sound|声音
magnet|磁铁`,
      ),
      unit(
        'g4-world',
        '看地图学词',
        `city|城市
state|州；状态
country|国家
world|世界
north|北方
south|南方
east|东方
west|西方
map|地图
island|岛屿`,
      ),
      unit(
        'g4-math',
        '数学课堂',
        `number|数；数字
value|值；价值
total|总数；总共的
equal|相等的
half|一半
quarter|四分之一
fraction|分数
measure|测量
length|长度
area|面积；地区`,
      ),
      unit(
        'g4-connect',
        '连接更多意思',
        `although|虽然
however|然而
also|也
until|直到……为止
while|当……时；而
during|在……期间
through|穿过；通过
without|没有
against|反对；靠着
toward|朝向`,
      ),
    ],
  },
  {
    id: 'g5',
    label: '五年级',
    english: 'Grade 5',
    description: '练习跨学科常见词，用更准确的词汇理解和表达。',
    units: [
      unit(
        'g5-reading',
        '深入阅读',
        `analyze|分析
evaluate|评价；评估
predict|预测
infer|推断
conclude|得出结论
identify|识别；确认
summarize|概括；总结
support|支持
evidence|证据
context|上下文；背景`,
      ),
      unit(
        'g5-actions',
        '探索与创造',
        `organize|组织；整理
develop|发展；开发
create|创造
improve|改进
discuss|讨论
examine|仔细检查
solve|解决
explore|探索
observe|观察
discover|发现`,
      ),
      unit(
        'g5-environment',
        '我们的环境',
        `climate|气候
habitat|栖息地
species|物种
population|人口；种群数量
resource|资源
environment|环境
pollution|污染
temperature|温度
surface|表面
system|系统`,
      ),
      unit(
        'g5-community',
        '社会与文化',
        `culture|文化
history|历史
government|政府
citizen|公民
community|社区
freedom|自由
respect|尊重
responsibility|责任
tradition|传统
opportunity|机会`,
      ),
      unit(
        'g5-math-science',
        '数学与实验',
        `product|乘积；产品
factor|因数；因素
decimal|小数
percent|百分比
average|平均数；平均的
volume|体积；音量
distance|距离
balance|平衡
experiment|实验
material|材料`,
      ),
      unit(
        'g5-precise',
        '表达更准确',
        `common|常见的；共同的
possible|可能的
certain|确定的；某个
similar|相似的
general|一般的；总体的
specific|具体的；特定的
accurate|准确的
complex|复杂的
necessary|必要的
important|重要的`,
      ),
    ],
  },
];

export const WORD_UNITS = WORD_GRADES.flatMap((grade) => grade.units);
export function findWordUnit(id: unknown) {
  return WORD_UNITS.find((item) => item.id === id);
}

export type WordRound = {
  index: number;
  typed: string;
  mistakes: number;
  feedback: 'idle' | 'correct' | 'mistake';
};
export const newWordRound = (): WordRound => ({
  index: 0,
  typed: '',
  mistakes: 0,
  feedback: 'idle',
});

export function updateWordInput(
  round: WordRound,
  value: string,
  words: PracticeWord[],
): WordRound {
  const target = words[round.index]?.word;
  if (!target || value === round.typed) return round;
  if (value.length < round.typed.length && round.typed.startsWith(value)) {
    return { ...round, typed: value, feedback: 'idle' };
  }
  // Accept one typed character at a time; pasted/autofilled words cannot complete a round.
  if (value.length !== round.typed.length + 1 || !value.startsWith(round.typed))
    return round;
  if (value === target.slice(0, value.length)) {
    // Complete the word in the same input event, including the final word in a group.
    if (value === target) {
      return { ...round, index: round.index + 1, typed: '', feedback: 'idle' };
    }
    return { ...round, typed: value, feedback: 'correct' };
  }
  return { ...round, mistakes: round.mistakes + 1, feedback: 'mistake' };
}

export function wordAccuracy(unit: WordUnit, mistakes: number) {
  const characters = unit.words.reduce(
    (sum, entry) => sum + entry.word.length,
    0,
  );
  return Math.round((characters / (characters + mistakes)) * 100);
}

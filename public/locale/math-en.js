import { lessons } from '../kangaroo/lessons.js';
import { examples } from '../kangaroo/examples.js';

export const phrases = Object.create(null);

// Each lesson keeps its hint and explanation together, in question order.
const lessonText = {
  count: [
    'Fix one choice and list every match.',
    'Pick one item first. List everything that can go with it. Start a new row for the next item. Cross out any pair that breaks a rule.',
    [
      [
        'Put on the red hat first. Count each scarf you could wear with it.',
        'The red hat goes with 3 scarves and the blue hat goes with 3 more. The two lists share no outfit. That makes 3 + 3 = 6 outfits.',
      ],
      [
        'Put 7 in the tens place. Which two cards are left for the ones place?',
        'With 7 first, only 2 or 4 can go last. The new row is 72 and 74. Neither number appeared in the rows starting with 2 or 4.',
      ],
      [
        'Check every pair with A. Then check the new pairs that start with B. Which two colors are still left to pair?',
        'A gives AB, AC and AD. B gives two new pairs, BC and BD. C can still pair with D, so CD is missing. BA is the same pair as AB.',
      ],
      [
        'Count all the pairs first. How many break the rule?',
        'Each of the 3 breads goes with 2 fillings, giving 6 pairs. Only sesame with honey is ruled out, leaving 5 snacks.',
      ],
    ],
    "List the bee's possible routes, keeping its starting flower and the rule about neighboring visits in mind.",
  ],
  draw: [
    'Use dots, lines and boxes to show how things fit together.',
    'Sketch the things in the story. Label the parts you know and put a question mark on the part you need. Which line or group can help?',
    [
      [
        'Mark off the first 6 m on a line that is 15 m long.',
        'The whole rope is the left piece plus the right piece. The right piece is 15 − 6 = 9 m long.',
      ],
      [
        "Draw two lines starting at the same point. Make Red Team's line 3 longer.",
        'Blue has 8 pinecones. Red has 8 + 3 = 11. Together they have 8 + 11 = 19 pinecones.',
      ],
      [
        'Cover the extra 4 m on the longer part. The two parts left are the same length.',
        'Take away 4 m and there are 16 m to split equally. Each short part is 8 m, so the two original lengths were 8 m and 12 m.',
      ],
      [
        'Draw three equal lengths, followed by one short piece marked 2 cm.',
        'Set aside the leftover 2 cm. That leaves 21 cm for the three equal pieces, so each is 21 ÷ 3 = 7 cm long.',
      ],
    ],
  ],
  table: [
    'Put one kind of information in each row or column.',
    'Label the rows and columns before filling in the cells. For a question about a day, follow its row. For a question about a kind of item, follow its column.',
    [
      [
        'Cover the swallows column so you can see just the sparrows.',
        'The sparrows column shows 3 on Monday and 4 on Tuesday. That makes 7 sparrows.',
      ],
      [
        "Find Wednesday's row. Take the science books away from the total.",
        'On Wednesday, 9 books went out and 4 were science books. The other 9 − 4 = 5 were storybooks.',
      ],
      [
        'Compare the two numbers in one row at a time.',
        'Monday has 2 and 5, Tuesday has 4 and 4, and Wednesday has 5 and 2. Only Tuesday has two equal counts.',
      ],
      [
        'Add the three numbers that are already in the table.',
        'The three filled cells show 2, 4 and 3 flowers. That makes 9. The missing cell holds 12 − 9 = 3 flowers.',
      ],
    ],
  ],
  patterns: [
    'Circle the small part that repeats.',
    'Circle one whole group. Skip the complete groups, then start at the beginning of the pattern to count the leftovers.',
    [
      [
        'Circle the first three flags. Does the same little group appear next?',
        'There are 3 flags in each group. The first 12 make 4 whole groups. Flag 13 is a circle again, and flag 14 is a triangle.',
      ],
      [
        'Count the BOOMs in four beats. Then look at the last two beats.',
        'The first 16 beats make 4 groups, each with 2 BOOMs. That gives 8. The last two beats are BOOM, tap, so there are 9 BOOMs in all.',
      ],
      [
        'Find the biggest multiple of 3 you can reach without passing 20.',
        'The first 18 stones make 6 groups with 12 yellow stones. Stone 19 is blue and stone 20 is yellow. There are 13 yellow stones.',
      ],
      [
        'Skip six whole groups of four stops.',
        'The first 24 stops make six full rounds. Stops 25, 26 and 27 are mountain, river and forest. Stop 27 is forest.',
      ],
    ],
    'Look for places where two repeating color patterns match the clues at the same time.',
  ],
  simpler: [
    'Try two or three first, then use what you notice.',
    'Use fewer objects but keep the same rules. Look at what changes when you add just one object. Use that change to solve the bigger problem.',
    [
      [
        'Try two posts, then add one. How many new ropes does each new post need?',
        'The first post needs no rope. Each of the next 5 needs one rope to reach the previous post, so you need 5 ropes.',
      ],
      [
        'Build one square, then add another. One side of the new square is already there.',
        'The first square needs 4 sticks. Each of the next four needs 3 more. That makes 4 + 4 × 3 = 16 sticks.',
      ],
      [
        'Start with one person. Each new arrival high-fives everyone already there.',
        'The second person adds 1 high-five. The next arrivals add 2, then 3, then 4. That makes 1 + 2 + 3 + 4 = 10 high-fives.',
      ],
      [
        'One table seats 4. When you attach another, one old chair loses its place and the new table adds three outer edges.',
        'Each new table adds 2 places for chairs. After the first table, five more are added: 4 + 5 × 2 = 14 chairs.',
      ],
    ],
  ],
  guess: [
    'Try an answer and see how far off it is.',
    "Pick a number that's easy to test. Try it in each clue. Is the answer too big or too small? Use what you learn to change your guess.",
    [
      [
        'Imagine all four coins are worth 2 cents. Now swap one for a 5-cent coin.',
        'Four 2-cent coins are worth 8 cents. Each swap adds 3 cents. You need 6 more cents, so swap twice. There are two 5-cent coins.',
      ],
      [
        'Try 6 beads in the small box. That would put 11 in the big box. Is the total right?',
        '6 and 11 make 17, which is 2 too few. Add 1 to each box. Now 7 and 12 are still 5 apart and add up to 19.',
      ],
      [
        'Imagine all 7 are bicycles. That gives 14 wheels.',
        'Changing a bicycle to a tricycle adds one wheel. You need 4 extra wheels, so there are 4 tricycles and 3 bicycles.',
      ],
      [
        'Pretend all five tickets cost 4 coins. How much should you take away?',
        'Five tickets at 4 coins would cost 20. To lower the total by 1, change just one ticket to a 3-coin ticket.',
      ],
    ],
  ],
  act: [
    'Set up the start, then make one move at a time.',
    'Use paper pieces, counters or your finger to act out the story. After each move, note the new positions. Start your next move from there.',
    [
      [
        'After the first swap the order is Dog, Cat, Rabbit. Look at the two cards now on the right.',
        'Swap the two on the right in Dog, Cat, Rabbit. Now the order is Dog, Rabbit, Cat. Rabbit is in the middle.',
      ],
      [
        'Move your finger around the circle. Who has the ball after four passes?',
        'After 4 passes the ball is back with He. The next two passes go to Yu and then Le. Le has it after 6 passes.',
      ],
      [
        'A counter flipped twice goes back to its starting color.',
        'After the first move the counters show black, black, white. After the second they show black, white, black. Two are black.',
      ],
      [
        'Start at 2 and say the number you land on after each move.',
        'In round one, go from 2 to 5 and back to 4. In round two, go from 4 to 7 and back to 6.',
      ],
    ],
  ],
  reverse: [
    'Start at the last number and work back.',
    'Say what happened last. Undo that move with its opposite. When you reach the start, replay the story forward to check.',
    [
      [
        'Take back the 3 pinecones from the box. Now you are holding half the starting amount.',
        '5 + 3 = 8. After giving away half, Kip still had 8. The starting amount was two groups of 8, or 16 pinecones.',
      ],
      [
        'Put the beads from the three bags back together.',
        'Before sharing, there were 3 × 6 = 18 beads. Four were added later, so the box started with 18 − 4 = 14 beads.',
      ],
      [
        'Work out how many were in the red bag first. Half of that number gives the blue bag.',
        'Red started with 11 + 3 = 14. Blue had 14 ÷ 2 = 7. Together they started with 21 marbles.',
      ],
      [
        'Start at 22 and undo the subtraction of 5.',
        '22 + 5 = 27. Then 27 ÷ 3 = 9. Check going forward: 9 × 3 − 5 = 22.',
      ],
    ],
    'Work back from the amount left after half was taken several times to find the starting amount.',
  ],
  logic: [
    'Start with the clue that leaves just one choice.',
    'Look for a clue with only one possible answer. Put it in place, then cross that choice off the other lists. Keep using the clues that are left.',
    [
      [
        'Put Dou in cabin 2 first. Which cabin can Li still take?',
        'Dou has cabin 2. Li cannot take cabin 1, so Li must take cabin 3. That leaves cabin 1 for Miao.',
      ],
      [
        'Fill the first and last places before you look at the two in the middle.',
        'Places 2 and 3 are open. Fox comes first in the pair and Rabbit is right behind, so Rabbit is third.',
      ],
      [
        'Which person already has two choices crossed out?',
        'Tao can only have the moon. Le cannot have the star and Tao has the moon. That leaves the cloud for Le.',
      ],
      [
        'Save the last place for Grey. Keep White and Yellow together as a pair.',
        'In the first three spots, Yellow has to follow White immediately and Black has to come after White. The order must be White, Yellow, Black, Grey.',
      ],
    ],
    "Use each person's favorite fruits and the one-of-each rule to work out who gets which fruit.",
  ],
  missing: [
    'Use the same number for the same symbol.',
    'Separate the known numbers from the matching symbols. Take away the part you know, share what is left equally, then fill in the numbers to check.',
    [
      [
        'Find the total value of the two stars first.',
        '18 − 4 = 14. Two equal stars share that 14 equally, so each star is worth 7.',
      ],
      [
        'Start with the equation that only has leaves.',
        'Two leaves are worth 8, so one leaf is worth 4. A flower plus 4 is 11, so the flower is worth 7.',
      ],
      [
        'Compare the two rows. What did the second row lose?',
        'With one fewer moon, the total drops by 5. A moon is worth 5. In the second row, two moons make 10, so the star is worth 15 − 10 = 5.',
      ],
      [
        'Picture the square as one circle plus 4.',
        'Replace the square with a circle and 4. Now three circles plus 4 make 22. The three circles make 18, so one is worth 6.',
      ],
    ],
  ],
  calendar: [
    'Skip whole weeks and pause at the next full hour.',
    'For days of the week, skip whole weeks and count the days left. Tomorrow is one day from today. For clock problems, stop at the next full hour first.',
    [
      [
        'Jump forward 7 days, then move two more days.',
        "After 7 days it's Friday again. Two more days take you to Sunday.",
      ],
      [
        'The 1st is already the first Tuesday. Add 7 each time from there.',
        'The first three Tuesdays fall on the 1st, the 8th and the 15th.',
      ],
      [
        'How many minutes does it take to reach 11:00?',
        'From 10:48, 12 minutes takes you to 11:00. There are 37 − 12 = 25 minutes left. The film ends at 11:25.',
      ],
      [
        'Label each date starting with April 29. The day after April 30 is May 1.',
        'April 29 is Tuesday, April 30 is Wednesday, May 1 is Thursday and May 2 is Friday.',
      ],
    ],
  ],
  measure: [
    'Mark the start and count the spaces to the end.',
    'Ruler marks and clock times show positions. To find a length or a time gap, mark the start and end, then count the spaces between them. When you pass an hour, pause there.',
    [
      [
        'Move your finger from 3 to 4. That is the first space.',
        'It takes 6 jumps to get from 3 to 9. The length is 9 − 3 = 6 cm. Each end number tells you a position.',
      ],
      [
        'Go from 9:45 to 10:00 first, then go from 10:00 to 10:12.',
        'From 9:45 to 10:00 takes 15 minutes. Add 12 more minutes for a total of 27 minutes.',
      ],
      [
        'If you just add both lengths, how often do you count the part where the ribbons overlap?',
        '8 + 7 = 15 cm, but this counts the same 3 cm twice. Take off the extra 3 cm and the ribbons reach 12 cm.',
      ],
      [
        'How many 12-minute gaps are there between the first and third buses?',
        'The buses leave at 8:50, 9:02 and 9:14. Three buses have two gaps between them, or 24 minutes.',
      ],
    ],
    'Use the marks still visible on a ruler to measure the distance between two points.',
  ],
  shapes: [
    'Count the squares inside and trace the edges outside.',
    'To tile a floor, count the squares inside. To fence a garden, count the edges around the outside. Edges where two tiles touch are hidden inside.',
    [
      [
        'Count only the squares marked with green dots. Try one row at a time.',
        'There are 3 green tiles in the top row, 2 in the middle and 1 at the bottom. The area is 3 + 2 + 1 = 6 square units.',
      ],
      [
        'Count all the edges of the three tiles. Each time two tiles touch, two edges are hidden.',
        'The three tiles have 12 edges in all. Each of the two joins hides 2 edges. That leaves 12 − 4 = 8 outside edges, so the perimeter is 8 m.',
      ],
      [
        "Find the old rectangle's perimeter. When the corner tile goes, what replaces its two outside edges?",
        'The old perimeter was 3 + 2 + 3 + 2 = 10. Two outside edges disappear and two new ones are exposed, so the perimeter is still 10.',
      ],
      [
        'Count the outside edges of a 1 × 4 rectangle, then those of a 2 × 2 square.',
        'The long rectangle has a perimeter of 4 + 1 + 4 + 1 = 10 m. The square has four 2 m sides, giving 8 m. Its boundary is 2 m shorter.',
      ],
    ],
    'Compare the areas covered by different flat shapes.',
  ],
  turns: [
    'Find the center or fold line and follow one mark.',
    'For a turn, find the center and watch one mark move around it. For a reflection, count squares outward from the fold line. A star two squares to the left appears two squares to the right.',
    [
      [
        'Imagine the minute hand of a clock moving from 12 to 3.',
        "Clockwise means the way a clock's hands move. A quarter turn takes the arrow from 12 to 3, so it points right.",
      ],
      [
        'The columns next to the mirror line match. What happens if you take one more step away on each side?',
        'Column 2 matches column 3, and column 1 matches column 4. The star stays in the top row and lands in column 4.',
      ],
      [
        "Do one turn at a time. The first goes from 9 o'clock to 12 o'clock.",
        'A clockwise quarter turn takes left to up. A half turn from up points down.',
      ],
      [
        'Cell 3 is in the center. How far is cell 2 from it?',
        'Cell 2 is one cell left of the center. The matching cell is one cell right of the center: cell 4.',
      ],
    ],
    'Imagine closing a book cover with holes and see which pictures line up with the holes.',
  ],
  blocks: [
    'Count one layer at a time, including hidden cubes.',
    "First check which way you're looking. On a top view, each number tells how high one stack is. Add the stacks, or count one layer at a time from the bottom.",
    [
      [
        'All four spots have a bottom cube. How many spots have a stack at least two cubes high?',
        "The bottom has 4 cubes, the second layer has 2 and the third has 1. That's 7 in all. Adding by stack also gives 3 + 1 + 2 + 1 = 7.",
      ],
      [
        'Which spots actually have a top cube to remove? Count the nonempty spots.',
        'The stacks start with 2 + 1 + 3 + 1 + 2 = 9 cubes. Removing one from each of the 5 stacks leaves 4 cubes.',
      ],
      [
        'From the front, two stacks in the same column line up. Circle the larger height in each column.',
        'On the left choose 2 over 1. In the middle choose 3 over 1. On the right choose 4 over 2. The heights are 2, 3 and 4.',
      ],
      [
        'Write down how many more cubes each stack needs to reach 3.',
        'The four stacks need 2, 0, 1 and 2 cubes. That makes 5. You can also subtract the 7 cubes already there from the target of 12.',
      ],
    ],
    'Study a building made of equal-sized blocks and count its cubes layer by layer.',
  ],
  paths: [
    'Write the number of ways at each crossing.',
    'If you can only move right or up, each crossing can be reached from the left or from below. Add the two counts. Write 1 at Start and 0 at a closed crossing.',
    [
      [
        'You must move up once. Which step could be the step up?',
        'Every route has two right moves and one up move. You can go up on step 1, 2 or 3. That makes 3 routes.',
      ],
      [
        'There is just one way along each outer starting edge. Which two directions can you come from to reach the middle?',
        'The middle has 1 + 1 = 2 routes. There are 3 routes to each of the crossings just left of and below Camp. That makes 3 + 3 = 6 routes to Camp.',
      ],
      [
        'Write 0 at the middle crossing. Try traveling along the outside edges.',
        'You cannot cross the middle. Go all the way right then up, or all the way up then right. Those are the 2 remaining routes.',
      ],
      [
        'Write 1, 1, 1, 1 along the bottom row of crossings. Can you fill the next row?',
        'Reading left to right, the bottom row is 1, 1, 1, 1. The next is 1, 2, 3, 4. The top is 1, 3, 6, 10. There are 10 routes to the finish.',
      ],
    ],
    'Follow the rules for moving forward to find which stops a route can reach.',
  ],
};

// Diagram rows use the same cell breaks as the worked example so cells can
// be translated individually after the game lays them out.
const exampleText = {
  count: [
    'You have red, yellow and blue shirts, a pair of shorts and a pair of long pants. Choose one shirt and one pair of bottoms. How many outfits can you make?',
    [
      'Start with the red shirt',
      "Imagine you are wearing the red shirt. Try it with shorts, then with long pants. You've found both red-shirt outfits.",
      'Red shirt|Shorts|Long pants',
    ],
    [
      'Change shirts and keep the same order',
      'Try the yellow shirt with shorts, then with long pants. Do the same with the blue shirt. Each shirt gets its own row.',
      'Red shirt|Shorts|Long pants',
      'Yellow shirt|Shorts|Long pants',
      'Blue shirt|Shorts|Long pants',
    ],
    [
      'Check for repeats and gaps',
      "All three shirts are in the table, and both kinds of bottoms are in every row. Each outfit has just one place. That's 2 + 2 + 2 = 6 outfits.",
      'Red shirt|Outfit 1 · shorts|Outfit 2 · long pants',
      'Yellow shirt|Outfit 3 · shorts|Outfit 4 · long pants',
      'Blue shirt|Outfit 5 · shorts|Outfit 6 · long pants',
    ],
  ],
  draw: [
    'A squirrel walks from a cabin past a well to a tree. The whole walk is 12 m. The cabin is 5 m from the well. How far is the tree from the well?',
    [
      'Draw a dot for each place',
      'Put three dots in the same order as the places in the story. A quick drawing is enough. Which place is in the middle?',
      '● Cabin ── ● Well ── ● Tree',
    ],
    [
      'Label each length where it belongs',
      'Write 5 m on the first part. The 12 m is for the whole walk, both parts together. Put a question mark on the second part.',
      'Cabin ── 5 m ── Well ── ? ── Tree',
      'Whole walk: 12 m',
    ],
    [
      'Subtract the part you know',
      '12 minus 5 is 7. From the well to the tree is 7 m. Check by joining the parts again: 5 plus 7 takes you back to 12.',
      '5 m|7 m',
      'Whole walk: 12 m',
    ],
  ],
  table: [
    'A shop sells red and blue paper boats. On Monday it sold 2 red and 3 blue. On Tuesday it sold 4 red and 1 blue. How many red boats did it sell over both days?',
    [
      'Choose labels for the rows and columns',
      'Use one row for each day and one column for each color. Then you can find a number by looking for its day and color.',
      'Day|Red boats|Blue boats',
      'Monday|?|?',
      'Tuesday|?|?',
    ],
    [
      'Fill one day at a time',
      "Put Monday's 2 and 3 in the first row. Put Tuesday's 4 and 1 in the second. Each number has its own cell.",
      'Day|Red boats|Blue boats',
      'Monday|2|3',
      'Tuesday|4|1',
    ],
    [
      'Follow the column named in the question',
      'The question asks about red boats, so read down the red column. Over the two days, the shop sold 2 + 4 = 6 red boats.',
      'Red boats|Monday: 2|Tuesday: 4',
      'Total|6 boats',
    ],
  ],
  patterns: [
    'A string of lights repeats moon, star, sun. What will the 11th light show?',
    [
      'Circle one repeating group',
      'Name the first three lights. The next three are in the same order, so each group has three lights.',
      'Moon, star, sun|Moon, star, sun|Moon, star, sun',
    ],
    [
      'Skip the whole groups',
      'Three groups use 9 lights. The 10th light starts again with a moon.',
      'Lights 1–3|Lights 4–6|Lights 7–9',
    ],
    [
      'Count into the next group',
      "Move two spots past light 9. That's the second spot in the next group, so light 11 is a star.",
      '10th · moon|11th · star|12th · sun',
    ],
  ],
  simpler: [
    'Eight chairs stand in a straight row. Put one flag between each pair of neighboring chairs. How many flags do you need?',
    [
      'Try a smaller row',
      'Start with just two chairs. There is one gap between them, so you need one flag.',
      'Chair ⚑ Chair',
    ],
    [
      'Add one and watch what changes',
      'A third chair adds just one gap. Each new chair needs only one new flag.',
      '2 chairs|1 flag',
      '3 chairs|2 flags',
      '4 chairs|3 flags',
    ],
    [
      'Use your discovery on the full row',
      "There's no flag before the first chair. Each of the 7 chairs after it makes one new gap, so you need 7 flags.",
      '8 chairs|7 gaps|7 flags',
    ],
  ],
  guess: [
    'There are 4 animals in a yard. Each is a chicken or a rabbit. Together they have 12 legs. How many are rabbits?',
    [
      'Make an easy first guess',
      'Imagine all four are chickens. They would have only 8 legs, which is 4 fewer than we need.',
      'Chicken, chicken, chicken, chicken|8 legs',
    ],
    [
      'Swap just one animal',
      'Swap one chicken for a rabbit. You still have 4 animals, but now you have 2 more legs. One swap gives 10 legs, still 2 short.',
      'Rabbit, chicken, chicken, chicken|10 legs',
    ],
    [
      'Check both clues',
      'Swap one more chicken for a rabbit. Now there are 12 legs. Two rabbits and two chickens make 4 animals, so both clues fit.',
      'Rabbit, rabbit, chicken, chicken|4 + 4 + 2 + 2 = 12',
    ],
  ],
  act: [
    'Three cards sit in order A, B, C. Each turn, move the card on the far left to the far right. Which card is on the far left after two turns?',
    [
      'Make your own cards',
      'Write the letters on three scraps of paper. Put them in the starting order. No card has moved yet.',
      'Start|A|B|C',
    ],
    [
      'Make just one move',
      'Pick up A on the left and put it to the right of C. Pause and look at the new row after this first turn.',
      'Turn 1|B|C|A',
    ],
    [
      'Repeat from the new positions',
      'B is now on the far left. Move it to the far right. C is left at the front.',
      'Turn 2|C|A|B',
    ],
  ],
  reverse: [
    'A box starts with some beads. Add 4 beads, then split them all into two equal piles. Each pile has 7 beads. How many beads were in the box at first?',
    [
      'Picture the ending',
      'The story ends with 7 beads in each pile. Imagine two little piles on the table, each with 7 beads.',
      'First pile: 7|Second pile: 7',
    ],
    [
      'Undo the last move',
      'To undo the split, push the piles back together. There were 14 beads before they were shared.',
      '7 + 7 = 14',
    ],
    [
      'Undo the move before that',
      'Four of the beads were added later. Take them away and there are 10. Check: add 4 and divide into two piles, and each has 7.',
      '14 − 4 = 10',
    ],
  ],
  logic: [
    'Circle, Square and Dot each take one of three chairs. Square sits in the middle, and Circle sits to the left of Dot. Who is on the far right?',
    [
      'Place the person you know',
      "Label the chairs left, middle and right. The clue gives Square's seat, so fill it in now.",
      'Left · ?|Middle · Square|Right · ?',
    ],
    [
      "Use the clue that's left",
      'Only the left and right seats are free. Circle is to the left of Dot, so Circle must take the left chair.',
      'Left · Circle|Middle · Square|Right · ?',
    ],
    [
      'Read each clue again',
      'The last chair, on the right, goes to Dot. Square is in the middle and Circle is left of Dot. All the clues fit.',
      'Circle|Square|Dot',
    ],
  ],
  missing: [
    'Three little bags all weigh the same. The bags and a 2 g bead weigh 17 g together. How many grams does each bag weigh?',
    [
      'Use one symbol for equal weights',
      'Draw three boxes for the bags. The same number is hiding in every box.',
      '□ + □ + □ + 2 = 17',
    ],
    [
      'Take away the weight you know',
      'Remove the 2 g bead. The 15 g left must be the weight of all three bags.',
      '□ + □ + □ = 15',
    ],
    [
      'Share equally and check',
      'Split 15 g into 3 equal parts. Each bag weighs 5 g. Check that 5 + 5 + 5 + 2 gives 17.',
      'Each bag: 5 g|Three bags: 15 g|With the bead: 17 g',
    ],
  ],
  calendar: [
    'Today is Wednesday. What day of the week will it be in 10 days?',
    [
      'Start at today',
      'Today is day 0. One day later is Thursday. Two days later is Friday.',
      'Today · Wed|1 day later · Thu|2 days later · Fri',
    ],
    [
      'Skip one whole week',
      "The days of the week repeat every 7 days. Seven days after a Wednesday, it's Wednesday again.",
      'Start · Wed|7 days later · Wed',
    ],
    [
      'Count the days still left',
      'After skipping 7 of the 10 days, move ahead 3 more. Thursday, Friday, Saturday! The answer is Saturday.',
      '8 days later · Thu|9 days later · Fri|10 days later · Sat',
    ],
  ],
  measure: [
    'A bug crawls from the 2 cm mark to the 7 cm mark on a ruler. How far does it crawl?',
    [
      'Find both ends',
      'Put a finger on 2 and another finger on 7. These numbers tell you where the bug starts and where it stops.',
      'Start: 2|3|4|5|6|Finish: 7',
    ],
    [
      'Count the spaces traveled',
      'From 2 to 3 is the first 1 cm jump. Keep jumping until your finger lands on 7.',
      '2→3|3→4|4→5|5→6|6→7',
    ],
    [
      'Check with subtraction',
      'You made five jumps of 1 cm each. You can also take the start away from the finish: 7 − 2 = 5 cm.',
      'Finish 7 − start 2 = 5 cm',
    ],
  ],
  shapes: [
    'Four square tiles, each 1 m on a side, make one big square. How many square meters do they cover? How many meters is a walk all the way around?',
    [
      'Look at the covered space',
      'Draw two rows, each with two tiles. Four unit squares are covered, so the area is 4 square meters.',
      '■ ■',
      '■ ■',
    ],
    [
      'Trace the outside with your finger',
      'Start at a corner and go around the outside. Along the top, right, bottom and left, each big side is two small edges long.',
      'Top 2|Right 2|Bottom 2|Left 2',
    ],
    [
      'Add the side lengths',
      "The perimeter is 2 + 2 + 2 + 2 = 8 m. The joins inside the square aren't on the trail your finger took.",
      'Covered area · 4 sq m|Distance around · 8 m',
    ],
  ],
  turns: [
    'Draw an arrow pointing up on the left side of a piece of paper. Turn the whole paper a quarter turn clockwise. Which way does the arrow point?',
    [
      'Choose a part to watch',
      'Watch the arrow tip. Imagine it as a clock hand pointing to 12.',
      "Start|↑|Toward 12 o'clock",
    ],
    [
      'Use a clock to find the direction',
      'Clockwise means moving from 12 toward 1, 2 and 3. A quarter turn takes you from 12 to 3.',
      "12 → 1 → 2 → 3 o'clock",
    ],
    [
      'Read the new direction',
      'The 3 on a clock is on the right, so the arrow points right. Try turning a piece of paper to check.',
      'Before ↑|Quarter turn|Now →',
    ],
  ],
  blocks: [
    'A top view shows three stacks of cubes with heights 2, 3 and 1. Count all the cubes, including the hidden ones. How many are there?',
    [
      'Read the top view',
      'Each number tells how many cubes are stacked up from the table. A 3 means three cubes are piled there.',
      'Left: 2|Middle: 3|Right: 1',
    ],
    [
      'Count up from the table',
      'All three spots have a bottom cube. Only the left and middle have a second cube. Only the middle has a third cube.',
      'Layer 3|Empty ■ empty',
      'Layer 2|■ ■ empty',
      'Layer 1|■ ■ ■',
    ],
    [
      'Check in a different order',
      'Count by layer to get 3 + 2 + 1. Count by stack to get 2 + 3 + 1. Both ways give 6 cubes.',
      'By layer: 3 + 2 + 1 = 6|By stack: 2 + 3 + 1 = 6',
    ],
  ],
  paths: [
    'The four edges of a square garden are paths. Kip starts at the bottom left and goes to the top right, moving only right or up. How many routes can he take?',
    [
      'Find the crossings',
      'Think of each corner as a crossing. The last move to the finish can only come from its left or from below.',
      'Top left ● ─── ● Finish',
      'Start ● ─── ● Bottom right',
    ],
    [
      'Look at each final move',
      'To reach the top left, you must start by going up. To reach the bottom right, you must start by going right.',
      'Via top left|Up, then right',
      'Via bottom right|Right, then up',
    ],
    [
      'Add the two counts',
      'These paths end with different moves, so you can add them: 1 + 1 = 2 routes. On a bigger map, use this idea at every crossing.',
      'From the left: 1|From below: 1|At the finish: 2',
    ],
  ],
};

Object.assign(phrases, {
  把想法写下来: 'Put your ideas on paper',
  换个办法试试: 'Try a new approach',
  用线索找答案: 'Follow the clues',
  探索图形与空间: 'Explore shapes and space',
  '帽子 × 2': '2 hats',
  '围巾 × 3': '3 scarves',
  十位: 'Tens digit',
  拼成的两位数: 'Two-digit numbers',
  '面包 × 3': '3 breads',
  '馅 × 2': '2 fillings',
  '左端 ── 6 米 ── ✂ ── ? ── 右端': 'Left ── 6 m ── ✂ ── ? ── Right',
  '全长 15 米': 'Whole rope: 15 m',
  队伍: 'Team',
  一样多的部分: 'Same amount',
  多出的部分: 'Extra',
  蓝队: 'Blue',
  红队: 'Red',
  '小桥 ── ? ── 邮筒 ── ? 加 4 米 ── 学校':
    'Bridge ── ? ── Mailbox ── ? plus 4 m ── School',
  '全程 20 米': 'Whole road: 20 m',
  '同样长｜同样长｜同样长｜2 厘米':
    'Equal piece | Equal piece | Equal piece | 2 cm',
  日期: 'Day',
  麻雀: 'Sparrows',
  燕子: 'Swallows',
  周一: 'Monday',
  周二: 'Tuesday',
  周三: 'Wednesday',
  周一和周三: 'Monday and Wednesday',
  每天: 'Every day',
  故事书: 'Storybooks',
  科普书: 'Science books',
  合计: 'Total',
  红风筝: 'Red kites',
  蓝风筝: 'Blue kites',
  白花: 'White flowers',
  红花: 'Red flowers',
  第一天: 'Day 1',
  第二天: 'Day 2',
  咚: 'BOOM',
  嗒: 'tap',
  蓝: 'Blue',
  黄: 'Yellow',
  山: 'Mountain',
  河: 'River',
  林: 'Forest',
  湖: 'Lake',
  都不是: 'None of these',
  '2 人 · 1 次': '2 friends · 1 high-five',
  '3 人 · 3 次': '3 friends · 3 high-fives',
  '5 人 · ?': '5 friends · ?',
  '1 张桌 · 4 把': '1 table · 4 chairs',
  '2 张桌 · 6 把': '2 tables · 6 chairs',
  '6 张桌 · ?': '6 tables · ?',
  '4 枚硬币': '4 coins',
  '合计 14 分': '14 cents in all',
  '小盒 ?': 'Small box: ?',
  '大盒比小盒多 5': 'Big box: 5 more',
  '一共 19': '19 in all',
  '7 辆车': '7 bikes and trikes',
  '2 轮或 3 轮': '2 or 3 wheels each',
  '共 18 轮': '18 wheels in all',
  '5 张｜共 19 元': '5 tickets | 19 coins in all',
  '每张 3 元或 4 元': '3 or 4 coins each',
  猫: 'Cat',
  狗: 'Dog',
  兔: 'Rabbit',
  猫或兔: 'Cat or Rabbit',
  不能确定: "Can't tell",
  无法确定: "Can't tell",
  阿禾: 'He',
  小雨: 'Yu',
  乐乐: 'Le',
  米米: 'Mi',
  回到阿禾: 'Back to He',
  '① 白': '① White',
  '② 白': '② White',
  '③ 白': '③ White',
  '起点 2': 'Start: 2',
  '前进 3': 'Forward 3',
  '后退 1': 'Back 1',
  做两轮: 'Two rounds',
  '起点 ?': 'Start: ?',
  '剩 5': '5 left',
  '每袋 6': '6 per bag',
  '蓝袋 × 2': 'Blue bag × 2',
  原来的红袋: 'Red bag at first',
  '1 或 2': '1 or 2',
  '2 或 3': '2 or 3',
  '1 号屋': 'Cabin 1',
  '2 号屋': 'Cabin 2',
  '3 号屋': 'Cabin 3',
  '第 1': '1st',
  '第 2': '2nd',
  '第 3': '3rd',
  '第 4': '4th',
  星: 'Star',
  月: 'Moon',
  云: 'Cloud',
  星或云: 'Star or cloud',
  月或云: 'Moon or cloud',
  '★ 星': '★ Star',
  '☾ 月': '☾ Moon',
  '☁ 云': '☁ Cloud',
  '花 + 叶 = 11': 'Flower + leaf = 11',
  '叶 + 叶 = 8': 'Leaf + leaf = 8',
  星期一: 'Monday',
  星期二: 'Tuesday',
  星期三: 'Wednesday',
  星期四: 'Thursday',
  星期五: 'Friday',
  星期六: 'Saturday',
  星期日: 'Sunday',
  '今天 · 星期五': 'Today · Friday',
  '7 天是一周': '7 days in a week',
  '星期二｜1 日': 'Tuesday | 1st',
  '下一个星期二｜?': 'Next Tuesday | ?',
  '第三个星期二｜?': 'Third Tuesday | ?',
  '4 月 28 日 · 星期一': 'April 28 · Monday',
  '4 月 30 日后是 5 月 1 日': 'May 1 follows April 30',
  '上排 3 个绿格，中排左侧 2 个，下排左侧 1 个':
    'Green cells: all three on top, two on the left in the middle row, and one at the bottom left.',
  '左上、左下和右下三个方格为绿色':
    'The top left, bottom left and bottom right cells are green.',
  上排左侧两格和整个下排三格为绿色:
    'The left two cells in the top row and all three in the bottom row are green.',
  四块方砖排成一行: 'Four square tiles in one row.',
  起: 'S',
  营: 'C',
  向右走: 'Go right',
  向上走: 'Go up',
  退一步: 'Undo',
  '点绿格做记号，再点一次可擦掉':
    'Tap a green cell to mark it. Tap again to erase the mark.',
  '鸟瞰图 · 图的下边是正面': 'Top view · The front is at the bottom.',
  看高度: 'Show heights',
  '两排四列格子，左上角有星，折线在中间':
    'Two rows, four columns, a star in the top left and a vertical fold line down the middle.',
  '两条彩带在中间有 3 厘米重叠': 'Two ribbons overlap by 3 cm in the middle.',
  '3 分题': '3-point question',
  '4 分题': '4-point question',
  '5 分题': '5-point question',
  '第 4 题 · 3 分': 'Question 4 · 3 points',
});

export const patterns = [
  [
    /^起点在左下，营地在右上。(\d+) 列、(\d+) 行方格。中心路口封闭。$/,
    'Start (S) is at the bottom left and Camp (C) is at the top right. The grid has $1 columns and $2 rows. The center crossing is closed.',
  ],
  [
    /^起点在左下，营地在右上。(\d+) 列、(\d+) 行方格。$/,
    'Start (S) is at the bottom left and Camp (C) is at the top right. Grid size: $1 across, $2 up.',
  ],
  [/^第 (\d+) 排第 (\d+) 格$/, 'Row $1, cell $2'],
  [/^第 (\d+) 层$/, 'Layer $1'],
  [
    /^尺子从 0 到 10，线段从 (\d+) 到 (\d+)$/,
    'A ruler from 0 to 10. The line starts at $1 and ends at $2.',
  ],
  [/^(\d+) 点 (\d+) 分$/, (_, h, m) => h + ':' + m.padStart(2, '0')],
];
for (const lesson of lessons) {
  const [action, method, questions, source] = lessonText[lesson.id];
  phrases[lesson.title] = lesson.en;
  phrases[lesson.action] = action;
  phrases[lesson.method] = method;
  if (source) phrases[lesson.source[2]] = source;
  if (lesson.source) {
    const [year, points] = lesson.source;
    phrases[year + ' 美国官方样题 · ' + points] =
      year + ' U.S. sample · ' + phrases[points];
  }
  lesson.questions.forEach((q, i) => {
    const englishPrompt = q.en
      .replace('BOOMs (咚)', 'BOOMs')
      .replace('Start (起) to Camp (营)', 'Start (S) to Camp (C)');
    phrases[q.zh] = englishPrompt;
    if (q.en !== englishPrompt) phrases[q.en] = englishPrompt;
    const [hint, explanation] = questions[i];
    phrases[q.hint] = hint;
    phrases['再试一次。' + q.hint] = 'Try again. ' + hint;
    phrases[q.reasoning] = explanation;
    for (const item of [...q.options, ...(q.board.rows || []).flat()]) {
      if (typeof item === 'string' && /^\d+(?:、\d+)+$/.test(item)) {
        phrases[item] = item.replaceAll('、', ', ');
      }
    }
  });

  const ex = examples[lesson.id];
  const [prompt, ...steps] = exampleText[lesson.id];
  phrases[ex.prompt] = prompt;
  ex.steps.forEach((step, i) => {
    const [title, body, ...rows] = steps[i];
    phrases[step.title] = title;
    phrases[step.text] = body;
    step.rows.forEach((row, j) => {
      const cnCells = row.split('｜');
      const enCells = rows[j].split('|');
      phrases[row] = enCells.join(' | ');
      cnCells.forEach((cn, k) => {
        phrases[cn] = enCells[k];
      });
    });
  });
}

export function match(value) {
  if (typeof value !== 'string') return undefined;
  if (phrases[value] !== undefined) return phrases[value];
  for (const [pattern, replacement] of patterns) {
    if (pattern.test(value)) return value.replace(pattern, replacement);
  }
}

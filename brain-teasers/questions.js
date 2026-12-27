// q: the question. a: four answers. right: which answer is correct, counting from 0. why: shown with the answer.
// They are asked in this order. Add, change or delete lines freely.
const QUESTIONS=[
{q:'What gets wetter the more it dries?',a:['The sea','A hairdryer','A towel','A washing line'],right:2,why:'It dries you, and gets wet doing it.'},
{q:'A man walks into a room, sees a puddle of water and broken glass. A dead man is lying nearby. What happened?',a:['He drowned in the puddle','An icicle smashed the window, hit him and melted','He was a snowman','He was allergic to water'],right:1,why:'The window explains the glass, and the melted icicle is the puddle.'},
{q:'You have 6 eggs. You break 2, fry 2 and eat 2. How many eggs are left?',a:['None','2','6','4'],right:3,why:'You broke, fried and ate the same two eggs.'},
{q:'A plane crashes exactly on the border between England and Scotland. Where do they bury the survivors?',a:['Nowhere','England','Scotland','Half in each'],right:0,why:'They survived. Please don’t bury them.'},
{q:'A clock takes 5 seconds to strike 6 times. How long will it take to strike 12 times at the same speed?',a:['10 seconds','12 seconds','11 seconds','15 seconds'],right:2,why:'It’s the gaps that take time. 6 strikes have 5 gaps, and 12 strikes have 11.'},
{q:'A woman has four daughters. Each daughter has one brother. How many children does the woman have?',a:['8','5','4','9'],right:1,why:'All four daughters share the same brother.'},
{q:'You enter a dark room with a candle, an oil lamp and a fireplace. You have one match. What do you light first?',a:['The candle','The oil lamp','The fireplace','The match'],right:3,why:'Nothing else is getting lit without it.'},
{q:'A bat and a ball cost £1.10 together. The bat costs £1 more than the ball. How much does the ball cost?',a:['5p','10p','1p','15p'],right:0,why:'The bat is £1.05 and the ball is 5p. If the ball were 10p, the total would be £1.20.'},
{q:'A man has 10 candles burning. A draught blows out 3. How many candles will he have left in the morning, assuming the others burn down completely?',a:['7','None','3','10'],right:2,why:'The other seven burned away. Only the three that blew out are left.'},
{q:'You have a basket containing 5 apples. You take 3 apples. How many apples do YOU have?',a:['2','3','5','8'],right:1,why:'You took 3, so you have 3.'},
];

// The register of the valley: whatever has a name here, and what is known about it. Somebody has kept it for a long time, is exact, and has become sparing with words.
// Whoever draws something asks here what it is called, so every name stands in one place only.
//   called('umbrella', 'things')     { key, group, name, word, told, lamp, dark, does }, or null: nobody has written about this
//   called('umbrella', 'lives')      the same umbrella, as somebody. Without a group it is the first one of this key, in the order of the groups below
//   everyCalled('lives')             all of a group: districts, marks, wrongs, things, grows, birds, lives, heard
// name: one to three words. word: the old name, where there is one (folklore.md says where each of them comes from). told: what people have always said. lamp: what the lantern shows. dark: what is there without it. does: what one does then.
// All of it together has at most forty words. A thing has no second half of its own: what it is in the dark follows from the operation that has got hold of it tonight (`wrongs`).

const all = new Map(), LAW = { places: ['name', 'word', 'told'], things: ['name', 'word', 'lamp'], grows: ['name', 'word', 'told', 'dark'], lives: ['name', 'word', 'told', 'lamp', 'dark', 'does'] }
const enter = (group, law, text) => { for (const line of text.trim().split('\n')) { const [key, ...rest] = line.split('|').map(s => s.trim()), e = { key, group }; LAW[law].forEach((k, i) => { e[k] = rest[i] || null }); if (!all.has(group)) all.set(group, new Map()); all.get(group).set(key, e) } }

// #region places
// The ten districts, with the keys of the plan.
enter('districts', 'places', `
landing  | The Last Stop    |                       | The rails end here. Somebody keeps them bright.
fen      | The Black Fields |                       | Nobody has planted anything. It stands in rows.
forest   | The Combed Wood  |                       | Nobody lives here. The partings are fresh.
terraces | The Village      |                       | Many houses, nobody, and light in seven.
throat   | The Throat       |                       | The wind goes in, and comes out warm.
hollow   | The Red Gates    |                       | Each is a little lower than the last.
spire    | The Heap         |                       | What was thrown away. At night it settles, uphill.
yard     | The School       |                       | One corridor, and at its end its beginning.
moor     | The Thousand     | 地蔵 jizo             | All of stone. The bibs have been washed.
sands    | The Dry River    | 賽の河原 sai no kawara | All taken apart, and in order. One place is free.
`)
// What one sees from far away and walks towards.
enter('marks', 'places', `
signal      | The Signal          |             | When nobody comes, it blinks.
waitroom    | The Waiting Room    |             | They all face the wall.
fieldhand   | The Field Hand      |             | The crows wait for it to begin.
grandmother | Grandmother         | 木霊 kodama | Her comb is as large as a door.
listener    | The Listening House |             | It leans over the lane.
bell        | The Bell            |             | It has no rope. It was struck last night.
braid       | The Braid           |             | The bridge. It has been plaited again.
paperdoors  | The Paper Doors     |             | They open only from within.
smalllight  | The Small Light     |             | Somebody brings it oil.
tenpasttwo  | Ten Past Two        |             | Right once a night.
drying      | The Drying Tree     |             | Ninety-nine umbrellas, hung up to dry. It rains.
ferry       | The Ferry           |             | A boat on stones. The rope is new.
ringing     | The Telephone       |             | The wire ends in the grass.
bigfield    | The Big Field       |             | After dark people took the lower path.
train       | The Last Train      |             | One car. Nobody got on.
warden      | The Warden          | 地蔵 jizo   | The only one who looks at you.
hairfall    | The Waterfall       |             | From far away it is water.
`)
// #endregion

// #region wrongs
// The nine things that can happen to a thing. name: on a switch. told: what the register says. dark: how a page about a thing goes on, when it was met like this.
enter('wrongs', 'grows', `
eyed      | Eyes     | | They open where there is a knot or a crack. | It looks back.
toothed   | Teeth    | | An edge is enough.                          | It has teeth.
haired    | Hair     | | It grows out of whatever does not shut.     | Hair comes out of it, black and wet.
melted    | Wax      | | It has stood too close.                     | It runs, and stands in what has run.
stretched | Too long | | One measure is wrong.                       | Part of it is still coming.
nested    | Itself   | | It has itself inside.                       | In it stands the same, smaller, and open.
sliced    | Slices   | | Cut clean, and each slice pushed aside.     | In slices. Between them one sees something else.
handed    | Hands    | | It had to get here somehow.                 | Hands hold it above the ground.
faced     | A face   | | From one place only.                        | From here it is a face.
`)
// #endregion

// #region things
// What was thrown away. One line each, as in the list of an auction, and in every one something does not add up.
enter('things', 'things', `
umbrella  | Umbrella       | 唐傘 karakasa | Bamboo, oiled paper. Sixteen ribs, and a later one.
lantern   | Lantern        | 提灯 chochin  | It folds flat, and does not like it.
sandals   | Sandals        | 草履 zori     | Straw. The left one stands farther from the door.
clogs     | Clogs          | 下駄 geta     | Worn down by somebody who turned round often.
jar       | Jar            |               | The lid is tied down, from inside.
cup       | Cup            |               | A set has five. One pours for six.
kettle    | Kettle         |               | Iron. It is warm, and there was no fire.
clock     | Clock          |               | It stands. Somebody has wound it.
chest     | Chest          |               | Push one drawer in, and another comes out.
bicycle   | Bicycle        |               | Its bell is heard where there is no road.
cart      | Cart           |               | The ruts go one way only.
sewing    | Sewing machine |               | The seam is not finished. It gets longer.
radio     | Radio          |               | Between two stations there is one that breathes.
telephone | Telephone      |               | One says who one is. Then it says it, too.
doll      | Doll           |               | Laid down, it shuts its eyes. This one, a little before.
mask      | Mask           |               | It hangs facing the wall. Somebody had a reason.
drum      | Drum           |               | One hears the drops in it before they fall.
zither    | Zither         | 琴 koto       | Nine strings. It is tuned at night.
broom     | Broom          |               | Upside down behind the door, so that the guest leaves. He has not.
bucket    | Bucket         |               | It weighs less when it is full.
bedding   | Bedding        |               | Folded in three. In the morning, in four.
screen    | Folding screen |               | A painted road, and one person more than last year.
mirror    | Mirror         |               | It is a little late.
abacus    | Abacus         |               | The last sum is one too many.
stove     | Stove          |               | It is out. Something in it has turned round.
bath      | Bath           |               | The water stands at the rim, as if somebody sat in it.
suitcase  | Suitcase       |               | Heavier since it was emptied.
piano     | Piano          |               | One octave is missing. What stands there has been brushed.
traincar  | Railway car    |               | Nobody knows who brought it up here.
door      | Door           |               | Thrown away without its house. It is locked.
boat      | Boat           |               | Somebody bails it out.
locker    | Shoe locker    |               | Forty-eight doors. Forty-nine pairs.
desk      | School desk    |               | A name in the lid. It is not finished yet.
portrait  | Portraits      |               | The last frame is empty, and dusted.
windbell  | Wind bell      |               | It rings a moment before the wind.
coil      | Mosquito coil  |               | It burns for seven hours. The night has eight.
scales    | Scales         |               | Both pans are empty. One is lower.
comb      | Comb           |               | Nobody picks up a comb from the road.
pinwheel  | Pinwheel       |               | They turn when there is no wind.
bowl      | Rice bowl      |               | Washed, and put upside down. It is warm.
teapot    | Teapot         |               | It holds five cups, and has poured seven.
inkwell   | Inkwell        |               | Dry for years. The pen in it is wet.
washtub   | Washtub        |               | One shirt, and not a small one.
milestone | Milestone      |               | It has been set back again and again.
paperdoor | Paper door     |               | Somebody has mended it from the other side.
`)
// #endregion

// #region grows
// What grows. told: what one knows about it. dark: what one sees without the lantern.
enter('grows', 'grows', `
combtree   | Combed tree      |                  | Its bark is hair. The rain runs down in the partings.   | The combs sit elsewhere.
braidtree  | Braided tree     |                  | Plaited while it was young. Somebody came every day.    | It has been let down.
fieldhair  | The crop         |                  | Nobody has sown it.                                     | It leans towards you, row after row.
lily       | Red lily         | 彼岸花 higanbana | It makes no seed. Where a row stands, there was a way.  | Still red.
bamboo     | Knuckle bamboo   |                  | It grows at night. One hears the knuckles.              | It has shut its fist.
parting    | The parting      |                  | It looks like a way. It is warm.                    | She moves a little. As one does in one's sleep.
palerock   | Pale rock        |                  | There are two of them. One on each side of the hill.    | It turns towards your steps.
fingerfern | Finger fern      |                  | It opens when somebody has gone past.                   | It points at where you were.
namemoss   | Name moss        |                  | It likes writing best.                                  | There is one sign less.
lidcap     | Lid mushrooms    |                  | A slit in every cap.                                    | They are awake.
lotus      | Breath lotus     |                  | Now and then all the leaves rise. By a finger.           | They have not come down.
pine       | The propped pine |                  | Nineteen supports. It leans on those with elbows.       | One of them has changed its grip.
gourd      | Patient gourds   |                  | They were asked to wait.                                | They have turned towards the lane.
crossroot  | Crossed roots    |                  | It has sat here for a long time.               | The other leg is on top.
persimmon  | The last fruit   |                  | One is always left. It is not for you.                  | It hangs lower.
laughtree  | Laughing tree    | 人面樹 jinmenju  | Its flowers have faces. Those that laugh too much fall. | They wait for you to say something.
ivy        | House vine       |                  | It went in at the window to look.                   | It holds the door shut.
reed       | One-sided reed   |                  | All its leaves are on one side.                         | On the other.
moss       | Moss             |                  | It keeps a step for a day.                              | Two rows of steps. One is yours.
`)
// #endregion

// #region birds
enter('birds', 'lives', `
herons   | Coat heron     | 青鷺火 aosagibi   | Three people followed a light. Each of them found a heron. | Gray, on one leg.                | Its neck has one joint too many.                      | Do not look away. It comes nearer.
crows    | Wire crows     |                   | They sit on the wire by age.                               | All turned one way, but for one. | One yawns. Small teeth, and very good ones.           | Count them twice.
owl      | Both-ways      |                   | Nobody has seen it turn its head back.                     | It follows you with its face.    | There is another on the back. That one is awake.  | Go around it once.
crane    | Umbrella crane |                   | It is said to live for a thousand years.                   | A white bird, very still.        | It opens both umbrellas. It turns once, and closes them. | Nothing. One is glad.
clingers | Hand sparrows  |                   | They have a good hold.                                     | Sparrows on a line.              | One of them lets go too late.                         | Do not hold out a finger.
flock    | The Flock      |                   | In the evening it draws bows over the Heap.                | Birds, far away.                 | For four seconds it is an eye. It finds you.         | Wait until it has blinked.
asker    | Until-when     | 以津真天 itsumade | It sat on a roof every night and called: until when?       | A large bird on a ridge.         | It has a face, and is worried.                        | Tell it something.
`)
// #endregion

// #region lives
enter('lives', 'lives', `
umbrella    | One-Leg            | 唐傘 karakasa            | It is on every old list. Nobody has ever met one.                         | It leans, and drips.                     | One eye between two ribs. It looks at what stands behind you. | Stand in the rain without a light.
wall        | The Wall           | 塗壁 nurikabe            | At night the way ends in it, and it does not end.                         | Clay and straw. It fits the lane exactly. | Its cracks are lids. In the grass there are toes.            | Look at its foot. Higher up is useless.
neck        | The Long Sleeper   | 轆轤首 rokurokubi        | Always somebody ordinary. In the morning they are tired and wear a scarf. | A paper door slides shut.                | A neck. Out of one window, in at another.                     | Let her sleep.
faceless    | The Smooth One     | のっぺらぼう nopperabo   | It only turns round. The next one you tell has no face either.            | A coat on a post.                        | You see its back. Look away, and it has turned.               | Bow. Tell nobody.
waiting     | The Passengers     |                          | Thirteen were counted, and later only: the same.                          | Thirteen coats, and twelve hooks.        | They face the wall. One more has turned.                      | Sit down outside, and leave room.
sandals     | Left and Right     | 化け草履 bakezori        | What nobody puts away goes out by itself.                                 | The toes point at you.                   | Left, right, left. The prints are deep.                       | Stand still. One pair will stop before you.
washer      | The Bather         | 濡女 nure-onna           | In the old scrolls she is a snake, and nobody says why.                   | Somebody washes at the river.            | The edge of the water moves. All of it, by a hand.             | Do not speak to her. Mind the edge.
fruit       | Late Fruit         | 釣瓶落とし tsurube-otoshi | It comes down like a bucket and asks whether you have finished.          | Something pale, high up.                 | It hangs lower, by its own hair.                              | Say that you have finished.
flyers      | The Absent         | 抜け首 nukekubi          | Their ears carry them. In the morning they are not hungry.                | Round pots on a ridge.                   | They look in at every window.            | Leave the window open.
housed      | Householders       |                          | At every count there were three houses too many.                          | A small house in the lane. There is a light in it. | It has hands, and goes on.                                    | Knock, and wait.
below       | The Tenant         | 衣蛸 koromodako          | The rent was put on the wall in a cup. The cup came back.                 | Reeds.                                   | They lean against the wind. One holds up a key.               | Look at it. It has taken trouble.
clouds      | The Low Faces      | 大首 okubi               | Somebody poked one with fire tongs. It did not mind.                      | Fog above the roofs.                     | Two lids in it. It turns to whoever has light.                | Put the light out.
beyond      | Behind the Ridge   |                          | What looks like a pass is a parting.                                      | The last ridge.                          | Two eyes. Last time one saw only the hair.                    | Nobody has asked.
parade      | The Hundred        | 百鬼夜行 hyakki yagyo    | On certain nights one stayed at home between eleven and one.              | A hundred things in the road.            | In the row there is a gap. It is as long as one person.             | Step aside. Or step in.
lantern     | The Torn Lantern   | 提灯お化け chochin-obake | One did it every night, until it was folded up.                           | Torn along one fold.                     | The tear is a mouth. The light is a tongue.                   | Put yours out. It knows a way.
tall        | The Growing One    | 見越し入道 mikoshi-nyudo | He is as tall as one looks.                                               | A milestone with a hat.                  | A hat, higher up. Then no hat.                                | Look at his feet.
dish        | The Dish           | 河童 kappa               | Its strength is the water on its head. It is very polite.                 | Rings on the water.                      | A dish, and below it two eyes.                                | Bow.
cloth       | The Long Cloth     | 一反木綿 ittan-momen     | It comes at dusk. Children were told, and were home.                      | A cloth that has blown off a line.       | It swims through the lane, and takes long.                    | Let it go by.
strawcoat   | The Planters       | 蓑草鞋 mino-waraji       | Straw coats that go out to work, with nobody in them.                     | Scarecrows in a row.                     | They bend, take one step back, and bend.                      | Do not call them.
tray        | The Small Waiter   | 豆腐小僧 tofu-kozo       | In all the old books it only carries something.                           | A hat on the ground, and a tray.         | One eye. It looks at the tray.                                | Take it, and say thank you.
conductor   | The Conductor      |                          | He does not go back with the train.                                       | A uniform on a hook.                     | He counts you, and counts again.                              | Show the ticket.
dolls       | River Dolls        | 流し雛 nagashi-bina      | One gives them to the river, with all that went wrong.                    | Dishes of straw between the stones.      | They float where the water was.                  | Let them pass.
ghostlights | Lights With Nobody | 鬼火 onibi               | They are said not to be warm.                                             | Nothing.                                 | They hang where your breath is.                               | Hold it, and they go out.
foxes       | The Wedding        | 狐の嫁入り kitsune no yomeiri | They make the rain themselves, so that nobody looks.                 | A slope.                                 | Lights where there is no road.                                | Look through your fingers.
spider      | The Mender         | 絡新婦 jorogumo          | A thread around an ankle, laid around a stump. The stump was pulled in.   | Threads, and things in them.             | She ties together what is broken.                             | Put the light out. She mends bridges, too.
walker      | The Load           |                          | Something falls off. Two seconds later one hears it.                      | A ridge in the fog.                      | It walks, one step in five seconds.                           | Put back what it has lost.
roost       | The Sitters        | 天狗 tengu               | At night trees fall. In the morning none is missing.                      | A branch that swings.                    | Knees, higher than the head.                                  | Do not laugh back.
turner      | Behind the Doors   |                          | The hall was built around him.                                            | Paper, and a lamp behind it.             | A back that rises and sinks.                                  | Be gone before he turns over.
shade       | The Other Shadow   |                          | A light, and nobody. So it has to make do with you.                       | A paper door.                            | It does what you do. At the third door, first.                | Do nothing you would not like to see.
cups        | The Company        |                          | There is one cup too many. Nobody can say which.                          | The table is laid.                       | They run, with tea in them.                                   | Drink up, and turn it over.
strips      | Slips              |                          | The old names from the doors. They had to go by themselves.               | A strip of paper, without a name.        | It bends, and stretches, and bends.                           | Do not read them aloud.
cats        | The Cats           |                          | A family missed its towels.                                               | Four cats. They wash.                    | They dance in a ring. They have cloths on their heads.             | Lend them yours.
wolf        | The Escort         | 送り犬 okuri-inu         | As long as it is there, nothing else comes.                               | Two eyes, fifteen meters behind you.     | Nothing. It is there.                                         | If you fall, say you wanted to sit down.
panes       | The Panes          | 目目連 mokumokuren       | He stared at a board for days. The staring is in the doors.               | Paper doors, torn.                       | An eye in every square.                                       | New paper. Say good night.
frogs       | The Choir          |                          | About the rain. It is not known whether for or against.                   | A frog. It looks away.                   | All stop at once.                                             | Wait for the first one.
moths       | Paper Moths        |                          | They were letters.                                                        | Small on the lantern, large on the wall. | They go to the next light.                                    | Read one, if it lets you.
jar         | The Full Jar       |                          | Nobody remembers what was put into it.                                    | The lid is tied down.                    | Somebody inside holds the string.                             | Knock twice. If it does, too, put it back.
fishers     | The Two Fishers    | 足長手長 ashinaga tenaga | One has the legs, the other the arms. Then it rains.                      | Two poles in the water.                  | The upper one reaches down. It takes a while.                 | Go home.
upper       | The Upper Window   | 高女 taka-onna           | An old picture, and not a word with it.                                   | A coat on a washing pole.                | She looks in upstairs, from the lane.                 | Keep the upper floor tidy.
corridorarm | The Long Arm       |                          | The caretaker went to fetch a longer tape.                                | A sleeve on a hook.                      | A hand, an elbow, another elbow.                              | Shake it.
flat        | The Flat One       |                          | Behind every wardrobe there is room for somebody.                         | A coat that has slipped down.            | A whole person, as thick as a newspaper.                      | Push the wardrobe back. Gently.
folded      | The Folded One     |                          | Very neatly, with the sleeves inside.                                     | A suitcase, not quite shut.              | He asks you to close it. There is a draught.                  | The left belt first.
underfloor  | Under the Floor    |                          | It has the better side of it. It is dry there.                            | A board gives a little.                  | Somebody lies below. From one end to the other.               | Walk softly.
queue       | The Queue          |                          | Nobody has said what is given out.                                        | Coats on a fence.                        | Each is a little longer. One place is free.                   | Stand at the end, if you have time.
thousand    | Those Who Wait     | 地蔵 jizo                | They look after whoever travels.                                          | Small, of stone, with one smile.         | They have turned. They look at what is behind you.            | Put a stone down.
ox          | The Ox             |                          | On every seventh night it lies across the way.                            | A rock. It is warm.                      | It breathes.                                                  | Step over it.
counter     | The Small Clerk    | 一つ目小僧 hitotsume-kozo | It writes down whose door is open.                                       | A straw hat on a post.                   | One eye, and a pencil.                                        | Hang out a basket. It has more eyes.
fireball    | The Late One       | 人魂 hitodama            | It leaves two days after the rest, to see somebody.                       | Nothing.                                 | A light with a tail. As high as a knee.                       | Make room.
shaker      | The House Trembles | 家鳴 yanari              | It comes out of one place in the floor.                                   | The cups stand still.                    | The cups do not.                                              | Stand on the place.
`)
// #endregion

// #region heard
enter('heard', 'lives', `
behind  | After You             | べとべとさん betobeto-san | They only want to get past.                                        | Prints. They end where you look. | When you stop, there is one step more. | Step aside, and say: After you.
beans   | Somebody Washes Beans | 小豆洗い azukiarai        | He knows how many, without counting.                               | Water over stones.               | Always behind the next bend.           | Do not go and look.
flute   | The Flute             | 狸囃子 tanuki-bayashi     | Whoever follows it does not know the place in the morning.         | Nothing.                         | One note is wrong, always the same.    | Follow it, if nobody expects you.
leaveit | Leave It              | 置いてけ堀 oitekebori     | From this ditch nobody brings home a fish.                         | A ditch.                         | Leave it. Leave it.                    | Leave it.
clapper | The Second Clapper    |                           | The night watch strikes twice. Somewhere it is struck twice again. | Two sticks on a string.          | From where you have just been.         | Do not strike again.
echo    | The Answer            | 山彦 yamabiko             | Often heard, never seen.                                           | A slope.                         | It gives back a little more.           | Say something kind.
`)
// #endregion

// #region called
export const called = (key, group = null) => { if (group) return all.get(group)?.get(key) ?? null; for (const g of all.values()) if (g.has(key)) return g.get(key); return null }
export const everyCalled = group => group ? [...all.get(group)?.values() ?? []] : [...all.values()].flatMap(g => [...g.values()])
// #endregion

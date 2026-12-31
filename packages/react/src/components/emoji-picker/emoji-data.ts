/**
 * A compact set of the emoji people use most. Pass your own `data` to
 * `EmojiPicker` for the full Unicode list or other languages.
 */
export interface Emoji {
  emoji: string;
  /** What it is called. Read out and shown under the grid. */
  name: string;
  /** Which group it sits in, such as `food`. */
  group: string;
  /** More words that find it, separated by spaces. */
  keywords?: string;
  /** Whether a skin tone can be applied. */
  tones?: boolean;
}

// One per line: the emoji, its name, more words. A star marks skin tones.
const groups: Record<string, string> = {
  smileys: `😀|grinning face|smile happy
😃|grinning face with big eyes|smile happy joy
😄|grinning face with smiling eyes|laugh happy
😁|beaming face|grin teeth
😆|squinting laughing face|haha xd
😅|grinning face with sweat|phew relief nervous
🤣|rolling on the floor laughing|rofl lol
😂|face with tears of joy|laugh cry lol
🙂|slightly smiling face|smile
🙃|upside down face|silly irony
😉|winking face|wink flirt
😊|smiling face with smiling eyes|blush happy
😇|smiling face with halo|angel innocent
🥰|smiling face with hearts|love adore
😍|smiling face with heart eyes|love crush
🤩|star struck|wow excited
😘|face blowing a kiss|love
😋|face savouring food|yum tasty tongue
😛|face with tongue|playful
🤪|zany face|goofy crazy
🤗|hugging face|hug
🤫|shushing face|quiet secret
🤔|thinking face|hmm consider
🤨|face with raised eyebrow|doubt sceptical
😐|neutral face|meh
😏|smirking face|smug
😒|unamused face|annoyed
🙄|face with rolling eyes|eyeroll whatever
😬|grimacing face|awkward eek
😌|relieved face|calm content
😔|pensive face|sad thoughtful
😪|sleepy face|tired
😴|sleeping face|zzz tired
😷|face with medical mask|sick ill
🤒|face with thermometer|sick fever
🤢|nauseated face|sick green
🤮|vomiting face|sick
🥵|hot face|heat sweating
🥶|cold face|freezing winter
🤯|exploding head|mind blown shock
🤠|cowboy hat face|western
🥳|partying face|party celebrate birthday
😎|smiling face with sunglasses|cool
🤓|nerd face|geek glasses
😕|confused face|unsure
😟|worried face|concern
🙁|slightly frowning face|sad
😮|face with open mouth|surprise wow
😲|astonished face|shock
😳|flushed face|embarrassed blush
🥺|pleading face|please puppy eyes
😨|fearful face|scared
😥|sad but relieved face|phew
😢|crying face|tear sad
😭|loudly crying face|sob bawl
😱|face screaming in fear|horror scream
😞|disappointed face|sad
😩|weary face|tired fed up
🥱|yawning face|bored sleepy
😤|face with steam from nose|proud frustrated
😡|enraged face|angry mad
😠|angry face|mad
🤬|face with symbols on mouth|swearing cursing
💀|skull|dead dying laughing
💩|pile of poo|poop
🤡|clown face|circus
👻|ghost|halloween boo
👽|alien|ufo space
🤖|robot|bot machine
🙈|see no evil monkey|hide shy`,
  people: `👋|waving hand|hello hi bye|*
✋|raised hand|stop high five|*
👌|ok hand|okay perfect|*
✌️|victory hand|peace two|*
🤞|crossed fingers|luck hope|*
🤘|sign of the horns|rock metal|*
👈|backhand index pointing left|point|*
👉|backhand index pointing right|point|*
👆|backhand index pointing up|point above|*
👇|backhand index pointing down|point below|*
👍|thumbs up|like yes approve +1|*
👎|thumbs down|dislike no -1|*
✊|raised fist|power|*
👊|oncoming fist|punch bump|*
👏|clapping hands|applause bravo|*
🙌|raising hands|hooray celebrate|*
👐|open hands|hug|*
🤝|handshake|deal agree
🙏|folded hands|please thanks pray|*
✍️|writing hand|write sign|*
💅|nail polish|manicure sass|*
🤳|selfie|phone camera|*
💪|flexed biceps|strong muscle|*
👂|ear|hear listen|*
🧠|brain|smart mind
👀|eyes|look see watching
👁️|eye|see
👄|mouth|lips kiss
👶|baby|child infant|*
🧑|person|adult|*
👨|man|adult male|*
👩|woman|adult female|*
🙋|person raising hand|question volunteer|*
🤦|person facepalming|frustrated|*
🤷|person shrugging|dunno unsure|*
🙅|person gesturing no|stop refuse|*
💁|person tipping hand|info help|*
🎅|santa claus|christmas|*
🦸|superhero|hero|*
🚶|person walking|walk|*
🏃|person running|run exercise|*
💃|woman dancing|dance party|*
🚴|person biking|bicycle cycling|*
🏊|person swimming|swim|*
👥|busts in silhouette|team group users
👤|bust in silhouette|user account
👣|footprints|steps tracks`,
  nature: `🐶|dog face|puppy pet
🐱|cat face|kitten pet
🐰|rabbit face|bunny
🦊|fox|animal
🐻|bear|animal
🐼|panda|animal
🦁|lion|animal
🐮|cow face|animal
🐷|pig face|animal
🐸|frog|animal
🐵|monkey face|animal
🐔|chicken|bird
🐧|penguin|bird cold
🦅|eagle|bird
🦉|owl|bird wise
🐺|wolf|animal
🐴|horse face|pony
🦄|unicorn|magic
🐝|honeybee|bee insect
🐛|bug|caterpillar insect
🦋|butterfly|insect
🐞|lady beetle|ladybug insect
🐢|turtle|slow
🐍|snake|animal
🐙|octopus|sea
🦀|crab|sea
🐟|fish|sea
🐬|dolphin|sea
🐳|spouting whale|sea
🦈|shark|sea
🐘|elephant|animal
🦒|giraffe|animal
🐕|dog|pet walk
🐈|cat|pet
🌵|cactus|plant desert
🎄|christmas tree|holiday
🌳|deciduous tree|forest
🌴|palm tree|holiday beach
🌱|seedling|grow plant
🌿|herb|leaf plant
🍀|four leaf clover|luck
🍁|maple leaf|autumn
🍄|mushroom|fungus
💐|bouquet|flowers
🌷|tulip|flower
🌹|rose|flower love
🌻|sunflower|flower
🌸|cherry blossom|flower spring
🌍|globe europe and africa|world earth
🌙|crescent moon|night
⭐|star|favourite
🌟|glowing star|shine
✨|sparkles|new shine magic
⚡|high voltage|lightning fast
🔥|fire|hot lit
🌈|rainbow|colour
☀️|sun|weather sunny
⛅|sun behind cloud|weather
☁️|cloud|weather
🌧️|cloud with rain|weather rain
❄️|snowflake|winter cold
⛄|snowman without snow|winter
💧|droplet|water
🌊|water wave|sea ocean`,
  food: `🍎|red apple|fruit
🍊|tangerine|orange fruit
🍋|lemon|fruit sour
🍌|banana|fruit
🍉|watermelon|fruit summer
🍇|grapes|fruit wine
🍓|strawberry|fruit berry
🍒|cherries|fruit
🍑|peach|fruit
🥭|mango|fruit
🍍|pineapple|fruit
🥝|kiwi fruit|fruit
🍅|tomato|vegetable
🥑|avocado|vegetable
🥦|broccoli|vegetable
🥒|cucumber|vegetable
🌶️|hot pepper|chilli spicy
🌽|ear of corn|maize
🥕|carrot|vegetable
🥔|potato|vegetable
🍞|bread|loaf
🥐|croissant|bakery breakfast
🥖|baguette bread|bakery
🧀|cheese wedge|dairy
🥚|egg|breakfast
🍳|cooking|fried egg breakfast
🥞|pancakes|breakfast
🥓|bacon|meat
🍔|hamburger|burger
🍟|french fries|chips
🍕|pizza|slice
🌭|hot dog|sausage
🥪|sandwich|lunch
🌮|taco|mexican
🌯|burrito|wrap
🥗|green salad|healthy
🍝|spaghetti|pasta
🍜|steaming bowl|ramen noodles soup
🍲|pot of food|stew
🍣|sushi|fish
🥟|dumpling|food
🍨|ice cream|dessert
🍩|doughnut|donut sweet
🍪|cookie|biscuit sweet
🎂|birthday cake|celebrate
🍰|shortcake|cake dessert
🧁|cupcake|sweet
🍫|chocolate bar|sweet
🍬|candy|sweet
🍿|popcorn|film snack
🥛|glass of milk|drink
☕|hot beverage|coffee tea fika
🍵|teacup without handle|tea
🥤|cup with straw|soda drink
🍺|beer mug|drink
🍻|clinking beer mugs|cheers
🥂|clinking glasses|cheers toast
🍷|wine glass|drink
🍾|bottle with popping cork|champagne celebrate
🧊|ice|cube cold
🍴|fork and knife|eat`,
  activity: `⚽|soccer ball|football sport
🏀|basketball|sport
🏈|american football|sport
⚾|baseball|sport
🎾|tennis|sport
🏐|volleyball|sport
🏓|ping pong|table tennis
🏸|badminton|sport
⛳|flag in hole|golf
🏹|bow and arrow|archery
🎣|fishing pole|fish
🥊|boxing glove|fight
🛹|skateboard|skate
🎿|skis|winter ski
🏂|snowboarder|winter|*
🏄|person surfing|surf wave|*
🏋️|person lifting weights|gym|*
🧘|person in lotus position|yoga calm|*
🏆|trophy|win award champion
🥇|1st place medal|gold first
🥈|2nd place medal|silver second
🥉|3rd place medal|bronze third
🏅|sports medal|award
🎯|bullseye|target goal dart
🎮|video game|controller
🎲|game die|dice chance
🧩|puzzle piece|jigsaw
🎨|artist palette|paint art design
🎭|performing arts|theatre
🎤|microphone|sing karaoke
🎧|headphone|music listen
🎸|guitar|music
🎹|musical keyboard|piano music
🥁|drum|music
🎬|clapper board|film movie
🎟️|admission tickets|event
🎉|party popper|celebrate tada
🎈|balloon|party birthday
🎁|wrapped gift|present
🎀|ribbon|bow`,
  travel: `🚗|car|drive
🚕|taxi|cab
🚙|sport utility vehicle|car
🚌|bus|transport
🚓|police car|police
🚑|ambulance|emergency
🚒|fire engine|emergency
🚚|delivery truck|shipping courier
🚜|tractor|farm
🏍️|motorcycle|bike
🚲|bicycle|bike
🛴|kick scooter|scooter
🚆|train|rail
🚊|tram|transport
✈️|airplane|flight plane
🚀|rocket|launch ship fast
🚁|helicopter|flight
⛵|sailboat|boat sea
🛳️|passenger ship|cruise
⚓|anchor|boat harbour
⛽|fuel pump|petrol
🗺️|world map|travel
🗽|statue of liberty|new york
🏰|castle|palace
🎡|ferris wheel|park
⛺|tent|camping outdoor
🏕️|camping|outdoor
🏖️|beach with umbrella|holiday
🏝️|desert island|holiday
🏔️|snow capped mountain|peak
⛰️|mountain|hike
🏠|house|home
🏡|house with garden|home
🏢|office building|work company
🏬|department store|shop mall
🏭|factory|industry
🏥|hospital|health
🏦|bank|money
🏨|hotel|stay
🏫|school|education
⛪|church|building
🌆|cityscape at dusk|city evening
🌅|sunrise|morning`,
  objects: `⌚|watch|time
📱|mobile phone|smartphone
💻|laptop|computer
⌨️|keyboard|type
🖥️|desktop computer|screen
🖨️|printer|print
📷|camera|photo
📞|telephone receiver|call phone
📺|television|tv
📻|radio|music
⏰|alarm clock|wake time
⏳|hourglass not done|wait time
🔋|battery|power
🔌|electric plug|power
💡|light bulb|idea
🔦|flashlight|torch
🗑️|wastebasket|bin delete trash
💸|money with wings|spend cost
💵|dollar banknote|money cash
💰|money bag|price
💳|credit card|pay payment
🧾|receipt|invoice bill
💎|gem stone|diamond
⚖️|balance scale|justice law
🔧|wrench|fix tool
🔨|hammer|tool build
🛠️|hammer and wrench|tools settings
⚙️|gear|settings
🧰|toolbox|tools
🧪|test tube|science lab experiment
🔬|microscope|science
🔭|telescope|science
💊|pill|medicine
🩹|adhesive bandage|plaster repair
🚪|door|exit entry
🪑|chair|seat
🛏️|bed|sleep
🛋️|couch and lamp|sofa
🚿|shower|bath
🧹|broom|clean sweep
🔑|key|password access
🔒|locked|secure private
🛒|shopping cart|buy basket
🛍️|shopping bags|shop purchase
📦|package|parcel box order shipping
📫|closed mailbox with raised flag|post mail
📤|outbox tray|send
📥|inbox tray|receive
📄|page facing up|document file
📊|bar chart|graph stats
📈|chart increasing|growth up
📉|chart decreasing|loss down
📅|calendar|date
📋|clipboard|list tasks
📁|file folder|directory
📂|open file folder|directory
📰|newspaper|news
📓|notebook|notes
📚|books|read library
📖|open book|read
🔖|bookmark|save
🏷️|label|tag price
✏️|pencil|edit write
🖊️|pen|write
📝|memo|note write
🔍|magnifying glass tilted left|search find
📌|pushpin|pin
📍|round pushpin|location map
📎|paperclip|attach attachment
📏|straight ruler|measure size
✂️|scissors|cut
🔗|link|url chain
🧭|compass|direction navigate
🎒|backpack|bag school hike
👓|glasses|read
🕶️|sunglasses|sun
🧥|coat|jacket
👕|t shirt|clothes top
👖|jeans|trousers pants
🧣|scarf|winter
🧤|gloves|winter
🧦|socks|clothes wool
👗|dress|clothes
👟|running shoe|sneaker
🥾|hiking boot|boot outdoor
🧢|billed cap|hat
🎓|graduation cap|study
👑|crown|king queen
☂️|umbrella|rain`,
  symbols: `❤️|red heart|love
🧡|orange heart|love
💛|yellow heart|love
💚|green heart|love
💙|blue heart|love
💜|purple heart|love
🖤|black heart|love
🤍|white heart|love
🤎|brown heart|love
💔|broken heart|sad
💕|two hearts|love
💗|growing heart|love
💖|sparkling heart|love
💘|heart with arrow|love cupid
💯|hundred points|100 perfect
💥|collision|boom bang
💦|sweat droplets|water
💬|speech balloon|comment chat
💭|thought balloon|think
💤|zzz|sleep
✅|check mark button|done yes tick
✔️|check mark|done tick
❌|cross mark|no wrong delete
➕|plus|add
➖|minus|remove
❓|red question mark|help what
❗|red exclamation mark|important
⚠️|warning|caution alert
🚫|prohibited|no forbidden
⛔|no entry|stop
♻️|recycling symbol|recycle green
🔔|bell|notification
🔕|bell with slash|mute silent
🔊|speaker high volume|loud sound
🔇|muted speaker|mute quiet
📢|loudspeaker|announce
⬆️|up arrow|north
⬇️|down arrow|south
⬅️|left arrow|west back
➡️|right arrow|east next
🔄|counterclockwise arrows button|refresh sync
🔁|repeat button|loop
▶️|play button|start
⏸️|pause button|wait
🆕|new button|fresh
🆘|sos button|help emergency
🔴|red circle|dot status
🟠|orange circle|dot status
🟡|yellow circle|dot status
🟢|green circle|dot status online
🔵|blue circle|dot status
⚫|black circle|dot
🔺|red triangle pointed up|up
♾️|infinity|forever
©️|copyright|legal`,
  flags: `🏁|chequered flag|race finish
🚩|triangular flag|warning red flag
🎌|crossed flags|japan
🏴|black flag|flag
🏳️|white flag|surrender
🏳️‍🌈|rainbow flag|pride
🇸🇪|flag Sweden|se sverige
🇳🇴|flag Norway|no norge
🇩🇰|flag Denmark|dk danmark
🇫🇮|flag Finland|fi suomi
🇪🇺|flag European Union|eu europe
🇬🇧|flag United Kingdom|gb uk britain
🇮🇪|flag Ireland|ie
🇩🇪|flag Germany|de deutschland
🇫🇷|flag France|fr
🇪🇸|flag Spain|es
🇵🇹|flag Portugal|pt
🇮🇹|flag Italy|it
🇳🇱|flag Netherlands|nl holland
🇧🇪|flag Belgium|be
🇨🇭|flag Switzerland|ch
🇵🇱|flag Poland|pl
🇺🇦|flag Ukraine|ua
🇬🇷|flag Greece|gr
🇹🇷|flag Turkey|tr
🇺🇸|flag United States|us usa america
🇨🇦|flag Canada|ca
🇲🇽|flag Mexico|mx
🇧🇷|flag Brazil|br
🇮🇳|flag India|in
🇨🇳|flag China|cn
🇯🇵|flag Japan|jp
🇰🇷|flag South Korea|kr
🇦🇺|flag Australia|au
🇿🇦|flag South Africa|za`,
};

export const EMOJI: readonly Emoji[] = Object.entries(groups).flatMap(([group, lines]) =>
  lines.split('\n').map((line): Emoji => {
    const [emoji = '', name = '', keywords = '', tones] = line.split('|');
    return tones ? { emoji, name, group, keywords, tones: true } : { emoji, name, group, keywords };
  }),
);
